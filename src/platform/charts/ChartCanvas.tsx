import { useT } from '../i18n';
import { useEffect, useMemo, useRef } from 'react';
import type { RefObject } from 'react';
import { AreaSeries, CandlestickSeries, ColorType, createChart, CrosshairMode, HistogramSeries, LineSeries, LineStyle, PriceScaleMode, TickMarkType } from 'lightweight-charts';
import type { IChartApi, IRange, ISeriesApi, MouseEventParams, SeriesType, Time, UTCTimestamp } from 'lightweight-charts';
import { makeDisplayTime } from '../displayTime';
import { usePreferences } from '../PreferencesProvider';
import { chartNumberFormat, indicatorUnit, makeFinancialFormat, metricUnit } from '../financialFormat';
import type { FinancialUnit } from '../financialFormat';
import { presentationFeed } from '../presentationFeed';
import type { DisplaySample } from '../presentationFeed';
import { makeIndicator } from '../chartConfig';
import type { ChartColor, ChartConfig } from '../chartConfig';
import type { Metric } from '../registry';
import type { DataMode } from '../preferences';
import type { ChartSync } from './chartSync';
import { workspaceDiagnostics, workspaceMark } from '../workspaceDiagnostics';
import { readViewport, regularVerticalRange, restoreLogical, validViewRange, viewportKey } from './viewport';
import type { ChartView } from './viewport';

const scaleModes = { regular: PriceScaleMode.Normal, logarithmic: PriceScaleMode.Logarithmic, percentage: PriceScaleMode.Percentage };
const paneWeight = { compact: 0.7, normal: 1, large: 1.6 };
const utc = (time: number) => time as UTCTimestamp;
const plotSample = ({ timeMs, value }: DisplaySample) =>
  value === null ? { time: utc(timeMs / 1000) } : { time: utc(timeMs / 1000), value };

function drawConnectedSamples(samples: readonly DisplaySample[],
  add: (primary: boolean) => ISeriesApi<SeriesType, Time>) {
  // Lightweight Charts removes whitespace rows from connected line data.
  // Use one series per contiguous run while keeping all slots on the shared time axis.
  const runs: { start: number; stop: number }[] = [];
  for (const [index, sample] of samples.entries()) {
    if (sample.value === null) continue;
    const last = runs.at(-1);
    if (last?.stop === index) last.stop++;
    else runs.push({ start: index, stop: index + 1 });
  }
  const primary = add(true);
  const last = runs.pop();
  primary.setData(samples.map((sample, index) => last && index >= last.start && index < last.stop
    ? plotSample(sample) : { time: utc(sample.timeMs / 1000) }));
  for (const run of runs) add(false).setData(samples.slice(run.start, run.stop).map(plotSample));
  return primary;
}

function themeColors(container: HTMLElement) {
  const style = getComputedStyle(container);
  const token = (name: string) => style.getPropertyValue('--op-' + name).trim();
  const grid = style.borderTopColor && style.borderTopColor !== style.color ? style.borderTopColor : token('chart-grid-resolved');
  return {
    background: style.backgroundColor,
    text: style.color,
    grid: grid || token('chart-grid-resolved'),
    bull: token('bull'), bear: token('bear'),
    colors: Object.fromEntries(['Blue', 'Green', 'Red', 'Amber', 'Violet', 'Teal'].map(color =>
      [color, token('series-' + color.toLowerCase())])) as Record<ChartColor, string>,
  };
}

