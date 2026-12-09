"use client";

import React, { useMemo, useState } from "react";
import {
  Timer,
  Flame,
  HeartPulse,
  Gauge,
  CheckCircle2,
  Lock,
  Sparkles,
  AlertCircle,
  Info,
} from "lucide-react";
import type { Athlete } from "@/db/schema";
import { analyzeThreeKmTest, formatPace } from "@/lib/coaching-engine";
import { EXPERIENCE_LABELS, GOAL_LABELS } from "@/types/app";

interface ThreeKmTestGateProps {
  athlete: Athlete;
  mode: "initial" | "reevaluation";
  onTestCompleted: () => void;
  onCancel?: () => void;
}

export function ThreeKmTestGate({
  athlete,
  mode,
  onTestCompleted,
  onCancel,
}: ThreeKmTestGateProps) {
  const [minutes, setMinutes] = useState(
    athlete.experienceLevel === "iniciante"
      ? "18"
      : athlete.experienceLevel === "intermediario"
      ? "14"
      : "11"
  );
  const [seconds, setSeconds] = useState("00");
  const [avgHr, setAvgHr] = useState("");
  const [maxHr, setMaxHr] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const totalSeconds = useMemo(() => {
    const m = Math.max(0, Number(minutes) || 0);
    const s = Math.max(0, Math.min(59, Number(seconds) || 0));
    return m * 60 + s;
  }, [minutes, seconds]);

  const preview = useMemo(() => {
    if (totalSeconds < 420 || totalSeconds > 2700) return null;
    return analyzeThreeKmTest(totalSeconds, athlete.experienceLevel);
  }, [totalSeconds, athlete.experienceLevel]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (totalSeconds < 420 || totalSeconds > 2700) {
      setError("Informe um tempo válido entre 07:00 e 45:00 para os 3 km.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/athletes/${athlete.id}/tests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          totalTimeSeconds: totalSeconds,
          avgHr: avgHr ? Number(avgHr) : null,
          maxHr: maxHr ? Number(maxHr) : null,
          notes: notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível salvar o teste de 3 km.");
        setSubmitting(false);
        return;
      }
      onTestCompleted();
    } catch {
      setError("Erro de conexão ao registrar teste.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-[#0B1120] text-white shadow-lg">
        <img
          src="/images/hero-runner.jpg"
          alt="Pista de atletismo para teste de 3 km"
          className="absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-orange-500/20 border border-orange-400/40 px-3 py-1 text-xs font-bold uppercase tracking-wider text-orange-300">
              {mode === "initial" ? (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  Etapa Obrigatória Antes de Liberar a Planilha
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Reavaliação Periódica de Desempenho
                </>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {mode === "initial"
                ? `Teste Inicial de Corrida de 3 km — ${athlete.fullName}`
                : "Novo Teste de 3 km — Recalibrar Ritmos e Medir Evolução"}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {mode === "initial"
                ? "Não geramos planilhas genéricas. O seu resultado nos 3 km será a referência fisiológica individual para calcular seus ritmos de regenerativo, rodagem leve, longão, tempo run e séries intervaladas de 400 m a 2.000 m."
                : "Compare seu desempenho atual com o teste inicial, analise sua evolução de pace e eficiência cardiovascular e atualize automaticamente os ritmos dos próximos treinos."}
            </p>
          </div>
          <div className="shrink-0 rounded-xl bg-slate-900/80 border border-slate-700/80 p-4 backdrop-blur-md space-y-1.5 text-xs">
            <p className="text-slate-400 font-semibold uppercase tracking-wider">Perfil Avaliado</p>
            <p className="text-sm font-bold text-white">{GOAL_LABELS[athlete.mainGoal] ?? athlete.mainGoal}</p>
            <p className="text-slate-300">
              Nível: <span className="font-semibold text-white">{EXPERIENCE_LABELS[athlete.experienceLevel]}</span>
            </p>
            <p className="text-slate-300">
              Rotina: <span className="font-semibold text-sky-300">{athlete.runDaysPerWeek}x corrida</span> •{" "}
              <span className="font-semibold text-teal-300">{athlete.strengthDaysPerWeek}x musculação</span>
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Protocol Instructions */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Protocolo Oficial do Teste de 3 km
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Siga as orientações abaixo em terreno plano (pista, parque ou esteira calibrada):
            </p>
          </div>

          <ol className="space-y-4">
            {[
              {
                step: "01",
                title: "Aquecimento de 10 a 15 minutos",
                desc: "Faça 10 min de trote bem leve em Z1–Z2 seguidos de mobilidade articular e 2 a 3 acelerações leves de 15 segundos. Descanse 2 minutos antes de largar.",
              },
              {
                step: "02",
                title: "3 km na maior intensidade sustentável",
                desc: "Mantenha esforço forte e constante do primeiro ao último quilômetro. Evite sair em sprint máximo no km 1 para não quebrar no km 3.",
              },
              {
                step: "03",
                title: "Registre o tempo total e pace médio",
                desc: "Anote exatamente o tempo total levado para completar os 3.000 metros (o sistema calcula automaticamente o pace médio e velocidade em km/h).",
              },
              {
                step: "04",
                title: "Frequência cardíaca (opcional)",
                desc: "Caso possua relógio GPS ou cinta cardíaca, informe sua FC média e máxima do teste para enriquecer o acompanhamento cardiovascular.",
              },
            ].map((item) => (
              <li key={item.step} className="flex gap-3.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-orange-100 font-mono text-xs font-bold text-orange-700">
                  {item.step}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{item.desc}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="rounded-xl bg-sky-50 border border-sky-200 p-3.5 flex gap-2.5 text-xs text-sky-900">
            <Info className="h-4 w-4 shrink-0 text-sky-600 mt-0.5" />
            <span>
              <strong>Importante:</strong> O teste de 3 km é uma excelente referência de desempenho para prescrever ritmos, mas não é utilizado isoladamente para afirmar que suas zonas cardíacas foram medidas com precisão clínica.
            </span>
          </div>
        </div>

        {/* Right: Data Entry + Real-Time Auto Calculation */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-5"
        >
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Registrar Resultado do Teste de 3 km
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Os cálculos de pace médio, velocidade em km/h e ritmo de referência são atualizados automaticamente.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Time Input */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Minutos (3 km) *
              </label>
              <input
                type="number"
                min={7}
                max={44}
                required
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-lg font-mono font-bold tabular-nums focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Segundos *
              </label>
              <input
                type="number"
                min={0}
                max={59}
                required
                value={seconds}
                onChange={(e) => setSeconds(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-lg font-mono font-bold tabular-nums focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>
          </div>

          {/* Live Telemetry Preview */}
          {preview && (
            <div className="rounded-xl bg-[#0F172A] p-4 text-white">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-3">
                Cálculo Automático em Tempo Real
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-lg bg-slate-800/80 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Timer className="h-3.5 w-3.5 text-orange-400" />
                    Tempo Total
                  </div>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-white">
                    {minutes.padStart(2, "0")}:{seconds.padStart(2, "0")}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-800/80 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Flame className="h-3.5 w-3.5 text-sky-400" />
                    Pace Médio
                  </div>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-sky-300">
                    {formatPace(preview.avgPaceSecPerKm)}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-800/80 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Gauge className="h-3.5 w-3.5 text-emerald-400" />
                    Velocidade Média
                  </div>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-emerald-300">
                    {preview.avgSpeedKmh.toFixed(2)} km/h
                  </p>
                </div>
                <div className="rounded-lg bg-slate-800/80 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <CheckCircle2 className="h-3.5 w-3.5 text-amber-400" />
                    Pace Referência
                  </div>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-amber-300">
                    {formatPace(preview.referencePaceSecPerKm)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Optional HR */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <HeartPulse className="h-3.5 w-3.5 text-rose-500" />
                FC Média no Teste (bpm — opcional)
              </label>
              <input
                type="number"
                min={90}
                max={220}
                value={avgHr}
                onChange={(e) => setAvgHr(e.target.value)}
                placeholder="Ex: 174"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono tabular-nums focus:border-orange-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <HeartPulse className="h-3.5 w-3.5 text-rose-600" />
                FC Máxima no Teste (bpm — opcional)
              </label>
              <input
                type="number"
                min={110}
                max={230}
                value={maxHr}
                onChange={(e) => setMaxHr(e.target.value)}
                placeholder="Ex: 188"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono tabular-nums focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Observações do teste (terreno, clima, sensações)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Pista plana, 22°C, consegui sustentar o ritmo até o final."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
            )}
            <button
              type="submit"
              disabled={submitting || !preview}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-orange-700 disabled:opacity-50 transition"
            >
              {submitting
                ? "Calculando ritmos e montando planilha..."
                : mode === "initial"
                ? "Calcular Ritmos e Liberar Planilha de 12 Semanas"
                : "Registrar Reavaliação e Atualizar Ritmos"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
