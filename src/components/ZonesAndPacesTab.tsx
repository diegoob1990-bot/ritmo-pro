"use client";

import React, { useState } from "react";
import {
  HeartPulse,
  Gauge,
  AlertTriangle,
  CheckCircle2,
  Info,
  Flame,
  SlidersHorizontal,
  Save,
} from "lucide-react";
import type { AthleteStateResponse } from "@/types/app";

interface ZonesAndPacesTabProps {
  data: AthleteStateResponse;
  onUpdated: () => void;
}

export function ZonesAndPacesTab({ data, onUpdated }: ZonesAndPacesTabProps) {
  const { athlete, hrProfile, pacesProfile } = data;
  const [editingHr, setEditingHr] = useState(false);
  const [maxHr, setMaxHr] = useState(athlete.maxHrKnown?.toString() ?? "");
  const [restingHr, setRestingHr] = useState(athlete.restingHrKnown?.toString() ?? "");
  const [thresholdHr, setThresholdHr] = useState(athlete.thresholdHrKnown?.toString() ?? "");
  const [saving, setSaving] = useState(false);

  const handleSaveHr = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/athletes/${athlete.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maxHrKnown: maxHr ? Number(maxHr) : null,
          restingHrKnown: restingHr ? Number(restingHr) : null,
          thresholdHrKnown: thresholdHr ? Number(thresholdHr) : null,
        }),
      });
      if (res.ok) {
        setEditingHr(false);
        onUpdated();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* SECTION 1: HEART RATE ZONES */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                <HeartPulse className="h-5 w-5 text-rose-600" />
                5 Zonas de Frequência Cardíaca
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-0.5 text-xs font-bold ${
                  hrProfile.isEstimated
                    ? "border-amber-300 bg-amber-50 text-amber-800"
                    : "border-emerald-300 bg-emerald-50 text-emerald-800"
                }`}
              >
                {hrProfile.isEstimated ? (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Estimativa Fisiológica
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Cálculo Individualizado
                  </>
                )}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Método ativo: <strong className="text-slate-800">{hrProfile.methodLabel}</strong> • FCmáx base:{" "}
              <strong className="font-mono text-slate-900">{hrProfile.maxHrUsed} bpm</strong>
              {hrProfile.restingHrUsed && (
                <>
                  {" "}
                  • FCrep: <strong className="font-mono text-slate-900">{hrProfile.restingHrUsed} bpm</strong>
                </>
              )}
              {hrProfile.thresholdHrUsed && (
                <>
                  {" "}
                  • Limiar: <strong className="font-mono text-slate-900">{hrProfile.thresholdHrUsed} bpm</strong>
                </>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setEditingHr((v) => !v)}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {editingHr ? "Cancelar edição" : "Calibrar FCmáx / FCrep"}
          </button>
        </div>

        {/* Inline HR Calibration Form */}
        {editingHr && (
          <form
            onSubmit={handleSaveHr}
            className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3"
          >
            <p className="text-xs text-slate-600">
              Informe valores medidos diretamente (relógio/cinta ou teste ergoespirométrico) para recalcular automaticamente suas 5 zonas e os treinos futuros. Deixe em branco para usar estimativa por idade.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  FC Máxima conhecida (bpm)
                </label>
                <input
                  type="number"
                  min={130}
                  max={230}
                  value={maxHr}
                  onChange={(e) => setMaxHr(e.target.value)}
                  placeholder="Ex: 190"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  FC de Repouso (bpm)
                </label>
                <input
                  type="number"
                  min={32}
                  max={110}
                  value={restingHr}
                  onChange={(e) => setRestingHr(e.target.value)}
                  placeholder="Ex: 54"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  FC de Limiar (opcional)
                </label>
                <input
                  type="number"
                  min={110}
                  max={215}
                  value={thresholdHr}
                  onChange={(e) => setThresholdHr(e.target.value)}
                  placeholder="Ex: 173"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white hover:bg-orange-700 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? "Recalculando..." : "Salvar e Recalcular Zonas"}
              </button>
            </div>
          </form>
        )}

        {/* Scientific Disclaimer */}
        <div
          className={`flex items-start gap-3 rounded-xl border p-3.5 text-xs leading-relaxed ${
            hrProfile.isEstimated
              ? "border-amber-200 bg-amber-50/80 text-amber-950"
              : "border-sky-200 bg-sky-50/70 text-sky-950"
          }`}
        >
          <Info className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{hrProfile.disclaimer}</span>
        </div>

        {/* 5 Zones Detailed Cards */}
        <div className="space-y-3">
          {hrProfile.zones.map((z) => {
            const widthPct = Math.min(100, Math.max(25, z.zone * 20));
            return (
              <div
                key={z.zone}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 transition hover:bg-white hover:shadow-xs"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-extrabold text-white shadow-xs"
                      style={{ backgroundColor: z.barHex }}
                    >
                      {z.code}
                    </span>
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">{z.name}</h3>
                      <p className="text-xs text-slate-500">{z.percentLabel}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="hidden sm:block w-36 h-2.5 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${widthPct}%`, backgroundColor: z.barHex }}
                      />
                    </div>
                    <div className="rounded-xl bg-[#0B1120] px-3.5 py-1.5 text-white font-mono text-sm font-bold tabular-nums">
                      {z.minBpm} – {z.maxBpm} <span className="text-[11px] font-normal text-slate-400">bpm</span>
                    </div>
                  </div>
                </div>

                <div className="mt-3.5 grid grid-cols-1 md:grid-cols-3 gap-3 border-t border-slate-200/80 pt-3 text-xs">
                  <div>
                    <span className="font-bold uppercase tracking-wider text-[10px] text-slate-400 block">
                      Objetivo Fisiológico
                    </span>
                    <p className="mt-0.5 text-slate-700 leading-relaxed">{z.physiologicalObjective}</p>
                  </div>
                  <div>
                    <span className="font-bold uppercase tracking-wider text-[10px] text-slate-400 block">
                      Treinos Indicados
                    </span>
                    <p className="mt-0.5 text-slate-700 leading-relaxed">{z.recommendedWorkouts}</p>
                  </div>
                  <div>
                    <span className="font-bold uppercase tracking-wider text-[10px] text-slate-400 block">
                      Sensação de Esforço Esperada
                    </span>
                    <p className="mt-0.5 text-slate-700 leading-relaxed">{z.perceivedEffort}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 2: INDIVIDUALIZED RUNNING PACES */}
      {pacesProfile && (
        <>
          <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                  <Gauge className="h-5 w-5 text-sky-600" />
                  Ritmos Individualizados de Corrida
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {pacesProfile.methodologyNote}
                </p>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-white shrink-0">
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-slate-400">
                    Ref. Teste 3 km
                  </span>
                  <span className="font-mono text-sm font-bold text-orange-400">
                    {pacesProfile.reference3kPaceLabel}
                  </span>
                </div>
                <div className="h-7 w-px bg-slate-700 mx-1" />
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-slate-400">
                    VDOT Est.
                  </span>
                  <span className="font-mono text-sm font-bold text-sky-300">
                    {pacesProfile.estimatedVdot}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pacesProfile.basePaces.map((p) => {
                const borderColors: Record<string, string> = {
                  emerald: "border-l-emerald-500",
                  sky: "border-l-sky-500",
                  indigo: "border-l-indigo-500",
                  amber: "border-l-amber-500",
                };
                return (
                  <div
                    key={p.key}
                    className={`rounded-xl border border-slate-200 border-l-4 ${
                      borderColors[p.color] ?? "border-l-sky-500"
                    } bg-slate-50/50 p-4 space-y-2.5`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-extrabold text-slate-900">{p.name}</h3>
                        <p className="text-xs font-semibold text-slate-500">
                          {p.hrZone} • {p.hrRangeLabel}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="inline-block rounded-lg bg-white border border-slate-200 px-3 py-1 font-mono text-sm font-extrabold tabular-nums text-slate-900">
                          {p.paceRangeLabel}
                        </span>
                        <p className="mt-1 font-mono text-[11px] text-slate-500">
                          {p.speedRangeKmh}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      <strong>Objetivo:</strong> {p.objective}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      <strong>Execução:</strong> {p.guidance}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SECTION 3: INTERVAL PACES MATRIX (400m, 600m, 800m, 1000m, 2000m) */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                <Flame className="h-5 w-5 text-rose-600" />
                Prescrição de Treinos Intervalados (400 m a 2.000 m)
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Ritmos específicos por distância, tempo parcial de cada tiro e intervalos de recuperação calculados individualmente.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-3.5 rounded-tl-xl">Distância</th>
                    <th className="py-3 px-3.5">Pace-Alvo</th>
                    <th className="py-3 px-3.5">Parcial / Tiro</th>
                    <th className="py-3 px-3.5">Recuperação</th>
                    <th className="py-3 px-3.5">Zona FC</th>
                    <th className="py-3 px-3.5 rounded-tr-xl">Sessão Típica & Objetivo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pacesProfile.intervals.map((item) => (
                    <tr key={item.distanceMeters} className="hover:bg-rose-50/30 transition">
                      <td className="py-3.5 px-3.5 font-mono font-extrabold text-slate-900 whitespace-nowrap">
                        <span className="inline-flex rounded-lg bg-rose-100 px-2.5 py-1 text-rose-800">
                          {item.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-3.5 font-mono font-extrabold text-rose-700 tabular-nums whitespace-nowrap">
                        {item.paceLabel}
                      </td>
                      <td className="py-3.5 px-3.5 font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        {item.splitTimeLabel}
                      </td>
                      <td className="py-3.5 px-3.5 text-xs text-slate-700">
                        {item.recoveryLabel}
                      </td>
                      <td className="py-3.5 px-3.5 text-xs font-mono font-semibold text-slate-700 whitespace-nowrap">
                        {item.hrZone}
                      </td>
                      <td className="py-3.5 px-3.5 text-xs text-slate-600 min-w-[220px]">
                        <p className="font-semibold text-slate-800">{item.typicalSession}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">{item.objective}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
