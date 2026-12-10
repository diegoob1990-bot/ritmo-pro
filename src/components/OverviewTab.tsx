"use client";

import React from "react";
import {
  Activity,
  Brain,
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  HeartPulse,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  ChevronRight,
  AlertTriangle,
} from "lucide-react";
import type { Workout } from "@/db/schema";
import {
  type AthleteStateResponse,
  DAY_NAMES_SHORT,
  EXPERIENCE_LABELS,
  getCategoryMeta,
  GOAL_LABELS,
  PHASE_META,
} from "@/types/app";
import {
  formatDurationMinutes,
  formatPace,
  formatPaceShort,
  formatTimeMMSS,
} from "@/lib/coaching-engine";

interface OverviewTabProps {
  data: AthleteStateResponse;
  onSelectWorkout: (workout: Workout) => void;
  onNavigateTab: (tab: string) => void;
  onAckAlert: (alertId: number) => void;
}

export function OverviewTab({
  data,
  onSelectWorkout,
  onNavigateTab,
  onAckAlert,
}: OverviewTabProps) {
  const {
    athlete,
    tests,
    workouts,
    alerts,
    hrProfile,
    pacesProfile,
    subscription,
    overloadStatus,
    bmiAssessment,
  } = data;

  const latestTest = tests[tests.length - 1];
  const currentPhaseKey =
    workouts.find((w) => w.weekNumber === athlete.currentWeek)?.phase ??
    (athlete.currentWeek <= 4 ? "base" : athlete.currentWeek <= 8 ? "desenvolvimento" : "consolidacao");
  const phaseInfo = PHASE_META[currentPhaseKey];

  const currentWeekWorkouts = workouts.filter(
    (w) => w.weekNumber === athlete.currentWeek
  );
  const activeWorkoutsOnly = workouts.filter((w) => w.category !== "descanso");
  const completedWorkouts = activeWorkoutsOnly.filter((w) => w.status === "completed");
  const totalKmLogged = completedWorkouts.reduce(
    (acc, w) => acc + (w.actualDistanceKm ?? 0),
    0
  );
  const currentWeekPlannedKm = currentWeekWorkouts.reduce(
    (acc, w) => acc + (w.distanceKm ?? 0),
    0
  );

  const completedRunsWithHr = completedWorkouts.filter(
    (w) => w.actualAvgHr && w.category !== "musculacao"
  );
  const avgHrOverall =
    completedRunsWithHr.length > 0
      ? Math.round(
          completedRunsWithHr.reduce((acc, w) => acc + (w.actualAvgHr ?? 0), 0) /
            completedRunsWithHr.length
        )
      : null;

  const activeAlerts = alerts.filter((a) => !a.resolved).slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Subscription Expiry Warning Banner when <= 14 days */}
      {subscription.isExpiringSoon && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-amber-950">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
            <div>
              <p className="text-sm font-bold">
                Aviso de Encerramento: faltam {subscription.daysRemaining} dias para o fim do seu plano de 90 dias
              </p>
              <p className="text-xs text-amber-800 mt-0.5">
                Não realizamos renovação automática sem sua autorização. Realize sua reavaliação de 3 km e gere seu Relatório Final de Evolução.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab("assinatura")}
            className="shrink-0 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 transition"
          >
            Ver Plano & Relatório
          </button>
        </div>
      )}

      {/* Hero Performance Header */}
      <div className="relative overflow-hidden rounded-2xl bg-[#0B1120] p-6 sm:p-7 text-white shadow-lg">
        <div className="absolute right-0 top-0 h-full w-1/2 bg-gradient-to-l from-orange-600/20 via-sky-500/10 to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/20 border border-orange-400/30 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-orange-300">
                Semana {athlete.currentWeek} de {athlete.mainGoal === "42km" ? 24 : 12}
              </span>
              <span className="inline-flex items-center rounded-full bg-sky-500/20 border border-sky-400/30 px-3 py-1 text-[11px] font-semibold text-sky-200">
                {phaseInfo.name}
              </span>
              <span className="inline-flex items-center rounded-full bg-slate-800 px-3 py-1 text-[11px] font-medium text-slate-300">
                {GOAL_LABELS[athlete.mainGoal]} • {EXPERIENCE_LABELS[athlete.experienceLevel]}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Olá, {athlete.fullName.split(" ")[0]} — pronto para evoluir?
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              {phaseInfo.summary}
            </p>
          </div>

          {/* Readiness & 90-Day Countdown */}
          <div className="flex flex-wrap sm:flex-nowrap gap-3">
            <div className="rounded-xl bg-slate-900/90 border border-slate-700/80 px-4 py-3.5 min-w-[148px]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Prontidão Virtual
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span
                  className={`font-mono text-2xl font-extrabold tabular-nums ${
                    overloadStatus.readinessScore >= 75
                      ? "text-emerald-400"
                      : overloadStatus.readinessScore >= 55
                      ? "text-amber-400"
                      : "text-rose-400"
                  }`}
                >
                  {overloadStatus.readinessScore}
                </span>
                <span className="text-xs text-slate-400">/100</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {overloadStatus.overloadDetected ? "Atenção à carga" : "Carga equilibrada"}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigateTab("assinatura")}
              className="rounded-xl bg-slate-900/90 border border-slate-700/80 hover:border-orange-500/60 px-4 py-3.5 text-left min-w-[155px] transition"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Plano 90 Dias
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="font-mono text-2xl font-extrabold tabular-nums text-orange-400">
                  {subscription.daysRemaining}
                </span>
                <span className="text-xs text-slate-300">dias restantes</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-orange-500"
                  style={{ width: `${subscription.progressPercent}%` }}
                />
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Telemetry Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Volume Acumulado</span>
            <Activity className="h-4 w-4 text-sky-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-slate-900">
            {totalKmLogged.toFixed(1)} <span className="text-sm font-semibold text-slate-500">km</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Esta semana: <strong className="font-mono text-slate-700">{currentWeekPlannedKm.toFixed(1)} km</strong> previstos
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Teste de 3 km Atual</span>
            <Flame className="h-4 w-4 text-orange-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-slate-900">
            {latestTest ? formatPace(latestTest.avgPaceSecPerKm) : "--:--"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {latestTest
              ? `${formatTimeMMSS(latestTest.totalTimeSeconds)} • ${latestTest.avgSpeedKmh} km/h`
              : "Aguardando teste"}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Treinos Concluídos</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-slate-900">
            {completedWorkouts.length}
            <span className="text-sm font-semibold text-slate-400">/{activeWorkoutsOnly.length}</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {activeWorkoutsOnly.length > 0
              ? `${Math.round((completedWorkouts.length / activeWorkoutsOnly.length) * 100)}% do ciclo de ${athlete.mainGoal === "42km" ? 24 : 12} semanas`
              : "—"}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>FC Média / Zonas</span>
            <HeartPulse className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-slate-900">
            {avgHrOverall ? `${avgHrOverall}` : `${hrProfile.zones[1].minBpm}–${hrProfile.zones[1].maxBpm}`}{" "}
            <span className="text-sm font-semibold text-slate-500">bpm</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {hrProfile.isEstimated ? "Zonas estimadas (Tanaka)" : "Zonas personalizadas"}
          </p>
        </div>
      </div>

      {/* Virtual Coach Intelligence Briefing */}
      <div
        className={`rounded-2xl border p-5 shadow-xs ${
          overloadStatus.severity === "critical"
            ? "border-rose-300 bg-rose-50/70"
            : overloadStatus.severity === "warning"
            ? "border-amber-300 bg-amber-50/70"
            : "border-slate-200 bg-white"
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                overloadStatus.severity === "critical"
                  ? "bg-rose-600 text-white"
                  : overloadStatus.severity === "warning"
                  ? "bg-amber-500 text-white"
                  : "bg-[#0B1120] text-orange-400"
              }`}
            >
              {overloadStatus.overloadDetected ? (
                <ShieldAlert className="h-5 w-5" />
              ) : (
                <Brain className="h-5 w-5" />
              )}
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
                  Inteligência do Treinador Virtual
                </span>
                <span className="text-[11px] text-slate-400">• Monitoramento contínuo</span>
              </div>
              <h2 className="text-base font-bold text-slate-900">
                {overloadStatus.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {overloadStatus.message} {overloadStatus.recommendation}
              </p>
              <p className="text-[11px] text-slate-500 pt-1">
                IMC complementar: <strong className="font-mono">{bmiAssessment.bmi}</strong> ({bmiAssessment.classification}) — {bmiAssessment.coachingNote}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab("evolucao")}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
          >
            <TrendingUp className="h-3.5 w-3.5 text-orange-600" />
            Painel de Evolução
          </button>
        </div>

        {/* Unread Coach Alerts */}
        {activeAlerts.length > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-200/80 space-y-2">
            {activeAlerts.map((alert) => (
              <div
                key={alert.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs"
              >
                <div className="flex items-start gap-2">
                  <Sparkles className="h-4 w-4 shrink-0 text-orange-500 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-900">{alert.title}:</span>{" "}
                    <span className="text-slate-600">{alert.message}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onAckAlert(alert.id)}
                  className="shrink-0 text-[11px] font-bold text-sky-700 hover:text-sky-900 underline"
                >
                  Ciente
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Current Week Agenda + Quick Paces */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Current Week Sessions */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="h-4.5 w-4.5 text-orange-600" />
                Agenda da Semana {athlete.currentWeek}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Clique em qualquer treino para ver orientações e registrar conclusão/fadiga.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("calendario")}
              className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:text-orange-700"
            >
              Ver planilha completa
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-2.5">
            {currentWeekWorkouts.map((w) => {
              const meta = getCategoryMeta(w.category);
              const done = w.status === "completed";
              return (
                <button
                  type="button"
                  key={w.id}
                  onClick={() => onSelectWorkout(w)}
                  className={`w-full text-left flex items-center justify-between gap-3 rounded-xl border border-slate-200 border-l-4 ${meta.borderAccent} p-3.5 hover:bg-slate-50 transition ${
                    done ? "opacity-80 bg-slate-50/70" : "bg-white"
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="flex flex-col items-center justify-center rounded-lg bg-slate-100 px-2.5 py-1.5 text-center shrink-0">
                      <span className="text-[10px] font-bold uppercase text-slate-500">
                        {DAY_NAMES_SHORT[w.dayOfWeek]}
                      </span>
                      <span className="font-mono text-xs font-bold text-slate-800">
                        {w.scheduledDate.slice(8, 10)}/{w.scheduledDate.slice(5, 7)}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.badgeClass}`}>
                          {meta.shortLabel}
                        </span>
                        {w.adjustedByCoach && (
                          <span className="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            Adaptado
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-sm font-bold text-slate-900">
                        {w.title}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                        {w.targetPaceMinSec && w.targetPaceMaxSec && (
                          <span className="font-mono font-semibold text-sky-700">
                            {formatPaceShort(w.targetPaceMinSec)}–{formatPaceShort(w.targetPaceMaxSec)}/km
                          </span>
                        )}
                        {w.targetHrMin && w.targetHrMax && (
                          <span className="font-mono">
                            {w.targetHrMin}–{w.targetHrMax} bpm
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDurationMinutes(w.estimatedDurationMin)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {done ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Feito
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                        Abrir
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Quick Paces & HR Reference */}
        <div className="lg:col-span-5 space-y-5">
          {pacesProfile && (
            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  Seus Ritmos de Corrida
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigateTab("zonas")}
                  className="text-xs font-bold text-orange-600 hover:text-orange-700"
                >
                  Ver intervalados →
                </button>
              </div>
              <div className="space-y-2">
                {pacesProfile.basePaces.map((p) => (
                  <div
                    key={p.key}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900">{p.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {p.hrZone} • {p.hrRangeLabel}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-sm font-extrabold tabular-nums text-slate-900">
                        {p.paceRangeLabel}
                      </p>
                      <p className="font-mono text-[10px] text-slate-500">
                        {p.speedRangeKmh}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Compact 5 HR Zones */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  5 Zonas Cardíacas
                </h2>
                <p className="text-[11px] text-slate-500">
                  {hrProfile.isEstimated ? "Estimativa fisiológica (Tanaka)" : hrProfile.methodLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab("zonas")}
                className="text-xs font-bold text-sky-700 hover:text-sky-900"
              >
                Detalhar
              </button>
            </div>
            <div className="space-y-2">
              {hrProfile.zones.map((z) => (
                <div key={z.zone} className="flex items-center gap-3 text-xs">
                  <span
                    className="w-7 text-center rounded font-mono font-bold text-white py-0.5 text-[11px]"
                    style={{ backgroundColor: z.barHex }}
                  >
                    {z.code}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between">
                      <span className="font-semibold text-slate-800 truncate">
                        {z.name.replace(/^Zona \d — /, "")}
                      </span>
                      <span className="font-mono font-bold tabular-nums text-slate-900 ml-2">
                        {z.minBpm}–{z.maxBpm} bpm
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
