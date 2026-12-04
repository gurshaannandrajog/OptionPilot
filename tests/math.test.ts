import { describe, expect, it } from 'vitest';
import { calculateExpectedMove } from '../src/math/expectedMove';
import { blackScholesGreeks, blackScholesPrice } from '../src/math/blackScholes';
import { greekEstimate } from '../src/math/greeks';
import { normalCdf } from '../src/math/normal';

const base={optionType:'call' as const,spot:100,strike:100,volatility:.2,timeYears:1,riskFreeRate:.05,carry:.02};

describe('expected move',()=>{
 it('matches the approved two-hour BTC fixture and nonnegative bands',()=>{
  const r=calculateExpectedMove(90000,55,2);
  expect(r.move).toBeCloseTo(747.94238295, 8);
  expect(r.lower1).toBeCloseTo(89251.6,0);
  expect(r.upper1).toBeCloseTo(90748.4,0);
  expect(r.bands.map(x=>x.probability)).toEqual(['68.27%','95.45%','99.73%']);
  expect(r.bands.every(x=>x.lower>=0)).toBe(true);
 });
 it('handles zero horizon and rejects invalid inputs',()=>{
  expect(calculateExpectedMove(100,50,0).move).toBe(0);
  expect(()=>calculateExpectedMove(0,50,1)).toThrow(RangeError);
  expect(()=>calculateExpectedMove(100,-1,1)).toThrow(RangeError);
 });
});
describe('normal distribution and Black–Scholes',()=>{
 it('approximates common normal CDF reference values',()=>{
  expect(normalCdf(0)).toBeCloseTo(.5,7);
  expect(normalCdf(1.95996398454)).toBeCloseTo(.975,6);
  expect(normalCdf(-1.95996398454)).toBeCloseTo(.025,6);
  expect(normalCdf(-40)).toBe(0); expect(normalCdf(40)).toBe(1);
 });
 it('uses intrinsic value at expiry for calls and puts',()=>{
  expect(blackScholesPrice({...base,spot:110,timeYears:0})).toBe(10);
  expect(blackScholesPrice({...base,optionType:'put',spot:90,timeYears:0})).toBe(10);
 });
 it('uses discounted deterministic payoff when volatility is zero',()=>{
  expect(blackScholesPrice({...base,volatility:0})).toBeCloseTo(100*Math.exp(-.02)-100*Math.exp(-.05),10);
 });
 it('returns deterministic in-the-money and out-of-the-money Greeks at zero volatility',()=>{
  const call={...base,spot:110,strike:100,volatility:0,riskFreeRate:0,carry:0};
  expect(blackScholesPrice(call)).toBe(10);
  expect(blackScholesGreeks(call)).toEqual({delta:1,gamma:0,vegaPerIvPoint:0,thetaPerDay:0});
  const put={...call,optionType:'put' as const,spot:90};
  expect(blackScholesPrice(put)).toBe(10);
  expect(blackScholesGreeks(put)).toEqual({delta:-1,gamma:0,vegaPerIvPoint:0,thetaPerDay:0});
  expect(blackScholesGreeks({...call,spot:90})).toEqual({delta:0,gamma:0,vegaPerIvPoint:0,thetaPerDay:0});
  expect(blackScholesGreeks({...put,spot:110})).toEqual({delta:0,gamma:0,vegaPerIvPoint:0,thetaPerDay:0});
 });
 it('uses documented one-sided conventions at the zero-volatility forward payoff kink',()=>{
  const call={...base,spot:100,strike:100,volatility:0,riskFreeRate:0,carry:0};
  const vegaAtKink=0.3989422804014327;
  expect(blackScholesPrice(call)).toBe(0);
  expect(blackScholesGreeks(call)).toEqual({delta:.5,gamma:0,vegaPerIvPoint:vegaAtKink,thetaPerDay:0});
  const put={...call,optionType:'put' as const};
  expect(blackScholesPrice(put)).toBe(0);
  expect(blackScholesGreeks(put)).toEqual({delta:-.5,gamma:0,vegaPerIvPoint:vegaAtKink,thetaPerDay:0});
  const discountedKink={...call,spot:100*Math.exp((.02-.05)*2),timeYears:2,riskFreeRate:.05,carry:.02};
  const discountedVega=discountedKink.spot*Math.exp(-.02*2)*Math.sqrt(2)/(100*Math.sqrt(2*Math.PI));
  expect(blackScholesGreeks(discountedKink)).toEqual({delta:.5*Math.exp(-.02*2),gamma:0,vegaPerIvPoint:discountedVega,thetaPerDay:0});
 });
 it('uses discounted deterministic sensitivities with nonzero rate, carry and remaining time',()=>{
  const call={...base,spot:100,strike:100,volatility:0,timeYears:2,riskFreeRate:.05,carry:.02};
  expect(blackScholesPrice(call)).toBeCloseTo(5.595202111636368,12);
  expect(blackScholesGreeks(call)).toEqual({delta:0.9607894391523232,gamma:0,vegaPerIvPoint:0,thetaPerDay:-0.007130433457192195});
  const put={...call,optionType:'put' as const,spot:80};
  expect(blackScholesPrice(put)).toBeCloseTo(13.620586671410095,12);
  expect(blackScholesGreeks(put)).toEqual({delta:-0.9607894391523232,gamma:0,vegaPerIvPoint:0,thetaPerDay:0.00818335339050981});
 });
 it('keeps expiry Greek conventions distinct from zero volatility with time remaining',()=>{
  expect(blackScholesGreeks({...base,spot:100,strike:100,volatility:.2,timeYears:0})).toEqual({delta:.5,gamma:0,vegaPerIvPoint:0,thetaPerDay:0});
  expect(blackScholesGreeks({...base,spot:100,strike:100,volatility:0,timeYears:1,riskFreeRate:0,carry:0})).toMatchObject({delta:.5,vegaPerIvPoint:0.3989422804014327});
 });
 it('satisfies put-call parity with nonzero rate and carry',()=>{
  const c=blackScholesPrice(base),p=blackScholesPrice({...base,optionType:'put'});
  expect(c-p).toBeCloseTo(100*Math.exp(-.02)-100*Math.exp(-.05),7);
 });
 it('returns finite nonnegative prices and documented Greek units',()=>{
  const call=blackScholesPrice(base), put=blackScholesPrice({...base,optionType:'put'});
  expect(call).toBeGreaterThanOrEqual(0); expect(put).toBeGreaterThanOrEqual(0);
  const g=blackScholesGreeks(base);
  expect(g.delta).toBeGreaterThan(0); expect(g.gamma).toBeGreaterThan(0); expect(g.vegaPerIvPoint).toBeGreaterThan(0); expect(Number.isFinite(g.thetaPerDay)).toBe(true);
 });
 it('rejects invalid and nonfinite pricing inputs',()=>{
  expect(()=>blackScholesPrice({...base,spot:0})).toThrow(RangeError);
  expect(()=>blackScholesPrice({...base,strike:NaN})).toThrow(RangeError);
  expect(()=>blackScholesPrice({...base,timeYears:-1})).toThrow(RangeError);
  expect(()=>blackScholesPrice({...base,volatility:-.1})).toThrow(RangeError);
  expect(()=>blackScholesPrice({...base,riskFreeRate:-1e308})).toThrow(RangeError);
 });
});

describe('Greek approximation',()=>{
 const g={delta:.5,gamma:.0001,vegaPerIvPoint:12,thetaPerDay:-48};
 it('matches TP and SL acceptance fixtures with elapsed time expressed in hours',()=>{
  expect(greekEstimate(600,g,500,0,2)).toBeCloseTo(858.5,8);
  expect((858.5-600)/600*100).toBeCloseTo(43.0833,3);
  expect(greekEstimate(600,g,-300,0,1)).toBeCloseTo(452.5,8);
  expect((452.5-600)/600*100).toBeCloseTo(-24.5833,3);
 });
 it('models a put delta increase for a downward BTC move',()=>{
  const estimate=greekEstimate(600,{...g,delta:-.5},-300,0,0);
  expect(estimate).toBeGreaterThan(600);
 });
});
