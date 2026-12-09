"use client";

import React, { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
  AreaChart,
  Area,
  Legend,
} from "recharts";
import {
  TrendingUp,
  Award,
  HeartPulse,
  Scale,
  Activity,
  Flame,
  Plus,
  RefreshCw,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import type { AthleteStateResponse } from "@/types/app";
import { formatPace, formatTimeMMSS } from "@/lib/coaching-engine";
import { ThreeKmTestGate } from "./ThreeKmTestGate";

interface EvolutionTabProps {
  data: AthleteStateResponse;
  onUpdated: () => void;
}

export function EvolutionTab({ data, onUpdated }: EvolutionTabProps) {
  const { athlete, tests, workouts, weightLogs, reevaluationComparison } = data;
  const [showReevalForm, setShowReevalForm] = useState(false);
  const [newWeight, setNewWeight] = useState(athlete.weightKg.toString());
  const [weightNote, setWeightNote] = useState("");
  const [savingWeight, setSavingWeight] = useState(false);

  const metrics = useMemo(() => {
    const activeWorkouts = workouts.filter((w) => w.category !== "descanso");
    const completed = activeWorkouts.filter((w) => w.status === "completed");
    const completedRuns = completed.filter(
      (w) => w.category !== "musculacao" && (w.actualDistanceKm ?? 0) > 0
    );

    const totalKm = completedRuns.reduce((s, w) => s + (w.actualDistanceKm ?? 0), 0);

    const runsWithPace = completedRuns.filter((w) => (w.actualAvgPaceSec ?? 0) > 0);
    const avgPaceSec =
      runsWithPace.length > 0
        ? runsWithPace.reduce((s, w) => s + (w.actualAvgPaceSec ?? 0), 0) / runsWithPace.length
        : null;
    const bestPaceSec =
      runsWithPace.length > 0
        ? Math.min(...runsWithPace.map((w) => w.actualAvgPaceSec as number))
        : null;

    const runsWithHr = completedRuns.filter((w) => (w.actualAvgHr ?? 0) > 0);
    const avgHr =
      runsWithHr.length > 0
        ? Math.round(
            runsWithHr.reduce((s, w) => s + (w.actualAvgHr ?? 0), 0) / runsWithHr.length
          )
        : null;

    const weeklyData = Array.from({ length: 12 }, (_, i) => {
      const wk = i + 1;
      const wkWorkouts = workouts.filter((w) => w.weekNumber === wk);
      const plannedKm = Number(
        wkWorkouts.reduce((s, w) => s + (w.distanceKm ?? 0), 0).toFixed(1)
      );
      const completedKm = Number(
        wkWorkouts
          .filter((w) => w.status === "completed")
          .reduce((s, w) => s + (w.actualDistanceKm ?? 0), 0)
          .toFixed(1)
      );
      const completedLoad = wkWorkouts
        .filter((w) => w.status === "completed")
        .reduce((s, w) => {
          const rpe = w.perceivedEffort ?? 5;
          const dur = w.actualDurationMin ?? w.estimatedDurationMin;
          return s + Math.round((dur * rpe) / 5);
        }, 0);
      const plannedLoad = wkWorkouts.reduce((s, w) => s + w.plannedLoad, 0);

      return {
        week: `S${wk}`,
        plannedKm,
        completedKm,
        completedLoad,
        plannedLoad,
      };
    });

    const monthlyVolume = [1, 2, 3].map((monthIdx) => {
      const startW = (monthIdx - 1) * 4 + 1;
      const endW = monthIdx * 4;
      const mWorkouts = workouts.filter(
        (w) => w.weekNumber >= startW && w.weekNumber <= endW
      );
      const planned = Number(
        mWorkouts.reduce((s, w) => s + (w.distanceKm ?? 0), 0).toFixed(1)
      );
      const done = Number(
        mWorkouts
          .filter((w) => w.status === "completed")
          .reduce((s, w) => s + (w.actualDistanceKm ?? 0), 0)
          .toFixed(1)
      );
      return {
        label:
          monthIdx === 1
            ? "Mês 1 (Base)"
            : monthIdx === 2
            ? "Mês 2 (Desenvolvimento)"
            : "Mês 3 (Consolidação)",
        planned,
        done,
      };
    });

    const weightChartData = weightLogs.map((wl) => ({
      date: new Date(wl.recordedAt).toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
      }),
      peso: wl.weightKg,
    }));

    return {
      totalKm,
      avgPaceSec,
      bestPaceSec,
      avgHr,
      completedCount: completed.length,
      totalActiveCount: activeWorkouts.length,
      weeklyData,
      monthlyVolume,
      weightChartData,
    };
  }, [workouts, weightLogs]);

  const handleLogWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWeight) return;
    setSavingWeight(true);
    try {
      const res = await fetch(`/api/athletes/${athlete.id}/weight`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weightKg: Number(newWeight),
          notes: weightNote.trim(),
        }),
      });
      if (res.ok) {
        setWeightNote("");
        onUpdated();
      }
    } finally {
      setSavingWeight(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Performance Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500 flex items-center justify-between">
            Pace Médio
            <Activity className="h-4 w-4 text-sky-600" />
          </p>
          <p className="mt-2 font-mono text-xl font-extrabold tabular-nums text-slate-900">
            {metrics.avgPaceSec ? formatPace(metrics.avgPaceSec) : "--:--"}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Corridas registradas</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500 flex items-center justify-between">
            Melhor Pace
            <Award className="h-4 w-4 text-orange-600" />
          </p>
          <p className="mt-2 font-mono text-xl font-extrabold tabular-nums text-orange-600">
            {metrics.bestPaceSec ? formatPace(metrics.bestPaceSec) : "--:--"}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Melhor sessão no ciclo</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500 flex items-center justify-between">
            FC Média Geral
            <HeartPulse className="h-4 w-4 text-rose-600" />
          </p>
          <p className="mt-2 font-mono text-xl font-extrabold tabular-nums text-slate-900">
            {metrics.avgHr ? `${metrics.avgHr} bpm` : "Sem dados"}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Média das corridas</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500 flex items-center justify-between">
            Treinos Concluídos
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </p>
          <p className="mt-2 font-mono text-xl font-extrabold tabular-nums text-emerald-700">
            {metrics.completedCount}/{metrics.totalActiveCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {metrics.totalActiveCount > 0
              ? `${Math.round((metrics.completedCount / metrics.totalActiveCount) * 100)}% de aderência`
              : "—"}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs col-span-2 lg:col-span-1">
          <p className="text-xs font-semibold text-slate-500 flex items-center justify-between">
            Peso Atual
            <Scale className="h-4 w-4 text-indigo-600" />
          </p>
          <p className="mt-2 font-mono text-xl font-extrabold tabular-nums text-slate-900">
            {athlete.weightKg.toFixed(1)} kg
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {weightLogs.length > 1
              ? `${(athlete.weightKg - weightLogs[0].weightKg) >= 0 ? "+" : ""}${(
                  athlete.weightKg - weightLogs[0].weightKg
                ).toFixed(1)} kg desde o início`
              : "Avaliação inicial"}
          </p>
        </div>
      </div>

      {/* SECTION: PERIODIC REEVALUATION (3 KM TEST EVOLUTION) */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Flame className="h-5 w-5 text-orange-600" />
              Reavaliação Periódica — Evolução do Teste de 3 km
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare o resultado inicial com novos testes de 3 km para medir ganhos reais e recalcular seus ritmos.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowReevalForm((v) => !v)}
            className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-orange-700 transition"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {showReevalForm ? "Fechar formulário" : "Registrar Nova Reavaliação de 3 km"}
          </button>
        </div>

        {showReevalForm && (
          <div className="border-t border-slate-200 pt-5">
            <ThreeKmTestGate
              athlete={athlete}
              mode="reevaluation"
              onTestCompleted={() => {
                setShowReevalForm(false);
                onUpdated();
              }}
              onCancel={() => setShowReevalForm(false)}
            />
          </div>
        )}

        {/* Comparison Panel if >= 2 tests */}
        {reevaluationComparison ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-emerald-950">
                Comparativo Oficial: Teste Inicial vs Reavaliação Atual
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
                {reevaluationComparison.improved ? (
                  <>
                    <ArrowDownRight className="h-3.5 w-3.5" />
                    Evolução de {Math.abs(reevaluationComparison.timeDiffSeconds)}s nos 3 km
                  </>
                ) : (
                  <>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                    Diferença de +{reevaluationComparison.timeDiffSeconds}s
                  </>
                )}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl bg-white border border-emerald-200 p-4">
                <p className="text-[11px] font-bold uppercase text-slate-400">Teste Inicial</p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-slate-800">
                  {formatTimeMMSS(reevaluationComparison.initialTest.totalTimeSeconds)}
                </p>
                <p className="text-xs font-mono text-slate-600 mt-1">
                  Pace: {formatPace(reevaluationComparison.initialTest.avgPaceSecPerKm)} •{" "}
                  {reevaluationComparison.initialTest.avgSpeedKmh} km/h
                </p>
              </div>

              <div className="rounded-xl bg-[#0B1120] text-white p-4">
                <p className="text-[11px] font-bold uppercase text-orange-400">
                  Reavaliação Atual
                </p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-white">
                  {formatTimeMMSS(reevaluationComparison.latestTest.totalTimeSeconds)}
                </p>
                <p className="text-xs font-mono text-sky-300 mt-1">
                  Pace: {formatPace(reevaluationComparison.latestTest.avgPaceSecPerKm)} •{" "}
                  {reevaluationComparison.latestTest.avgSpeedKmh} km/h
                </p>
              </div>

              <div className="rounded-xl bg-white border border-emerald-200 p-4">
                <p className="text-[11px] font-bold uppercase text-slate-400">
                  Evolução do Pace & VDOT
                </p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-700">
                  {reevaluationComparison.paceDiffSecPerKm <= 0 ? "" : "+"}
                  {reevaluationComparison.paceDiffSecPerKm.toFixed(0)} s/km
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  VDOT: {reevaluationComparison.initialTest.estimatedVdot} →{" "}
                  <strong>{reevaluationComparison.latestTest.estimatedVdot}</strong>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-1.5">
                <p className="font-bold text-slate-900">Melhorias Observadas</p>
                <ul className="space-y-1 text-slate-700 list-disc list-inside">
                  {reevaluationComparison.improvements.map((imp, idx) => (
                    <li key={idx}>{imp}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-1.5">
                <p className="font-bold text-slate-900">Análise Cardiovascular Comparativa</p>
                <p className="text-slate-700 leading-relaxed">
                  {reevaluationComparison.cardiovascularNote}
                </p>
                <p className="text-[11px] font-semibold text-emerald-700 pt-1">
                  ✓ Ritmos de treino e próximas sessões recalculados automaticamente.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tests.map((t) => (
              <div
                key={t.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <span className="inline-flex rounded-full bg-orange-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-orange-800">
                    {t.testType === "inicial" ? "Teste Inicial de Referência" : "Reavaliação"}
                  </span>
                  <p className="mt-1.5 font-mono text-2xl font-extrabold text-slate-900">
                    {formatTimeMMSS(t.totalTimeSeconds)}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {new Date(t.testDate).toLocaleDateString("pt-BR")}
                    {t.avgHr ? ` • FC Média ${t.avgHr} bpm` : ""}
                  </p>
                </div>
                <div className="text-right font-mono">
                  <p className="text-base font-extrabold text-sky-700">
                    {formatPace(t.avgPaceSecPerKm)}
                  </p>
                  <p className="text-xs text-slate-600">{t.avgSpeedKmh} km/h</p>
                  <p className="text-[11px] text-slate-400">VDOT {t.estimatedVdot}</p>
                </div>
              </div>
            ))}
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/40 p-4 flex flex-col justify-center text-xs text-slate-600">
              <p className="font-bold text-slate-800">Pronto para sua próxima reavaliação?</p>
              <p className="mt-1 leading-relaxed">
                Recomendamos realizar um novo teste de 3 km na Semana 12 (ou após 6–8 semanas de treino consistente) para comparar evolução de tempo, pace e capacidade cardiovascular.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* CHARTS ROW 1: WEEKLY MILEAGE & MONTHLY VOLUME */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="h-4.5 w-4.5 text-sky-600" />
              Quilômetros por Semana (Previsto vs Realizado)
            </h3>
            <p className="text-xs text-slate-500">
              Progressão controlada com semanas de assimilação (S4, S8) e polimento (S12).
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.weeklyData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="week" tick={{ fontSize: 11, fill: "#64748B" }} />
                <YAxis tick={{ fontSize: 11, fill: "#64748B" }} unit=" km" />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E2E8F0",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="plannedKm" name="Previsto (km)" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="completedKm" name="Realizado (km)" fill="#0284C7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Volume Cards */}
        <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Volume Mensal</h3>
            <p className="text-xs text-slate-500">Distribuição pelas 3 fases do programa</p>
          </div>
          <div className="space-y-3.5">
            {metrics.monthlyVolume.map((m) => {
              const pct = m.planned > 0 ? Math.min(100, Math.round((m.done / m.planned) * 100)) : 0;
              return (
                <div key={m.label} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{m.label}</span>
                    <span className="font-mono font-bold text-sky-700">{pct}%</span>
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between font-mono">
                    <span className="text-lg font-extrabold text-slate-900">
                      {m.done} km
                    </span>
                    <span className="text-xs text-slate-500">de {m.planned} km</span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-orange-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* CHARTS ROW 2: TRAINING LOAD & BODY WEIGHT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Evolução da Carga de Treinamento (Unidades de Carga)
            </h3>
            <p className="text-xs text-slate-500">
              Combina duração e intensidade (corrida + musculação) para prevenir excesso de carga.
            </p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.weeklyData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="week" tick={{ fontSize: 11, fill: "#64748B" }} />
                <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E2E8F0",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Area
                  type="monotone"
                  dataKey="plannedLoad"
                  name="Carga Planejada"
                  stroke="#94A3B8"
                  fill="#F1F5F9"
                />
                <Area
                  type="monotone"
                  dataKey="completedLoad"
                  name="Carga Realizada"
                  stroke="#EA580C"
                  fill="#FFEDD5"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Body Weight Tracking */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Scale className="h-4.5 w-4.5 text-indigo-600" />
              Acompanhamento de Peso Corporal
            </h3>
            <p className="text-xs text-slate-500">
              Registro complementar (não altera isoladamente seus ritmos).
            </p>
          </div>

          <div className="h-40 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={metrics.weightChartData} margin={{ top: 6, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#64748B" }} />
                <YAxis domain={["dataMin - 1", "dataMax + 1"]} tick={{ fontSize: 11, fill: "#64748B" }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E2E8F0",
                    fontSize: "12px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="peso"
                  name="Peso (kg)"
                  stroke="#4F46E5"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#4F46E5" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <form onSubmit={handleLogWeight} className="flex flex-wrap sm:flex-nowrap gap-2 pt-1">
            <input
              type="number"
              step="0.1"
              min={30}
              max={250}
              required
              value={newWeight}
              onChange={(e) => setNewWeight(e.target.value)}
              placeholder="Peso (kg)"
              className="w-24 rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono font-bold"
            />
            <input
              type="text"
              value={weightNote}
              onChange={(e) => setWeightNote(e.target.value)}
              placeholder="Nota opcional..."
              className="flex-1 min-w-[120px] rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={savingWeight}
              className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" />
              Registrar
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
