import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { AreaSeries, CandlestickSeries, ColorType, createChart, CrosshairMode, HistogramSeries, LineSeries, LineStyle, PriceScaleMode, TickMarkType } from 'lightweight-charts';
import type { IChartApi, IRange, ISeriesApi, MouseEventParams, SeriesType, Time, UTCTimestamp } from 'lightweight-charts';
import { demoDate, demoSeries, demoTimes, indicatorFixture } from '../demo';
import { makeIndicator } from '../chartConfig';
import type { ChartColor, ChartConfig } from '../chartConfig';
import type { Metric } from '../registry';
import type { ChartSync } from './chartSync';
import { workspaceDiagnostics, workspaceMark } from '../workspaceDiagnostics';
import { readViewport, regularVerticalRange, restoreLogical, validViewRange, viewportKey } from './viewport';
import type { ChartView } from './viewport';

const scaleModes = { regular: PriceScaleMode.Normal, logarithmic: PriceScaleMode.Logarithmic, percentage: PriceScaleMode.Percentage };
const paneWeight = { compact: 0.7, normal: 1, large: 1.6 };
const utc = (time: number) => time as UTCTimestamp;

function themeColors(container: HTMLElement) {
  const style = getComputedStyle(container);
  const token = (name: string) => style.getPropertyValue('--op-' + name).trim();
  return {
    background: style.backgroundColor,
    text: style.color,
    grid: token('chart-grid-resolved'),
    bull: token('bull'), bear: token('bear'),
    colors: Object.fromEntries(['Blue', 'Green', 'Red', 'Amber', 'Violet', 'Teal'].map(color =>
      [color, token('series-' + color.toLowerCase())])) as Record<ChartColor, string>,
  };
}

