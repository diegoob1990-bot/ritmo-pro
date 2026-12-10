"use client";

import React, { useState } from "react";
import {
  X,
  Timer,
  HeartPulse,
  Gauge,
  CheckCircle2,
  AlertTriangle,
  Dumbbell,
  Brain,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import type { Workout } from "@/db/schema";
import { DAY_NAMES_FULL, getCategoryMeta, PHASE_META } from "@/types/app";
import { formatDurationMinutes, formatPace, formatPaceShort } from "@/lib/coaching-engine";

interface WorkoutDetailModalProps {
  workout: Workout | null;
  onClose: () => void;
  onUpdated: (adjustmentNotice?: string | null) => void;
}

export function WorkoutDetailModal({
  workout,
  onClose,
  onUpdated,
}: WorkoutDetailModalProps) {
  const [actualDistanceKm, setActualDistanceKm] = useState(
    workout?.actualDistanceKm?.toString() ?? workout?.distanceKm?.toString() ?? ""
  );
  const [actualDurationMin, setActualDurationMin] = useState(
    workout?.actualDurationMin?.toString() ?? workout?.estimatedDurationMin?.toString() ?? ""
  );
  const [actualAvgHr, setActualAvgHr] = useState(workout?.actualAvgHr?.toString() ?? "");
  const [actualMaxHr, setActualMaxHr] = useState(workout?.actualMaxHr?.toString() ?? "");
  const [perceivedEffort, setPerceivedEffort] = useState<number>(workout?.perceivedEffort ?? 6);
  const [fatigueLevel, setFatigueLevel] = useState<number>(workout?.fatigueLevel ?? 2);
  const [painLevel, setPainLevel] = useState<number>(workout?.painLevel ?? 0);
  const [painLocation, setPainLocation] = useState(workout?.painLocation ?? "");
  const [athleteNotes, setAthleteNotes] = useState(workout?.athleteNotes ?? "");
  const [saving, setSaving] = useState(false);
  const [exerciseAlternatives, setExerciseAlternatives] = useState<Record<string, string>>({});

  if (!workout) return null;

  const meta = getCategoryMeta(workout.category);
  const isRun = workout.category !== "musculacao" && workout.category !== "descanso";
  const isStrength = workout.category === "musculacao";
  const isRest = workout.category === "descanso";

  const calculatedPacePreview =
    isRun && Number(actualDistanceKm) > 0 && Number(actualDurationMin) > 0
      ? formatPace((Number(actualDurationMin) * 60) / Number(actualDistanceKm))
      : null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/workouts/${workout.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "completed",
          actualDistanceKm: isRun && actualDistanceKm ? Number(actualDistanceKm) : null,
          actualDurationMin: actualDurationMin ? Number(actualDurationMin) : workout.estimatedDurationMin,
          actualAvgHr: actualAvgHr ? Number(actualAvgHr) : null,
          actualMaxHr: actualMaxHr ? Number(actualMaxHr) : null,
          perceivedEffort,
          fatigueLevel,
          painLevel,
          painLocation: painLevel > 0 ? painLocation : "",
          athleteNotes,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        const notice = data.coachAdjustment
          ? `Treinador Virtual em ação: ${data.coachAdjustment.reason} Próximo treino adaptado para "${data.coachAdjustment.title}".`
          : null;
        onUpdated(notice);
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleResetPending = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/workouts/${workout.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "pending" }),
      });
      if (res.ok) {
        onUpdated(null);
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 sm:p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200">
        {/* Top Bar */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-[#0B1120] px-6 py-5 text-white">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}>
                {meta.label}
              </span>
              <span className="text-xs font-medium text-slate-400">
                Semana {workout.weekNumber} • {DAY_NAMES_FULL[workout.dayOfWeek]} • {workout.scheduledDate}
              </span>
              <span className="text-xs text-slate-500">
                ({PHASE_META[workout.phase]?.months})
              </span>
            </div>
            <h2 className="text-xl font-extrabold">{workout.title}</h2>
            {workout.subtitle && (
              <p className="text-xs text-slate-300">{workout.subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Coach Adjustment Alert */}
          {workout.adjustedByCoach && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
              <Sparkles className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <p className="font-bold">Treino Adaptado pelo Treinador Virtual</p>
                <p className="mt-0.5 leading-relaxed">{workout.coachAdjustmentReason}</p>
              </div>
            </div>
          )}

          {/* Prescription Telemetry Strip */}
          {!isRest && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {workout.distanceKm !== null && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase">Distância</p>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900">
                    {workout.distanceKm} km
                  </p>
                </div>
              )}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] font-semibold text-slate-500 uppercase flex items-center gap-1">
                  <Timer className="h-3.5 w-3.5 text-slate-400" />
                  Tempo Estimado
                </p>
                <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900">
                  {formatDurationMinutes(workout.estimatedDurationMin)}
                </p>
              </div>
              {workout.targetPaceMinSec && workout.targetPaceMaxSec && (
                <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3">
                  <p className="text-[11px] font-semibold text-sky-700 uppercase flex items-center gap-1">
                    <Gauge className="h-3.5 w-3.5" />
                    Pace-Alvo
                  </p>
                  <p className="mt-1 font-mono text-base font-bold tabular-nums text-sky-950">
                    {formatPaceShort(workout.targetPaceMinSec)}–{formatPaceShort(workout.targetPaceMaxSec)}/km
                  </p>
                </div>
              )}
              {workout.targetHrMin && workout.targetHrMax && (
                <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3">
                  <p className="text-[11px] font-semibold text-rose-700 uppercase flex items-center gap-1">
                    <HeartPulse className="h-3.5 w-3.5" />
                    FC Esperada ({workout.targetHrZone})
                  </p>
                  <p className="mt-1 font-mono text-base font-bold tabular-nums text-rose-950">
                    {workout.targetHrMin}–{workout.targetHrMax} bpm
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Intervals Detail */}
          {workout.intervalsDetail && workout.intervalsDetail.length > 0 && (
            <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-4 space-y-2.5">
              <h3 className="text-sm font-bold text-rose-950">
                Estrutura das Séries Intervaladas
              </h3>
              {workout.intervalsDetail.map((block, i) => (
                <div
                  key={i}
                  className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg bg-white border border-rose-100 p-3 text-xs"
                >
                  <div>
                    <span className="text-slate-500 block">Séries</span>
                    <strong className="font-mono text-sm text-slate-900">
                      {block.reps} × {block.distanceMeters} m
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Pace-Alvo</span>
                    <strong className="font-mono text-sm text-rose-700">
                      {block.targetPaceLabel}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Descanso</span>
                    <strong className="text-slate-800">{block.recovery}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Zona Cardíaca</span>
                    <strong className="text-slate-800">{block.hrZone}</strong>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Strength Exercises Detail */}
          {isStrength && workout.strengthExercises && workout.strengthExercises.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Dumbbell className="h-4 w-4 text-teal-600" />
                Exercícios Prescritos para esta Sessão ({workout.strengthExercises.length})
              </h3>
              <div className="grid grid-cols-1 gap-3">
                {workout.strengthExercises.map((ex, idx) => (
                  <div
                    key={`${ex.id}-${idx}`}
                    className="flex flex-col sm:flex-row gap-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                  >
                    <img
                      src={ex.imageUrl}
                      alt={ex.name}
                      className="h-24 w-full sm:w-28 shrink-0 rounded-lg object-cover border border-slate-200"
                    />
                    <div className="flex-1 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-sm font-bold text-slate-900">{exerciseAlternatives[ex.id] || ex.name}</h4>
                        <div className="flex items-center gap-1.5 font-mono text-xs font-bold">
                          <span className="rounded bg-teal-100 px-2 py-0.5 text-teal-800">
                            {ex.sets} × {ex.reps}
                          </span>
                          <span className="rounded bg-slate-200 px-2 py-0.5 text-slate-700">
                            Desc. {ex.restSeconds}s
                          </span>
                        </div>
                      </div>
                      <p className="text-[11px] font-semibold text-teal-700">{ex.muscleGroup}</p>
                      <p className="text-xs text-slate-600 leading-relaxed">{ex.guidance}</p>
                      {ex.alternatives && ex.alternatives.length > 0 && (
                        <label className="mt-2 block text-xs text-slate-700">
                          <span className="mb-1 block font-bold">Não tem esse aparelho? Escolha uma alternativa:</span>
                          <select
                            value={exerciseAlternatives[ex.id] || ex.name}
                            onChange={(event) => setExerciseAlternatives((current) => ({ ...current, [ex.id]: event.target.value }))}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                          >
                            <option value={ex.name}>Manter exercício original</option>
                            {ex.alternatives.map((alternative) => <option key={alternative} value={alternative}>{alternative}</option>)}
                          </select>
                        </label>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Coach Rationale & Execution */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Brain className="h-3.5 w-3.5 text-orange-600" />
                Objetivo da Sessão (Treinador Virtual)
              </p>
              <p className="text-xs text-slate-700 leading-relaxed">{workout.coachObjective}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Orientações de Execução & Intervalos
              </p>
              <p className="text-xs text-slate-700 leading-relaxed">{workout.executionGuidance}</p>
              {workout.restIntervals && (
                <p className="text-[11px] font-semibold text-slate-500 pt-1">
                  Intervalo/Descanso: {workout.restIntervals}
                </p>
              )}
            </div>
          </div>

          {/* Log Completion & Post-Workout Feedback Form */}
          <form
            onSubmit={handleSave}
            className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
                  {workout.status === "completed"
                    ? "Treino Concluído — Atualizar Registro"
                    : "Registrar Conclusão e Feedback Pós-Treino"}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Seu relato de fadiga, dificuldade e dor orienta o Treinador Virtual a adaptar cargas com segurança.
                </p>
              </div>
              {workout.status === "completed" && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleResetPending}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Desmarcar
                </button>
              )}
            </div>

            {!isRest && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {isRun && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Distância Real (km)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      value={actualDistanceKm}
                      onChange={(e) => setActualDistanceKm(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Duração Real (min)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min={1}
                    value={actualDurationMin}
                    onChange={(e) => setActualDurationMin(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums"
                  />
                </div>
                {isRun && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        FC Média (bpm)
                      </label>
                      <input
                        type="number"
                        min={70}
                        max={220}
                        value={actualAvgHr}
                        onChange={(e) => setActualAvgHr(e.target.value)}
                        placeholder="Opcional"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        FC Máxima (bpm)
                      </label>
                      <input
                        type="number"
                        min={90}
                        max={230}
                        value={actualMaxHr}
                        onChange={(e) => setActualMaxHr(e.target.value)}
                        placeholder="Opcional"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>
                  </>
                )}
              </div>
            )}

            {calculatedPacePreview && (
              <p className="text-xs font-semibold text-sky-700">
                Pace médio realizado calculado:{" "}
                <span className="font-mono font-bold">{calculatedPacePreview}</span>
              </p>
            )}

            {!isRest && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* RPE */}
                <div className="rounded-xl bg-white border border-slate-200 p-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>Dificuldade (PSE)</span>
                    <span className="font-mono font-bold text-orange-600">{perceivedEffort}/10</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={perceivedEffort}
                    onChange={(e) => setPerceivedEffort(Number(e.target.value))}
                    className="mt-2 w-full accent-orange-600"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>Muito fácil</span>
                    <span>Máximo</span>
                  </div>
                </div>

                {/* Fatigue */}
                <div className="rounded-xl bg-white border border-slate-200 p-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>Fadiga pós-treino</span>
                    <span className="font-mono font-bold text-amber-600">{fatigueLevel}/5</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={fatigueLevel}
                    onChange={(e) => setFatigueLevel(Number(e.target.value))}
                    className="mt-2 w-full accent-amber-600"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>Disposto</span>
                    <span>Exausto</span>
                  </div>
                </div>

                {/* Pain */}
                <div className="rounded-xl bg-white border border-slate-200 p-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>Dor / Desconforto</span>
                    <span
                      className={`font-mono font-bold ${
                        painLevel >= 3 ? "text-rose-600" : "text-emerald-600"
                      }`}
                    >
                      {painLevel}/5
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={5}
                    value={painLevel}
                    onChange={(e) => setPainLevel(Number(e.target.value))}
                    className="mt-2 w-full accent-rose-600"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>Sem dor (0)</span>
                    <span>Forte (5)</span>
                  </div>
                </div>
              </div>
            )}

            {painLevel > 0 && (
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 space-y-2">
                <label className="block text-xs font-bold text-rose-900 flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                  Onde você sentiu desconforto ou dor?
                </label>
                <input
                  type="text"
                  value={painLocation}
                  onChange={(e) => setPainLocation(e.target.value)}
                  placeholder="Ex: Joelho direito, canela esquerda, panturrilha, lombar..."
                  className="w-full rounded-lg border border-rose-300 bg-white px-3 py-2 text-xs focus:border-rose-500 focus:outline-none"
                />
                {painLevel >= 3 && (
                  <p className="text-[11px] text-rose-800">
                    Ao salvar dor ≥ 3/5, o Treinador Virtual reduzirá automaticamente a intensidade do próximo treino forte para sua segurança.
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sensações e anotações do treino
              </label>
              <textarea
                rows={2}
                value={athleteNotes}
                onChange={(e) => setAthleteNotes(e.target.value)}
                placeholder="Como foi a respiração, pernas, hidratação ou terreno?"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                Fechar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50 transition"
              >
                <CheckCircle2 className="h-4 w-4" />
                {saving
                  ? "Salvando..."
                  : workout.status === "completed"
                  ? "Atualizar Registro"
                  : "Marcar como Concluído"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
