"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Sparkles,
  Dumbbell,
  Flame,
  Calendar as CalendarIcon,
} from "lucide-react";
import type { Workout } from "@/db/schema";
import {
  type AthleteStateResponse,
  CATEGORY_META,
  DAY_NAMES_FULL,
  DAY_NAMES_SHORT,
  getCategoryMeta,
  PHASE_META,
} from "@/types/app";
import { formatDurationMinutes, formatPaceShort } from "@/lib/coaching-engine";

interface CalendarTabProps {
  data: AthleteStateResponse;
  onSelectWorkout: (workout: Workout) => void;
}

export function CalendarTab({ data, onSelectWorkout }: CalendarTabProps) {
  const [selectedWeek, setSelectedWeek] = useState<number>(data.athlete.currentWeek || 1);

  const weeklySummary = useMemo(() => {
    const cycleLength = data.athlete.mainGoal === "42km" ? 24 : 12;
    return Array.from({ length: cycleLength }, (_, idx) => {
      const week = idx + 1;
      const items = data.workouts.filter((w) => w.weekNumber === week);
      const activeItems = items.filter((w) => w.category !== "descanso");
      const completed = activeItems.filter((w) => w.status === "completed").length;
      const km = items.reduce((acc, w) => acc + (w.distanceKm ?? 0), 0);
      const strengthCount = items.filter((w) => w.category === "musculacao").length;
      const phase = items[0]?.phase ?? (week <= 4 ? "base" : week <= 8 ? "desenvolvimento" : "consolidacao");
      const isDeload = data.athlete.mainGoal === "42km" ? [4, 7, 10, 13, 16, 20, 21, 22, 23, 24].includes(week) : [4, 8, 12].includes(week);
      return {
        week,
        phase,
        km: Number(km.toFixed(1)),
        totalActive: activeItems.length,
        completed,
        strengthCount,
        isDeload,
      };
    });
  }, [data.workouts, data.athlete.mainGoal]);

  const currentPhaseKey = weeklySummary[selectedWeek - 1]?.phase ?? "base";
  const phaseInfo = PHASE_META[currentPhaseKey];
  const weekStats = weeklySummary[selectedWeek - 1];

  const daysGrouped = useMemo(() => {
    const map = new Map<number, Workout[]>();
    for (let d = 1; d <= 7; d++) map.set(d, []);
    data.workouts
      .filter((w) => w.weekNumber === selectedWeek)
      .forEach((w) => {
        const arr = map.get(w.dayOfWeek) ?? [];
        arr.push(w);
        map.set(w.dayOfWeek, arr);
      });
    return map;
  }, [data.workouts, selectedWeek]);

  return (
    <div className="space-y-6">
      {/* 3-Phase Program Overview Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(data.athlete.mainGoal === "42km" ? ["base", "desenvolvimento", "especifico", "polimento"] : ["base", "desenvolvimento", "consolidacao"]).map((phaseKey) => {
          const info = PHASE_META[phaseKey];
          const isActive = currentPhaseKey === phaseKey;
          const startWeek = weeklySummary.find((w) => w.phase === phaseKey)?.week ?? 1;
          return (
            <button
              type="button"
              key={phaseKey}
              onClick={() => setSelectedWeek(startWeek)}
              className={`text-left rounded-2xl border p-4 transition ${
                isActive
                  ? "border-orange-500 bg-white ring-2 ring-orange-500/15 shadow-sm"
                  : "border-slate-200 bg-white/80 hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-[11px] font-bold uppercase tracking-wider ${
                    isActive ? "text-orange-600" : "text-slate-400"
                  }`}
                >
                  {info.weeks}
                </span>
                {isActive && (
                  <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-700">
                    Fase Selecionada
                  </span>
                )}
              </div>
              <h3 className="mt-1 text-sm font-extrabold text-slate-900">{info.name}</h3>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">{info.summary}</p>
            </button>
          );
        })}
      </div>

      {/* 12-Week Selector Ribbon */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <CalendarIcon className="h-4 w-4 text-orange-600" />
            Planilha Completa de {weeklySummary.length} Semanas
          </h2>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
            <span>Rotina personalizada:</span>
            <strong className="text-sky-700">{data.athlete.runDaysPerWeek}x corrida</strong>
            <span>•</span>
            <strong className="text-teal-700">{data.athlete.strengthDaysPerWeek}x musculação</strong>
          </div>
        </div>

        <div className={`grid grid-cols-3 sm:grid-cols-6 ${weeklySummary.length === 24 ? "lg:grid-cols-12" : "lg:grid-cols-12"} gap-2`}>
          {weeklySummary.map((w) => {
            const active = selectedWeek === w.week;
            const allDone = w.totalActive > 0 && w.completed === w.totalActive;
            const isCurrent = data.athlete.currentWeek === w.week;
            return (
              <button
                type="button"
                key={w.week}
                onClick={() => setSelectedWeek(w.week)}
                className={`relative rounded-xl border p-2.5 text-left transition ${
                  active
                    ? "border-orange-600 bg-[#0B1120] text-white shadow-sm"
                    : allDone
                    ? "border-emerald-200 bg-emerald-50/70 text-emerald-950 hover:border-emerald-300"
                    : "border-slate-200 bg-slate-50/70 text-slate-800 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold">Sem {w.week}</span>
                  {allDone && (
                    <CheckCircle2
                      className={`h-3.5 w-3.5 ${active ? "text-emerald-400" : "text-emerald-600"}`}
                    />
                  )}
                </div>
                <p
                  className={`mt-1 font-mono text-xs font-bold tabular-nums ${
                    active ? "text-orange-300" : "text-slate-700"
                  }`}
                >
                  {w.km} km
                </p>
                <div className="mt-1 flex items-center justify-between text-[10px]">
                  <span className={active ? "text-slate-400" : "text-slate-500"}>
                    {w.completed}/{w.totalActive}
                  </span>
                  {w.isDeload && (
                    <span
                      className={`rounded px-1 font-semibold ${
                        active ? "bg-sky-500/30 text-sky-200" : "bg-sky-100 text-sky-700"
                      }`}
                    >
                      {w.week === 12 ? "Teste" : "Desc."}
                    </span>
                  )}
                </div>
                {isCurrent && !active && (
                  <span className="absolute -top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-orange-500 ring-2 ring-white" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Week Detail Header + Category Legend */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-white border border-slate-200 px-5 py-4 shadow-xs">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-extrabold text-slate-900">
              Semana {selectedWeek}
            </h3>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
              {phaseInfo.name}
            </span>
            {weekStats?.isDeload && (
              <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-bold text-sky-800">
                {selectedWeek === 12
                  ? "Polimento + Teste Final de 3 km"
                  : "Semana de Assimilação / Descarga"}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Volume previsto: <strong className="font-mono text-slate-800">{weekStats?.km} km</strong> •{" "}
            {weekStats?.strengthCount} sessões de musculação • Progresso:{" "}
            <strong className="font-mono text-emerald-700">
              {weekStats?.completed}/{weekStats?.totalActive} concluídos
            </strong>
          </p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-1.5">
          {["regenerativo", "rodagem_leve", "longao", "ritmado", "intervalado", "musculacao"].map(
            (cat) => {
              const m = CATEGORY_META[cat];
              return (
                <span
                  key={cat}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold ${m.badgeClass}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${m.dotColor}`} />
                  {m.shortLabel}
                </span>
              );
            }
          )}
        </div>
      </div>

      {/* 7-Day Visual Calendar Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
        {[1, 2, 3, 4, 5, 6, 7].map((dayNum) => {
          const dayWorkouts = daysGrouped.get(dayNum) ?? [];
          const dateStr = dayWorkouts[0]?.scheduledDate ?? "";
          return (
            <div
              key={dayNum}
              className="flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs"
            >
              {/* Day Header */}
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-3.5 py-2.5">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                  <span className="lg:hidden">{DAY_NAMES_FULL[dayNum]}</span>
                  <span className="hidden lg:inline">{DAY_NAMES_SHORT[dayNum]}</span>
                </span>
                {dateStr && (
                  <span className="font-mono text-[11px] font-semibold text-slate-500">
                    {dateStr.slice(8, 10)}/{dateStr.slice(5, 7)}
                  </span>
                )}
              </div>

              {/* Day Sessions */}
              <div className="flex-1 p-2.5 space-y-2.5">
                {dayWorkouts.map((w) => {
                  const meta = getCategoryMeta(w.category);
                  const done = w.status === "completed";
                  const isFuture = selectedWeek > data.athlete.currentWeek;
                  return (
                    <button
                      type="button"
                      key={w.id}
                      onClick={() => onSelectWorkout(w)}
                      className={`w-full text-left rounded-xl border border-slate-200 border-l-4 ${meta.borderAccent} p-3 transition hover:shadow-sm ${
                        done ? "bg-emerald-50/40" : meta.cardBg
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.badgeClass}`}
                        >
                          {w.category === "musculacao" ? (
                            <Dumbbell className="h-2.5 w-2.5" />
                          ) : w.category === "intervalado" || w.category === "teste_3km" ? (
                            <Flame className="h-2.5 w-2.5" />
                          ) : null}
                          {meta.shortLabel}
                        </span>
                        {done ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        ) : (
                          <span
                            className={`text-[9px] font-bold uppercase ${
                              isFuture ? "text-slate-400" : "text-orange-600"
                            }`}
                          >
                            {isFuture ? "Futuro" : "Pendente"}
                          </span>
                        )}
                      </div>

                      <p className="mt-2 text-xs font-bold text-slate-900 leading-snug">
                        {w.title}
                      </p>

                      {w.adjustedByCoach && (
                        <div className="mt-1.5 inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                          <Sparkles className="h-2.5 w-2.5" />
                          Ajustado pelo Coach
                        </div>
                      )}

                      <div className="mt-2 space-y-0.5 text-[11px] text-slate-600">
                        {w.distanceKm !== null && (
                          <p className="font-mono font-bold text-slate-800">{w.distanceKm} km</p>
                        )}
                        {w.targetPaceMinSec && w.targetPaceMaxSec && (
                          <p className="font-mono text-[10px] text-sky-700 font-semibold">
                            {formatPaceShort(w.targetPaceMinSec)}–{formatPaceShort(w.targetPaceMaxSec)}/km
                          </p>
                        )}
                        {w.targetHrMin && w.targetHrMax && (
                          <p className="font-mono text-[10px] text-rose-700">
                            {w.targetHrMin}–{w.targetHrMax} bpm
                          </p>
                        )}
                        <p className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                          <Clock className="h-2.5 w-2.5" />
                          {formatDurationMinutes(w.estimatedDurationMin)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