export function ChartCanvas({ metric, config, compact, sync, syncRange, syncCrosshair, origin, appearance, scope, fitAction }: {
  metric: Metric; config: ChartConfig; compact: boolean; sync: ChartSync; syncRange: boolean; syncCrosshair: boolean;
  origin: string; appearance: string; scope: string; fitAction: RefObject<(() => void) | undefined>;
}) {
  const canvas = useRef<HTMLDivElement>(null);
  const active = useRef<{ chart: IChartApi; lastBar: number } | null>(null);
  const captureView = useRef<() => void>(undefined);

  useEffect(() => {
    const container = canvas.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const candles = demoSeries(metric, config.timeframe);
    const study = metric.study && (config.study ?? makeIndicator(metric.study));
    const channels = metric.study && study ? indicatorFixture(metric.study, study.period, demoTimes(config.timeframe)) : [];
    const samples = channels[0]?.values ?? candles.map(item => ({ time: item.time, value: item.close }));
    if (!samples.length) return;
    const palette = themeColors(container);
    const chart = createChart(container, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: palette.background },
        textColor: palette.text, fontFamily: 'Inter Variable, system-ui, sans-serif', fontSize: compact ? 10 : 11,
        attributionLogo: true,
        panes: { separatorColor: palette.grid, separatorHoverColor: palette.colors.Blue, enableResize: false },
      },
      grid: { vertLines: { visible: config.grid, color: palette.grid }, horzLines: { visible: config.grid, color: palette.grid } },
      crosshair: { mode: config.crosshair ? CrosshairMode.Normal : CrosshairMode.Hidden },
      rightPriceScale: { mode: scaleModes[config.scale], borderColor: palette.grid },
      timeScale: {
        timeVisible: config.timeframe !== '1D' && config.timeframe !== '1W',
        borderColor: palette.grid,
        minBarSpacing: 1,
        lockVisibleTimeRangeOnResize: true,
        tickMarkFormatter: (time: Time, type: TickMarkType) => demoDate(Number(time), type === TickMarkType.Time ? 'time' : 'date'),
      },
      localization: { timeFormatter: (time: Time) => demoDate(Number(time)) + ' IST' },
    });
    active.current = { chart, lastBar: samples.length - 1 };
    workspaceMark('chart-mounted');
    const precision = metric.id === 'eth-btc' ? 5 : metric.id === 'funding' ? 4 : 2;
    const priceFormat = { type: 'price' as const, precision, minMove: 10 ** -precision };
    let primary: ISeriesApi<SeriesType, Time>;
    if (study) {
      const first = channels[0];
      const color = palette.colors[study.color];
      const series = config.type === 'area' ? chart.addSeries(AreaSeries, { lineColor: color, topColor: palette.grid, bottomColor: palette.grid, title: first.name })
        : chart.addSeries(LineSeries, { color, lineWidth: 2, title: first.name });
      series.setData(first.values.map(item => ({ ...item, time: utc(item.time) })));
      primary = series;
      for (const [index, line] of channels.slice(1).entries()) {
        const options = { title: line.name, color: index === 0 ? palette.colors.Amber : palette.colors.Teal, priceLineVisible: false };
        const plot = line.name === 'Histogram' ? chart.addSeries(HistogramSeries, options) : chart.addSeries(LineSeries, options);
        plot.setData(line.values.map(item => ({ ...item, time: utc(item.time) })));
      }
    } else if (config.type === 'candlestick') {
      const candle = chart.addSeries(CandlestickSeries, {
        upColor: palette.bull, downColor: palette.bear, borderVisible: false,
        wickUpColor: palette.bull, wickDownColor: palette.bear, priceFormat,
      });
      candle.setData(candles.map(item => ({ ...item, time: utc(item.time) })));
      primary = candle;
    } else {
      const options = { lineWidth: 2 as const, priceFormat };
      const trend = config.type === 'area' ? chart.addSeries(AreaSeries, {
        ...options, lineColor: palette.colors.Blue, topColor: palette.grid, bottomColor: palette.grid,
      }) : chart.addSeries(LineSeries, { ...options, color: palette.colors.Blue });
      trend.setData(samples.map(item => ({ ...item, time: utc(item.time) })));
      primary = trend;
    }

    if (!compact && metric.id === 'price') {
      config.overlays.filter(item => item.visible).forEach((overlay, index) => {
        const offsets = overlay.id === 'Bollinger Bands' ? [-730, 730] : [260 * (index + 1)];
        for (const offset of offsets) {
          const layer = chart.addSeries(LineSeries, {
            color: palette.colors[overlay.color], title: overlay.id, lastValueVisible: false, priceLineVisible: false, lineWidth: 1,
          });
          // Fixed synthetic offsets provide a visual fixture for an overlay without evaluating an indicator.
          layer.setData(samples.map(({ time }, i) => ({ time: utc(time), value: 93000 + Math.sin(i / 15 + index) * 1850 + offset })));
        }
      });
    }

    config.levels.forEach(level => primary.createPriceLine({
      price: level.price, title: level.label || 'Level', color: palette.colors.Amber, lineStyle: LineStyle.Dashed, lineWidth: 1,
    }));

    if (!compact) {
      const times = samples.map(item => item.time);
      chart.panes()[0].setStretchFactor(3);
      for (const item of config.indicators) {
        if (!item.visible) continue;
        const fixture = indicatorFixture(item.id, item.period, times);
        if (!fixture.length) continue;
        const pane = chart.addPane();
        const paneIndex = pane.paneIndex();
        pane.setStretchFactor(paneWeight[item.height]);
        fixture.forEach((line, index) => {
          const color = index === 0 ? palette.colors[item.color] : index === 1 ? palette.bear : palette.colors.Amber;
          const options = { title: line.name, priceLineVisible: false, priceFormat: { type: 'volume' as const } };
          const plot = item.id === 'Volume' || line.name === 'Histogram'
            ? chart.addSeries(HistogramSeries, { ...options, color }, paneIndex)
            : chart.addSeries(LineSeries, { ...options, color, lineWidth: 1 }, paneIndex);
          plot.setData(line.values.map((value, i) => ({
            time: utc(value.time), value: value.value,
            ...(item.id === 'Volume' && candles[i] ? { color: candles[i].close >= candles[i].open ? palette.bull : palette.bear } : {}),
          })));
        });
      }
    }

    const timeScale = chart.timeScale();
    const priceScale = chart.priceScale('right', 0);
    const history = { first: samples[0].time, last: samples.at(-1)!.time, count: samples.length };
    const key = viewportKey(scope, metric.id + (study ? ':' + study.period : ''), config.timeframe);
    timeScale.fitContent();
    const previous = readViewport(key);
    const restored = previous && restoreLogical(previous, history);
    if (restored) {
      timeScale.setVisibleLogicalRange(restored);
      if (config.scale === 'regular' && previous?.vertical) priceScale.setVisibleRange(previous.vertical);
    }
    const values = new Map<Time, number>(samples.map(item => [utc(item.time), item.value]));
    let applyingRange = false;
    let applyingCrosshair = false;
    let clearRangeFrame = 0;
    let saveTimer = 0, interactionFrame = 0;
    let pending: ChartView | undefined;
    let trackingPointer = false;
    const restoreFrame = restored && workspaceDiagnostics() ? requestAnimationFrame(() => {
      performance.mark('optionpilot:viewport-restored', { detail: { scope, logical: timeScale.getVisibleLogicalRange(),
        vertical: priceScale.getVisibleRange(), autoScale: priceScale.options().autoScale, scale: config.scale } });
    }) : 0;

    function flushView() {
      window.clearTimeout(saveTimer);
      if (!pending) return;
      try { localStorage.setItem(key, JSON.stringify(pending)); workspaceMark('viewport-written'); }
      catch { /* Working chart remains usable. */ }
      pending = undefined;
    }

    function recordView() {
      const logical = timeScale.getVisibleLogicalRange();
      if (!validViewRange(logical)) return;
      const visible = timeScale.getVisibleRange();
      // The logarithmic getter returns prices, but the setter expects logarithmic coordinates.
      const manual = config.scale === 'regular' && !priceScale.options().autoScale && priceScale.getVisibleRange();
      const vertical = manual ? regularVerticalRange({ ...manual, scale: config.scale }) : undefined;
      const timestamps = visible && { from: Number(visible.from), to: Number(visible.to) };
      pending = {
        history, logical, followsLatest: logical.to >= history.count - 1,
        ...(validViewRange(timestamps) && { timestamps }),
        ...(vertical && { vertical }),
      };
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(flushView, 300);
    }

    function recordAfterInteraction() {
      cancelAnimationFrame(interactionFrame);
      interactionFrame = requestAnimationFrame(() => { interactionFrame = 0; recordView(); });
    }

    function startInteraction() { trackingPointer = true; }
    function endInteraction() {
      if (!trackingPointer) return;
      trackingPointer = false;
      recordAfterInteraction();
    }

    captureView.current = recordAfterInteraction;
    fitAction.current = () => {
      priceScale.setAutoScale(true);
      timeScale.fitContent();
      recordAfterInteraction();
    };
    container.addEventListener('wheel', recordAfterInteraction, { passive: true });
    container.addEventListener('pointerdown', startInteraction);
    window.addEventListener('pointerup', endInteraction);
    window.addEventListener('pointercancel', endInteraction);
    window.addEventListener('pagehide', flushView);

    const onRange = (range: IRange<Time> | null) => {
      if (!range) return;
      if (trackingPointer && !applyingRange) recordView();
      if (syncRange && !applyingRange) {
        if (workspaceDiagnostics()) performance.mark('optionpilot:chart-range-sent', { detail: { scope, range } });
        sync.range.publish(origin, range);
      }
    };
    const onCrosshair = ({ time }: MouseEventParams<Time>) => {
      if (syncCrosshair && config.crosshair && !applyingCrosshair) {
        if (workspaceDiagnostics()) performance.mark('optionpilot:chart-crosshair-sent', { detail: { scope, time } });
        sync.crosshair.publish(origin, time);
      }
    };
    const removeRange = sync.range.subscribe((sender, range) => {
      if (!syncRange || sender === origin || Number(range.to) < samples[0].time || Number(range.from) > samples.at(-1)!.time) return;
      const existing = timeScale.getVisibleRange();
      if (existing?.from === range.from && existing?.to === range.to) return;
      applyingRange = true;
      cancelAnimationFrame(clearRangeFrame);
      timeScale.setVisibleRange(range);
      clearRangeFrame = requestAnimationFrame(() => {
        applyingRange = false;
        if (workspaceDiagnostics()) performance.mark('optionpilot:chart-range-received', {
          detail: { scope, range, visible: timeScale.getVisibleRange() },
        });
      });
    });
    const removeCrosshair = sync.crosshair.subscribe((sender, time) => {
      if (!syncCrosshair || !config.crosshair || sender === origin) return;
      applyingCrosshair = true;
      const value = time === undefined ? undefined : values.get(time);
      if (value === undefined || time === undefined) chart.clearCrosshairPosition();
      else chart.setCrosshairPosition(value, time, primary);
      if (workspaceDiagnostics()) performance.mark('optionpilot:chart-crosshair-received', {
        detail: { scope, time, drawn: value !== undefined },
      });
      applyingCrosshair = false;
    });
    timeScale.subscribeVisibleTimeRangeChange(onRange);
    chart.subscribeCrosshairMove(onCrosshair);

    return () => {
      if (interactionFrame) recordView();
      cancelAnimationFrame(interactionFrame);
      cancelAnimationFrame(restoreFrame);
      flushView();
      cancelAnimationFrame(clearRangeFrame);
      container.removeEventListener('wheel', recordAfterInteraction);
      container.removeEventListener('pointerdown', startInteraction);
      window.removeEventListener('pointerup', endInteraction);
      window.removeEventListener('pointercancel', endInteraction);
      window.removeEventListener('pagehide', flushView);
      removeRange();
      removeCrosshair();
      timeScale.unsubscribeVisibleTimeRangeChange(onRange);
      chart.unsubscribeCrosshairMove(onCrosshair);
      chart.remove();
      workspaceMark('chart-disposed');
      active.current = null;
      captureView.current = undefined;
      fitAction.current = undefined;
    };
  }, [appearance, compact, config, fitAction, metric, origin, scope, sync, syncRange, syncCrosshair]);

  return <>
    <div className="op-chart-canvas" ref={canvas} role="img" aria-label={metric.title + ' chart, demonstration data'} />
    <div className="op-chart-navigation op-actions">
      <button onClick={() => fitAction.current?.()}>Fit</button>
      {([
        ['Zoom in', 0.72, 0], ['Zoom out', 1.4, 0], ['Pan earlier', 1, -0.25], ['Pan later', 1, 0.25],
      ] as const).map(([label, factor, shift]) => <button type="button" key={label} aria-label={label} onClick={() => {
        const view = active.current;
        if (!view) return;
        const scale = view.chart.timeScale();
        const range = scale.getVisibleLogicalRange();
        if (!range) return;
        const width = Math.max(3, (range.to - range.from) * factor);
        const center = (range.from + range.to) / 2 + width * shift;
        const from = Math.max(-4, Math.min(center - width / 2, view.lastBar));
        scale.setVisibleLogicalRange({ from, to: from + width });
        captureView.current?.();
      }}>{label === 'Zoom in' ? '+' : label === 'Zoom out' ? '−' : label === 'Pan earlier' ? '←' : '→'}</button>)}
    </div>
  </>;
}
