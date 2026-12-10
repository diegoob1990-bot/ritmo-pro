"use client";

import React, { useState } from "react";
import {
  CalendarClock,
  ShieldCheck,
  FileText,
  Printer,
  AlertTriangle,
  Lock,
  RefreshCw,
  CheckCircle2,
  Info,
} from "lucide-react";
import {
  type AthleteStateResponse,
  EXPERIENCE_LABELS,
  GOAL_LABELS,
} from "@/types/app";
import { formatPace, formatTimeMMSS } from "@/lib/coaching-engine";

interface SubscriptionAndReportTabProps {
  data: AthleteStateResponse;
  onUpdated: () => void;
}

export function SubscriptionAndReportTab({
  data,
  onUpdated,
}: SubscriptionAndReportTabProps) {
  const {
    athlete,
    subscription,
    tests,
    workouts,
    hrProfile,
    pacesProfile,
    reevaluationComparison,
  } = data;

  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const cycleDays = athlete.mainGoal === "42km" ? 180 : 90;

  const runSubscriptionAction = async (action: string) => {
    setLoadingAction(action);
    try {
      const res = await fetch(`/api/athletes/${athlete.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscriptionAction: action }),
      });
      if (res.ok) {
        onUpdated();
      }
    } finally {
      setLoadingAction(null);
    }
  };

  const activeWorkouts = workouts.filter((w) => w.category !== "descanso");
  const completedWorkouts = activeWorkouts.filter((w) => w.status === "completed");
  const completedRuns = completedWorkouts.filter((w) => w.category !== "musculacao");
  const completedStrength = completedWorkouts.filter((w) => w.category === "musculacao");
  const totalKm = completedRuns.reduce((s, w) => s + (w.actualDistanceKm ?? 0), 0);

  const initialTest = tests[0] ?? null;
  const latestTest = tests[tests.length - 1] ?? null;

  return (
    <div className="space-y-6">
      {/* Subscription Status Card */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-5 no-print">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                <CalendarClock className="h-5 w-5 text-orange-600" />
                Assinatura e Acesso — Programa de {athlete.mainGoal === "42km" ? "180 Dias (24 Semanas)" : "90 Dias (12 Semanas)"}
              </h1>
              {subscription.isExpired ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-3 py-0.5 text-xs font-bold text-rose-800">
                  <Lock className="h-3.5 w-3.5" />
                  Ciclo Encerrado
                </span>
              ) : subscription.isExpiringSoon ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-0.5 text-xs font-bold text-amber-800">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Encerramento Próximo
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Ativo
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Início:{" "}
              <strong className="text-slate-700">
                {new Date(subscription.startDateIso).toLocaleDateString("pt-BR")}
              </strong>{" "}
              • Término previsto:{" "}
              <strong className="text-slate-700">
                {new Date(subscription.endDateIso).toLocaleDateString("pt-BR")}
              </strong>{" "}
              • Renovação automática:{" "}
              <strong className="text-emerald-700">Desativada (sem cobranças sem autorização)</strong>
            </p>
          </div>

          <div className="rounded-xl bg-[#0B1120] px-5 py-3.5 text-white text-right shrink-0">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Tempo Restante
            </span>
            <span className="font-mono text-2xl font-extrabold tabular-nums text-orange-400">
              {subscription.daysRemaining}{" "}
              <span className="text-xs font-medium text-slate-300">de {cycleDays} dias</span>
            </span>
          </div>
        </div>

        {/* 90-Day Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-semibold text-slate-600">
            <span>Dia {subscription.daysElapsed} de {cycleDays}</span>
            <span>{subscription.progressPercent}% do ciclo percorrido</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 border border-slate-200">
            <div
              className={`h-full rounded-full transition-all ${
                subscription.isExpired
                  ? "bg-rose-500"
                  : subscription.isExpiringSoon
                  ? "bg-amber-500"
                  : "bg-orange-500"
              }`}
              style={{ width: `${subscription.progressPercent}%` }}
            />
          </div>
        </div>

        {/* Transparent Rules Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-1.5">
            <p className="font-bold text-slate-900 flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Transparência de Cobrança
            </p>
            <p className="text-slate-600 leading-relaxed">
              Seu plano dá acesso integral por {cycleDays} dias (planilha de corrida, zonas, musculação e acompanhamento). Nenhuma nova cobrança é realizada sem sua autorização expressa.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-1.5">
            <p className="font-bold text-slate-900 flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Aviso Prévio & Encerramento
            </p>
            <p className="text-slate-600 leading-relaxed">
              Você recebe um aviso claro nos últimos 14 dias. Ao completar {athlete.mainGoal === "42km" ? "180" : "90"} dias, os recursos exclusivos do plano são encerrados automaticamente, preservando seu Relatório Final.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-1.5">
            <p className="font-bold text-slate-900 flex items-center gap-1.5">
              <Info className="h-4 w-4 text-sky-600" />
              Cancelamento & Renovação
            </p>
            <p className="text-slate-600 leading-relaxed">
              Você decide livremente se deseja iniciar um novo ciclo após a reavaliação final, respeitando integralmente os termos informados na contratação.
            </p>
          </div>
        </div>

        {/* Action & Simulation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Testar regras de ciclo ({cycleDays} dias):
            </span>
            <button
              type="button"
              disabled={loadingAction !== null}
              onClick={() => runSubscriptionAction("simulate_expiring_soon")}
              className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 transition"
            >
              Simular Aviso (8 dias)
            </button>
            <button
              type="button"
              disabled={loadingAction !== null}
              onClick={() => runSubscriptionAction("simulate_expired")}
              className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-800 hover:bg-rose-100 transition"
            >
              Simular {cycleDays} Dias Expirados
            </button>
            <button
              type="button"
              disabled={loadingAction !== null}
              onClick={() => runSubscriptionAction("restore_active")}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
            >
              Restaurar Ativo
            </button>
          </div>

          <button
            type="button"
            disabled={loadingAction !== null}
            onClick={() => runSubscriptionAction("renew_90_days")}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-orange-700 transition"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {subscription.isExpired
              ? "Autorizar Renovação — Novo Ciclo de {cycleDays} Dias"
              : "Renovar Novo Ciclo (+{cycleDays} dias)"}
          </button>
        </div>
      </div>

      {/* FINAL EVOLUTION REPORT (Always visible — even after 90-day expiration!) */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-700">
              <FileText className="h-3.5 w-3.5 text-orange-600" />
              Documento Oficial do Aluno
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900">
              Relatório Final de Evolução — Ciclo de {athlete.mainGoal === "42km" ? 24 : 12} Semanas
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Atleta: <strong className="text-slate-800">{athlete.fullName}</strong> • Objetivo:{" "}
              <strong>{GOAL_LABELS[athlete.mainGoal]}</strong> • Nível:{" "}
              <strong>{EXPERIENCE_LABELS[athlete.experienceLevel]}</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="no-print shrink-0 inline-flex items-center gap-2 rounded-xl bg-[#0B1120] px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition"
          >
            <Printer className="h-4 w-4" />
            Imprimir / Salvar PDF
          </button>
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span className="text-[11px] font-bold uppercase text-slate-400">Volume Total</span>
            <p className="mt-1 font-mono text-2xl font-extrabold text-slate-900">
              {totalKm.toFixed(1)} km
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span className="text-[11px] font-bold uppercase text-slate-400">Corridas Feitas</span>
            <p className="mt-1 font-mono text-2xl font-extrabold text-sky-700">
              {completedRuns.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span className="text-[11px] font-bold uppercase text-slate-400">Musculação Feita</span>
            <p className="mt-1 font-mono text-2xl font-extrabold text-teal-700">
              {completedStrength.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span className="text-[11px] font-bold uppercase text-slate-400">Aderência Global</span>
            <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-700">
              {activeWorkouts.length > 0
                ? `${Math.round((completedWorkouts.length / activeWorkouts.length) * 100)}%`
                : "0%"}
            </p>
          </div>
        </div>

        {/* 3 km Test Evolution Summary */}
        <div className="rounded-xl border border-slate-200 p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-slate-900">
            Desempenho no Teste de 3 km & Ritmos Atuais
          </h3>
          {initialTest ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="rounded-lg bg-slate-50 p-3.5 border border-slate-200">
                <p className="font-bold text-slate-500 uppercase text-[10px]">Teste Inicial (3 km)</p>
                <p className="mt-1 font-mono text-lg font-extrabold text-slate-900">
                  {formatTimeMMSS(initialTest.totalTimeSeconds)} ({formatPace(initialTest.avgPaceSecPerKm)})
                </p>
                <p className="text-slate-600 mt-0.5">
                  Velocidade: {initialTest.avgSpeedKmh} km/h • VDOT est.: {initialTest.estimatedVdot}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3.5 border border-slate-200">
                <p className="font-bold text-slate-500 uppercase text-[10px]">
                  {reevaluationComparison ? "Reavaliação Mais Recente" : "Ritmo de Referência Atual"}
                </p>
                <p className="mt-1 font-mono text-lg font-extrabold text-orange-600">
                  {latestTest
                    ? `${formatTimeMMSS(latestTest.totalTimeSeconds)} (${formatPace(
                        latestTest.avgPaceSecPerKm
                      )})`
                    : "—"}
                </p>
                <p className="text-slate-600 mt-0.5">
                  {reevaluationComparison
                    ? `Ganho de tempo: ${reevaluationComparison.timeDiffSeconds}s • ${reevaluationComparison.cardiovascularNote}`
                    : "Realize a reavaliação de 3 km ao final da Semana 12 para registrar sua evolução comparativa."}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Teste inicial ainda não registrado.</p>
          )}
        </div>

        {/* Paces & Zones Snapshot */}
        {pacesProfile && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl border border-slate-200 p-4 space-y-2">
              <h4 className="font-bold text-slate-900">Ritmos Atualizados (min/km)</h4>
              {pacesProfile.basePaces.map((p) => (
                <div key={p.key} className="flex justify-between py-1 border-b border-slate-100 last:border-0">
                  <span className="text-slate-600">{p.name}</span>
                  <span className="font-mono font-bold text-slate-900">{p.paceRangeLabel}</span>
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-slate-200 p-4 space-y-2">
              <h4 className="font-bold text-slate-900">
                Zonas Cardíacas ({hrProfile.isEstimated ? "Estimativa" : "Personalizado"})
              </h4>
              {hrProfile.zones.map((z) => (
                <div key={z.zone} className="flex justify-between py-1 border-b border-slate-100 last:border-0">
                  <span className="text-slate-600">{z.name}</span>
                  <span className="font-mono font-bold text-slate-900">
                    {z.minBpm}–{z.maxBpm} bpm
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
