"use client";

import React, { useState } from "react";
import {
  Dumbbell,
  ShieldCheck,
  Clock,
  CheckCircle2,
  Repeat,
  Timer,
  Sparkles,
} from "lucide-react";
import type { Workout } from "@/db/schema";
import { type AthleteStateResponse, DAY_NAMES_FULL } from "@/types/app";
import { STRENGTH_EXERCISE_CATALOG } from "@/lib/strength-library";

interface StrengthTabProps {
  data: AthleteStateResponse;
  onSelectWorkout: (workout: Workout) => void;
}

export function StrengthTab({ data, onSelectWorkout }: StrengthTabProps) {
  const [categoryFilter, setCategoryFilter] = useState<
    "todos" | "inferiores" | "core" | "superiores"
  >("todos");

  const currentWeekStrength = data.workouts.filter(
    (w) => w.weekNumber === data.athlete.currentWeek && w.category === "musculacao"
  );

  const filteredExercises =
    categoryFilter === "todos"
      ? STRENGTH_EXERCISE_CATALOG
      : STRENGTH_EXERCISE_CATALOG.filter((ex) => ex.category === categoryFilter);

  const categoryCounts = {
    todos: STRENGTH_EXERCISE_CATALOG.length,
    inferiores: STRENGTH_EXERCISE_CATALOG.filter((e) => e.category === "inferiores").length,
    core: STRENGTH_EXERCISE_CATALOG.filter((e) => e.category === "core").length,
    superiores: STRENGTH_EXERCISE_CATALOG.filter((e) => e.category === "superiores").length,
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl bg-[#0B1120] p-6 text-white shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-teal-500/20 border border-teal-400/30 px-3 py-1 text-xs font-bold uppercase tracking-wider text-teal-300">
            <Dumbbell className="h-3.5 w-3.5" />
            Musculação Específica para Corredores
          </div>
          <h1 className="text-2xl font-extrabold">
            Força, Estabilidade e Prevenção de Lesões
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Seu programa integra <strong className="text-white">{data.athlete.strengthDaysPerWeek} sessões semanais</strong> de musculação ajustadas à fase atual (Semana {data.athlete.currentWeek}), fortalecendo membros inferiores, core e membros superiores sem comprometer a recuperação dos treinos principais de corrida.
          </p>
        </div>

        <div className="rounded-xl bg-slate-900/90 border border-slate-700 p-4 text-xs space-y-1.5 min-w-[240px]">
          <p className="font-bold text-teal-300 flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4" />
            Regra de Integração com a Corrida
          </p>
          <p className="text-slate-300 leading-relaxed">
            Trabalhe com <strong>2 repetições de reserva (RIR 2)</strong>. Em dias com corrida e musculação, priorize a corrida primeiro ou separe as sessões por no mínimo 6 horas.
          </p>
        </div>
      </div>

      {/* Personalized Weekly Strength Sessions */}
      <div className="space-y-3">
        <h2 className="text-base font-extrabold text-slate-900">
          Suas Sessões de Musculação na Semana {data.athlete.currentWeek}
        </h2>
        {currentWeekStrength.length === 0 && data.athlete.strengthDaysPerWeek > 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <h3 className="font-extrabold text-amber-950">Opção alternativa de força</h3>
            <p className="mt-1 text-sm leading-relaxed text-amber-900">Não há uma sessão de musculação cadastrada para esta semana. Como alternativa leve, use esta sequência sem aparelhos, mantendo 2 repetições de reserva e interrompendo se houver dor.</p>
            <ol className="mt-3 grid gap-2 text-sm text-amber-950 sm:grid-cols-2">
              <li><strong>1. Agachamento livre</strong> — 2 × 10–12</li>
              <li><strong>2. Ponte de glúteos</strong> — 2 × 12–15</li>
              <li><strong>3. Elevação de panturrilha</strong> — 2 × 12–15</li>
              <li><strong>4. Dead bug</strong> — 2 × 8 cada lado</li>
            </ol>
          </div>
        )}
        {data.athlete.strengthDaysPerWeek === 0 && (
          <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">A musculação não foi incluída na disponibilidade semanal deste aluno.</p>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {currentWeekStrength.map((w) => {
            const done = w.status === "completed";
            return (
              <button
                type="button"
                key={w.id}
                onClick={() => onSelectWorkout(w)}
                className={`text-left rounded-2xl border p-5 transition hover:shadow-md ${
                  done
                    ? "border-emerald-200 bg-emerald-50/50"
                    : "border-slate-200 bg-white hover:border-teal-400"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-teal-50 border border-teal-200 px-2.5 py-0.5 text-[11px] font-bold text-teal-800">
                    {DAY_NAMES_FULL[w.dayOfWeek]}
                  </span>
                  {done ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      Concluído
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold text-orange-600">
                      Abrir treino →
                    </span>
                  )}
                </div>

                <h3 className="mt-3 text-sm font-extrabold text-slate-900">{w.title}</h3>
                <p className="mt-1 text-xs text-slate-500">{w.subtitle}</p>

                <div className="mt-3 flex items-center gap-3 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1 font-mono font-semibold">
                    <Clock className="h-3.5 w-3.5 text-teal-600" />
                    {w.estimatedDurationMin} min
                  </span>
                  <span>•</span>
                  <span>{w.strengthExercises?.length ?? 0} exercícios</span>
                </div>

                {w.strengthExercises && w.strengthExercises.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {w.strengthExercises.slice(0, 4).map((ex) => (
                      <span
                        key={ex.id}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700"
                      >
                        {ex.name.split(" (")[0]}
                      </span>
                    ))}
                    {w.strengthExercises.length > 4 && (
                      <span className="rounded-md bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-700">
                        +{w.strengthExercises.length - 4} mais
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Complete Running Strength Exercise Library */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Biblioteca Completa de Exercícios ({STRENGTH_EXERCISE_CATALOG.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Todos os exercícios de membros inferiores, core/estabilidade e membros superiores com séries, repetições, descanso e guia técnico.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { key: "todos", label: "Todos" },
                { key: "inferiores", label: "Membros Inferiores" },
                { key: "core", label: "Core e Estabilidade" },
                { key: "superiores", label: "Membros Superiores" },
              ] as const
            ).map((tab) => (
              <button
                type="button"
                key={tab.key}
                onClick={() => setCategoryFilter(tab.key)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  categoryFilter === tab.key
                    ? "bg-[#0B1120] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {tab.label} ({categoryCounts[tab.key]})
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredExercises.map((ex) => {
            const catLabel =
              ex.category === "inferiores"
                ? "Membros Inferiores"
                : ex.category === "core"
                ? "Core e Estabilidade"
                : "Membros Superiores";
            const catBadge =
              ex.category === "inferiores"
                ? "bg-teal-50 text-teal-800 border-teal-200"
                : ex.category === "core"
                ? "bg-sky-50 text-sky-800 border-sky-200"
                : "bg-indigo-50 text-indigo-800 border-indigo-200";

            return (
              <div
                key={ex.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/50 transition hover:bg-white hover:shadow-sm"
              >
                <div className="relative h-36 w-full overflow-hidden bg-slate-900">
                  <img
                    src={ex.imageUrl}
                    alt={ex.name}
                    className="h-full w-full object-cover opacity-85"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
                  <span
                    className={`absolute top-3 left-3 inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold backdrop-blur-sm ${catBadge}`}
                  >
                    {catLabel}
                  </span>
                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2 text-white">
                    <div>
                      <h3 className="text-base font-extrabold leading-tight">{ex.name}</h3>
                      <p className="text-[11px] text-slate-300 mt-0.5">{ex.muscleGroup}</p>
                    </div>
                  </div>
                </div>

                <div className="flex-1 p-4 space-y-3">
                  {/* Sets / Reps / Rest Telemetry */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-white border border-slate-200 py-2 px-1">
                      <span className="block text-[10px] font-semibold uppercase text-slate-400">
                        Séries
                      </span>
                      <span className="font-mono text-sm font-extrabold text-slate-900">
                        {ex.sets} séries
                      </span>
                    </div>
                    <div className="rounded-xl bg-white border border-slate-200 py-2 px-1">
                      <span className="block text-[10px] font-semibold uppercase text-slate-400 flex items-center justify-center gap-0.5">
                        <Repeat className="h-2.5 w-2.5" /> Reps
                      </span>
                      <span className="font-mono text-sm font-extrabold text-teal-700">
                        {ex.reps}
                      </span>
                    </div>
                    <div className="rounded-xl bg-white border border-slate-200 py-2 px-1">
                      <span className="block text-[10px] font-semibold uppercase text-slate-400 flex items-center justify-center gap-0.5">
                        <Timer className="h-2.5 w-2.5" /> Descanso
                      </span>
                      <span className="font-mono text-sm font-extrabold text-slate-900">
                        {ex.restSeconds}s
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <p className="text-slate-700 leading-relaxed">
                      <strong className="text-slate-900">Execução:</strong> {ex.guidance}
                    </p>
                    <p className="text-teal-900 bg-teal-50/70 border border-teal-100 rounded-lg p-2.5 leading-relaxed flex items-start gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-teal-600 mt-0.5" />
                      <span>
                        <strong>Benefício na corrida:</strong> {ex.runningBenefit}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