export function ChartCanvas({ metric, config, mode, compact, sync, syncRange, syncCrosshair, origin, appearance, scope, fitAction }: {
  metric: Metric; config: ChartConfig; mode: DataMode; compact: boolean; sync: ChartSync; syncRange: boolean; syncCrosshair: boolean;
  origin: string; appearance: string; scope: string; fitAction: RefObject<(() => void) | undefined>;
}) {
  const t = useT(); const defaultLevel = useRef(t('Level')); defaultLevel.current = t('Level');
  const canvas = useRef<HTMLDivElement>(null);
  const active = useRef<{
    chart: IChartApi;
    lastBar: number;
    formats: Map<ISeriesApi<SeriesType, Time>, FinancialUnit>;
    themeUpdaters: ((palette: ReturnType<typeof themeColors>) => void)[];
  } | null>(null);
  const captureView = useRef<() => void>(undefined);
  const { preferences: { appearance: skin, general } } = usePreferences();
  const dates = useMemo(() => makeDisplayTime(general), [general.region, general.timezone]);
  const financial = useMemo(() => makeFinancialFormat(general), [general.region, general.numberStyle]);

  useEffect(() => {
    const container = canvas.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const reading = presentationFeed.read(mode, metric.id, config.timeframe);
    const candles = reading.points
      .map(({ timeMs, ...values }) => ({ ...values, time: utc(timeMs / 1000) }));
    const study = metric.study && (config.study ?? makeIndicator(metric.study));
    const channels = metric.study && study ? presentationFeed.indicator(mode, config.timeframe, metric.study, study).channels : [];
    const rawSamples = channels[0]?.values ?? reading.samples;
    const samples = rawSamples.map(plotSample);
    if (!samples.length) return;
    const palette = themeColors(container);
    const chart = createChart(container, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: palette.background },
        textColor: palette.text, fontFamily: 'Inter Variable, system-ui, sans-serif', fontSize: 12,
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
      },
    });
    const formats = new Map<ISeriesApi<SeriesType, Time>, FinancialUnit>();
    const themeUpdaters: ((palette: ReturnType<typeof themeColors>) => void)[] = [];
    active.current = { chart, lastBar: samples.length - 1, formats, themeUpdaters };
    function track<T extends SeriesType>(series: ISeriesApi<T, Time>, unit = metricUnit(metric)) {
      formats.set(series as ISeriesApi<SeriesType, Time>, unit);
      return series;
    }
    workspaceMark('chart-mounted');
    let primary: ISeriesApi<SeriesType, Time>;
    if (study) {
      const first = channels[0];
      const color = palette.colors[study.color];
      primary = drawConnectedSamples(first.values, main => {
        const options = { title: main ? first.name : '', lastValueVisible: main, priceLineVisible: main };
        if (config.type === 'area') {
          const series = track(chart.addSeries(AreaSeries, { ...options, lineColor: color, topColor: palette.grid, bottomColor: palette.grid }));
          themeUpdaters.push(next => series.applyOptions({ lineColor: next.colors[study.color], topColor: next.grid, bottomColor: next.grid }));
          return series;
        }
        const series = track(chart.addSeries(LineSeries, { ...options, color, lineWidth: 2 }));
        themeUpdaters.push(next => series.applyOptions({ color: next.colors[study.color] }));
        return series;
      });
      for (const [index, line] of channels.slice(1).entries()) {
        const pick = (next: ReturnType<typeof themeColors>) => index === 0 ? next.colors.Amber : next.colors.Teal;
        const options = { title: line.name, color: pick(palette), priceLineVisible: false };
        if (line.name === 'Histogram') {
          const series = track(chart.addSeries(HistogramSeries, options));
          series.setData(line.values.map(plotSample));
          themeUpdaters.push(next => series.applyOptions({ color: pick(next) }));
        } else {
          drawConnectedSamples(line.values, main => {
            const series = track(chart.addSeries(LineSeries, { ...options, title: main ? line.name : '', lastValueVisible: main }));
            themeUpdaters.push(next => series.applyOptions({ color: pick(next) }));
            return series;
          });
        }
      }
    } else if (config.type === 'candlestick' && candles.length) {
      const candle = chart.addSeries(CandlestickSeries, {
        upColor: palette.bull, downColor: palette.bear, borderVisible: false,
        wickUpColor: palette.bull, wickDownColor: palette.bear,
      });
      candle.setData(candles.map(item => ({ ...item, time: utc(item.time) })));
      themeUpdaters.push(next => candle.applyOptions({
        upColor: next.bull, downColor: next.bear, wickUpColor: next.bull, wickDownColor: next.bear,
      }));
      primary = candle;
      track(candle);
    } else {
      const options = { lineWidth: 2 as const };
      primary = drawConnectedSamples(rawSamples, main => {
        const style = { ...options, lastValueVisible: main, priceLineVisible: main };
        if (config.type === 'area') {
          const series = track(chart.addSeries(AreaSeries, {
            ...style, lineColor: palette.colors.Blue, topColor: palette.grid, bottomColor: palette.grid,
          }));
          themeUpdaters.push(next => series.applyOptions({ lineColor: next.colors.Blue, topColor: next.grid, bottomColor: next.grid }));
          return series;
        }
        const series = track(chart.addSeries(LineSeries, { ...style, color: palette.colors.Blue }));
        themeUpdaters.push(next => series.applyOptions({ color: next.colors.Blue }));
        return series;
      });
    }

    if (!compact && metric.id === 'price') {
      config.overlays.filter(item => item.visible).forEach(overlay => {
        const display = presentationFeed.overlay(mode, config.timeframe, overlay);
        if (display.reason) return;
        for (const channel of display.channels) {
          drawConnectedSamples(channel.values, main => {
            const series = chart.addSeries(LineSeries, {
              color: palette.colors[overlay.color], title: main ? channel.name : '', lastValueVisible: false,
              priceLineVisible: false, lineWidth: 1,
            });
            themeUpdaters.push(next => series.applyOptions({ color: next.colors[overlay.color] }));
            return series;
          });
        }
      });
    }

    config.levels.forEach(level => {
      const line = primary.createPriceLine({
        price: level.price, title: level.label || defaultLevel.current, color: palette.colors.Amber, lineStyle: LineStyle.Dashed, lineWidth: 1,
      });
      themeUpdaters.push(next => line.applyOptions({ color: next.colors.Amber }));
    });

    if (!compact) {
      const candleUp = new Map(candles.map(candle => [candle.time, candle.close >= candle.open]));
      chart.panes()[0].setStretchFactor(3);
      for (const item of config.indicators) {
        if (!item.visible) continue;
        const display = presentationFeed.indicator(mode, config.timeframe, item.id, item, metric.id === 'price' || !!study);
        if (display.reason) continue;
        const pane = chart.addPane();
        const paneIndex = pane.paneIndex();
        pane.setStretchFactor(paneWeight[item.height]);
        display.channels.forEach((line, index) => {
          const pick = (next: ReturnType<typeof themeColors>) =>
            index === 0 ? next.colors[item.color] : index === 1 ? next.bear : next.colors.Amber;
          const color = pick(palette);
          const options = { title: line.name, priceLineVisible: false };
          const unit = indicatorUnit(item.id);
          if (item.id === 'Volume' || line.name === 'Histogram') {
            const series = track(chart.addSeries(HistogramSeries, { ...options, color }, paneIndex), unit);
            const points = line.values.map(plotSample);
            if (item.id === 'Volume') {
              const applyVolume = (next: ReturnType<typeof themeColors>) => series.setData(points.map(point => ({
                ...point,
                color: candleUp.has(point.time) ? (candleUp.get(point.time) ? next.bull : next.bear) : undefined,
              })));
              applyVolume(palette);
              themeUpdaters.push(applyVolume);
            } else {
              series.setData(points);
              themeUpdaters.push(next => series.applyOptions({ color: pick(next) }));
            }
          } else {
            drawConnectedSamples(line.values, main => {
              const series = track(chart.addSeries(LineSeries, { ...options, color,
                title: main ? line.name : '', lastValueVisible: main, lineWidth: 1 }, paneIndex), unit);
              themeUpdaters.push(next => series.applyOptions({ color: pick(next) }));
              return series;
            });
          }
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
    const values = new Map<Time, number>();
    for (const item of samples) if (item.value !== undefined) values.set(item.time, item.value);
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
  }, [compact, config, fitAction, metric, mode, origin, scope, sync, syncRange, syncCrosshair]);

  useEffect(() => {
    const view = active.current;
    const container = canvas.current;
    if (!view || !container) return;
    const palette = themeColors(container);
    const style = getComputedStyle(container);
    view.chart.applyOptions({
      layout: {
        background: { type: ColorType.Solid, color: palette.background },
        textColor: palette.text, fontFamily: style.fontFamily, fontSize: skin.chart * skin.scale / 100,
        panes: { separatorColor: palette.grid, separatorHoverColor: palette.colors.Blue, enableResize: false },
      },
      localization: { locale: general.region, timeFormatter: (time: Time) => dates.full(Number(time) * 1000) },
      grid: { vertLines: { visible: config.grid, color: palette.grid }, horzLines: { visible: config.grid, color: palette.grid } },
      rightPriceScale: { borderColor: palette.grid },
      timeScale: { borderColor: palette.grid, tickMarkFormatter: (time: Time, type: TickMarkType) =>
        (type === TickMarkType.Time ? dates.time : dates.date)(Number(time) * 1000) },
    });
    for (const [series, unit] of view.formats) series.applyOptions({ priceFormat: chartNumberFormat(financial, unit) });
    for (const pane of view.chart.panes()) view.chart.priceScale('right', pane.paneIndex()).applyOptions({ borderColor: palette.grid });
    for (const updateTheme of view.themeUpdaters) updateTheme(palette);
  }, [appearance, compact, config, dates, financial, general.region, metric, mode, origin, scope, skin, sync, syncRange, syncCrosshair]);

  return <>
    <div className="op-chart-canvas" ref={canvas} role="img" aria-label={t('{name} chart, demonstration data', { name: t(metric.title) })} />
    <div className="op-chart-navigation op-actions">
      <button onClick={() => fitAction.current?.()}>{t("Fit")}</button>
      {([
        ['Zoom in', 0.72, 0], ['Zoom out', 1.4, 0], ['Pan earlier', 1, -0.25], ['Pan later', 1, 0.25],
      ] as const).map(([label, factor, shift]) => <button type="button" key={label} aria-label={t(label)} onClick={() => {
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
