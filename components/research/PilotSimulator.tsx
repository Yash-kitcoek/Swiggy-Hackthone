'use client';

import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import {
  FIELD_INFO,
  INPUT_KEYS,
  PLACEHOLDER_SCENARIOS,
  PLACEHOLDER_TAG,
  computeScenarios,
  scenariosToCSV,
  scenariosToJSON,
  sensitivity,
  validateInputs,
  type DiscountFunder,
  type PilotInputs,
  type ScenarioName,
  type ScenarioSet,
} from '@/lib/pilot-model';

interface PilotSimulatorProps {
  onClose: () => void;
}

const NAMES: ScenarioName[] = ['low', 'base', 'high'];
const TITLE: Record<ScenarioName, string> = { low: 'Low', base: 'Base', high: 'High' };

const clone = (s: ScenarioSet): ScenarioSet => JSON.parse(JSON.stringify(s));
const inr = (n: number) =>
  `${n < 0 ? '−' : ''}₹${Math.abs(n).toLocaleString('en-IN', { maximumFractionDigits: Math.abs(n) < 100 ? 2 : 0 })}`;
const num = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 1 });

function download(filename: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function PilotSimulator({ onClose }: PilotSimulatorProps) {
  const [scenarios, setScenarios] = useState<ScenarioSet>(() => clone(PLACEHOLDER_SCENARIOS));
  const [chartScenario, setChartScenario] = useState<ScenarioName>('base');
  const [chartAxis, setChartAxis] = useState<'discountPerOrder' | 'cannibalisationRate'>('discountPerOrder');

  // An input counts as a placeholder while it still equals the placeholder default.
  const placeholderFields = useMemo(() => {
    const out = {} as Record<ScenarioName, (keyof PilotInputs)[]>;
    for (const n of NAMES) out[n] = INPUT_KEYS.filter((k) => scenarios[n][k] === PLACEHOLDER_SCENARIOS[n][k]);
    return out;
  }, [scenarios]);

  const errors = useMemo(() => {
    const out = {} as Record<ScenarioName, string[]>;
    for (const n of NAMES) out[n] = validateInputs(scenarios[n]);
    return out;
  }, [scenarios]);
  const hasErrors = NAMES.some((n) => errors[n].length > 0);

  const results = useMemo(() => computeScenarios(scenarios), [scenarios]);

  const chartData = useMemo(() => {
    const i = scenarios[chartScenario];
    if (chartAxis === 'cannibalisationRate') {
      return sensitivity(i, 'cannibalisationRate', 0, 1, 20).map((p) => ({ ...p, label: `${Math.round(p.x * 100)}%` }));
    }
    const be = results[chartScenario].breakEven.discountPerOrder;
    const max = Math.max(20, Math.ceil(((be ?? i.discountPerOrder) * 2) / 10) * 10, i.discountPerOrder * 2);
    return sensitivity({ ...i, discountFundedBy: 'swiggy' }, 'discountPerOrder', 0, max, 20).map((p) => ({ ...p, label: `₹${Math.round(p.x)}` }));
  }, [scenarios, chartScenario, chartAxis, results]);

  const placeholderCount = NAMES.reduce((sum, n) => sum + placeholderFields[n].length, 0);

  const setField = (name: ScenarioName, key: keyof PilotInputs, raw: string) => {
    setScenarios((prev) => {
      const next = clone(prev);
      if (FIELD_INFO[key].unit === 'funder') {
        (next[name] as any)[key] = raw as DiscountFunder;
      } else {
        const v = raw === '' ? NaN : Number(raw);
        (next[name] as any)[key] = FIELD_INFO[key].unit === 'rate' ? v / 100 : v;
      }
      return next;
    });
  };

  const displayValue = (name: ScenarioName, key: keyof PilotInputs) => {
    const v = scenarios[name][key];
    if (typeof v !== 'number') return v;
    if (Number.isNaN(v)) return '';
    return FIELD_INFO[key].unit === 'rate' ? String(Math.round(v * 10000) / 100) : String(v);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="absolute inset-0 bg-black bg-opacity-50" onClick={onClose} />

      <div className="relative mx-auto my-6 w-full max-w-5xl px-3">
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div>
                <CardTitle>Pilot model: Low / Base / High</CardTitle>
                <p className="text-sm text-gray-600 mt-1">
                  Monthly economics for one campus pilot. Formulas: lib/pilot-model.ts.
                </p>
              </div>
              <button onClick={onClose} className="text-gray-400 hover:text-gray-600" aria-label="Close">
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            {placeholderCount > 0 && (
              <div role="note" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                <strong>{placeholderCount} of {INPUT_KEYS.length * 3} inputs are still placeholders.</strong>{' '}
                The outputs below are not estimates until every tagged input is replaced with survey data.
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setScenarios(clone(PLACEHOLDER_SCENARIOS))}>
                Reset to placeholders
              </Button>
              <Button
                variant="outline"
                disabled={hasErrors}
                onClick={() => download('pilot-scenarios.json', scenariosToJSON(scenarios, placeholderFields), 'application/json')}
              >
                Export JSON
              </Button>
              <Button
                variant="outline"
                disabled={hasErrors}
                onClick={() => download('pilot-scenarios.csv', '﻿' + scenariosToCSV(scenarios, placeholderFields), 'text/csv')}
              >
                Export CSV
              </Button>
            </div>

            {/* Inputs */}
            <section>
              <h3 className="font-semibold text-gray-900 mb-2">Inputs</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-gray-600 border-b">
                      <th className="py-2 pr-3 font-medium sticky left-0 z-[1] bg-white/95 backdrop-blur min-w-[150px]">Input</th>
                      {NAMES.map((n) => (
                        <th key={n} className="py-2 px-2 font-medium min-w-[130px]">{TITLE[n]}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {INPUT_KEYS.map((key) => {
                      const info = FIELD_INFO[key];
                      const suffix = info.unit === 'rate' ? '%' : info.unit === 'rupees' ? '₹' : '';
                      return (
                        <tr key={key} className="border-b border-gray-100 align-top">
                          <td className="py-2 pr-3 sticky left-0 z-[1] bg-white/95 backdrop-blur min-w-[150px] max-w-[220px]">
                            <div className="font-medium text-gray-900">{info.label}</div>
                            <div className="text-xs text-gray-500">{info.help}</div>
                          </td>
                          {NAMES.map((n) => {
                            const isPlaceholder = placeholderFields[n].includes(key);
                            const id = `pilot-${n}-${key}`;
                            return (
                              <td key={n} className="py-2 px-2">
                                <div className="flex items-center gap-1">
                                  {info.unit === 'funder' ? (
                                    <select
                                      id={id}
                                      aria-label={`${TITLE[n]}: ${info.label}`}
                                      value={scenarios[n][key] as string}
                                      onChange={(e) => setField(n, key, e.target.value)}
                                      className="w-full rounded border border-gray-300 px-2 py-1.5"
                                    >
                                      <option value="swiggy">Swiggy</option>
                                      <option value="restaurant">Restaurant</option>
                                      <option value="none">None</option>
                                    </select>
                                  ) : (
                                    <>
                                      {suffix === '₹' && <span className="text-gray-500">₹</span>}
                                      <input
                                        id={id}
                                        aria-label={`${TITLE[n]}: ${info.label}`}
                                        type="number"
                                        inputMode="decimal"
                                        min={0}
                                        max={info.unit === 'rate' ? 100 : undefined}
                                        step="any"
                                        value={displayValue(n, key)}
                                        onChange={(e) => setField(n, key, e.target.value)}
                                        className="w-full rounded border border-gray-300 px-2 py-1.5 tabular-nums"
                                      />
                                      {suffix === '%' && <span className="text-gray-500">%</span>}
                                    </>
                                  )}
                                </div>
                                {isPlaceholder && (
                                  <span className="mt-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
                                    {PLACEHOLDER_TAG}
                                  </span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {hasErrors && (
                <ul className="mt-2 text-sm text-red-700 list-disc pl-5">
                  {NAMES.flatMap((n) => errors[n].map((e) => <li key={n + e}>{TITLE[n]}: {e}</li>))}
                </ul>
              )}
            </section>

            {/* Results */}
            {!hasErrors && (
              <section>
                <h3 className="font-semibold text-gray-900 mb-2">Results per month</h3>
                {NAMES.some((n) => results[n].contributionPerOrder < 0) && (
                  <div role="alert" className="mb-3 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">
                    <strong>Negative contribution per order</strong> in{' '}
                    {NAMES.filter((n) => results[n].contributionPerOrder < 0).map((n) => TITLE[n]).join(', ')}:
                    every incremental order in that scenario loses money.
                  </div>
                )}
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-gray-600 border-b">
                        <th className="py-2 pr-3 font-medium">Output</th>
                        {NAMES.map((n) => <th key={n} className="py-2 px-2 font-medium text-right">{TITLE[n]}</th>)}
                      </tr>
                    </thead>
                    <tbody className="tabular-nums">
                      {([
                        ['Incremental orders', (n: ScenarioName) => num(results[n].incrementalOrders)],
                        ['GOV', (n: ScenarioName) => inr(results[n].gov)],
                        ['Net revenue', (n: ScenarioName) => inr(results[n].netRevenue)],
                        ['Contribution per order', (n: ScenarioName) => inr(results[n].contributionPerOrder)],
                        ['Monthly contribution', (n: ScenarioName) => inr(results[n].monthlyContribution)],
                        ['… incl. discount paid on cannibalised orders', (n: ScenarioName) => inr(results[n].monthlyContributionNet)],
                        ['Break-even Swiggy-funded discount / order', (n: ScenarioName) =>
                          results[n].breakEven.discountPerOrder == null ? 'n/a (not Swiggy-funded)' : inr(results[n].breakEven.discountPerOrder!)],
                        ['Break-even cannibalisation rate', (n: ScenarioName) => `${Math.round(results[n].breakEven.cannibalisationRate * 1000) / 10}%`],
                      ] as [string, (n: ScenarioName) => string][]).map(([label, f]) => (
                        <tr key={label} className="border-b border-gray-100">
                          <td className="py-2 pr-3 text-gray-800">{label}</td>
                          {NAMES.map((n) => {
                            const negative =
                              (label === 'Contribution per order' && results[n].contributionPerOrder < 0) ||
                              (label === 'Monthly contribution' && results[n].monthlyContribution < 0) ||
                              (label.startsWith('…') && results[n].monthlyContributionNet < 0);
                            return (
                              <td key={n} className={`py-2 px-2 text-right whitespace-nowrap ${negative ? 'text-red-700 font-semibold' : 'text-gray-900'}`}>
                                {f(n)}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-2 text-xs text-gray-500">
                  Break-even cannibalisation is the rate at which the contribution including the discount on
                  cannibalised orders reaches zero. 100% means only full cannibalisation zeroes it.
                </p>
                {NAMES.flatMap((n) => results[n].warnings.filter((w) => !w.startsWith('Contribution per order is negative')).map((w) => (
                  <p key={n + w} className="mt-1 text-sm text-amber-800">{TITLE[n]}: {w}</p>
                )))}
              </section>
            )}

            {/* Sensitivity */}
            {!hasErrors && (
              <section>
                <div className="flex flex-wrap items-end justify-between gap-3 mb-2">
                  <h3 className="font-semibold text-gray-900">Sensitivity</h3>
                  <div className="flex flex-wrap gap-2 text-sm">
                    <select
                      aria-label="Scenario for the chart"
                      value={chartScenario}
                      onChange={(e) => setChartScenario(e.target.value as ScenarioName)}
                      className="rounded border border-gray-300 px-2 py-1.5"
                    >
                      {NAMES.map((n) => <option key={n} value={n}>{TITLE[n]} scenario</option>)}
                    </select>
                    <select
                      aria-label="Vary"
                      value={chartAxis}
                      onChange={(e) => setChartAxis(e.target.value as typeof chartAxis)}
                      className="rounded border border-gray-300 px-2 py-1.5"
                    >
                      <option value="discountPerOrder">vs Swiggy-funded discount per order</option>
                      <option value="cannibalisationRate">vs cannibalisation rate</option>
                    </select>
                  </div>
                </div>
                <p className="text-xs text-gray-500 mb-2">
                  Monthly contribution as one input changes; every other input stays as entered for the {TITLE[chartScenario]} scenario.
                  {chartAxis === 'discountPerOrder' ? ' The discount is treated as Swiggy-funded on this chart.' : ''}
                </p>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 8, right: 16, bottom: 8, left: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} interval="preserveStartEnd" minTickGap={24} />
                      <YAxis tick={{ fontSize: 12 }} tickFormatter={(v: number) => inr(v)} width={80} />
                      <Tooltip formatter={(v: number) => inr(v)} />
                      <Legend />
                      <ReferenceLine y={0} stroke="#dc2626" strokeDasharray="4 4" />
                      <Line type="monotone" dataKey="monthlyContribution" name="Monthly contribution" stroke="#2563eb" dot={false} strokeWidth={2} />
                      <Line type="monotone" dataKey="monthlyContributionNet" name="Incl. discount on cannibalised orders" stroke="#9333ea" dot={false} strokeWidth={2} strokeDasharray="6 3" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </section>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
