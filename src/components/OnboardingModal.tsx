"use client";

import React, { useState } from "react";
import {
  X,
  User,
  Activity,
  HeartPulse,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Calendar,
  AlertCircle,
} from "lucide-react";
import { DAY_NAMES_SHORT } from "@/types/app";
import { getDefaultDaysForAvailability } from "@/lib/coaching-engine";

interface OnboardingModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (athleteId: number, dateOfBirth: string) => void;
}

export function OnboardingModal({ open, onClose, onCreated }: OnboardingModalProps) {
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Step 1: Dados Pessoais & Antropometria
  const [fullName, setFullName] = useState("");
  const [age, setAge] = useState("30");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [sex, setSex] = useState("masculino");
  const [weightKg, setWeightKg] = useState("72");
  const [heightCm, setHeightCm] = useState("175");

  // Step 2: Experiência, Objetivo & Disponibilidade
  const [experienceLevel, setExperienceLevel] = useState("iniciante");
  const [runningExperienceDuration, setRunningExperienceDuration] = useState("3_12_meses");
  const [mainGoal, setMainGoal] = useState("5km");
  const [runDaysPerWeek, setRunDaysPerWeek] = useState(3);
  const [strengthDaysPerWeek, setStrengthDaysPerWeek] = useState(2);
  const [preferredRunDays, setPreferredRunDays] = useState<number[]>([2, 4, 7]);
  const [preferredStrengthDays, setPreferredStrengthDays] = useState<number[]>([1, 5]);

  // Step 3: Histórico de Lesões & Frequência Cardíaca
  const [injuryHistory, setInjuryHistory] = useState("");
  const [maxHrKnown, setMaxHrKnown] = useState("");
  const [restingHrKnown, setRestingHrKnown] = useState("");
  const [thresholdHrKnown, setThresholdHrKnown] = useState("");

  if (!open) return null;

  const handleRunDaysChange = (val: number) => {
    setRunDaysPerWeek(val);
    const def = getDefaultDaysForAvailability(val, strengthDaysPerWeek);
    setPreferredRunDays(def.runDaysList);
  };

  const handleStrengthDaysChange = (val: number) => {
    setStrengthDaysPerWeek(val);
    const def = getDefaultDaysForAvailability(runDaysPerWeek, val);
    setPreferredStrengthDays(def.strengthDaysList.slice(0, val));
  };

  const toggleDay = (
    day: number,
    list: number[],
    setter: React.Dispatch<React.SetStateAction<number[]>>,
    maxCount: number
  ) => {
    if (list.includes(day)) {
      if (list.length > (setter === setPreferredStrengthDays ? 0 : 1)) setter(list.filter((d) => d !== day));
    } else if (list.length < maxCount) {
      setter([...list, day].sort((a, b) => a - b));
    } else {
      // Replace oldest selection
      const next = [...list.slice(1), day].sort((a, b) => a - b);
      setter(next);
    }
  };

  const validateStep1 = () => {
    if (fullName.trim().length < 2) {
      setError("Informe seu nome completo.");
      return false;
    }
    const a = Number(age);
    const w = Number(weightKg);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) { setError("Informe a data de nascimento do aluno."); return false; }
    const h = Number(heightCm);
    if (!Number.isFinite(a) || a < 14 || a > 90) {
      setError("Informe uma idade entre 14 e 90 anos.");
      return false;
    }
    if (!Number.isFinite(w) || w < 30 || w > 250) {
      setError("Informe um peso válido em kg.");
      return false;
    }
    if (!Number.isFinite(h) || h < 120 || h > 230) {
      setError("Informe uma altura válida em cm.");
      return false;
    }
    setError("");
    return true;
  };

  const handleNext = () => {
    if (step === 1 && !validateStep1()) return;
    if (step === 2) {
      if (preferredRunDays.length !== runDaysPerWeek) {
        setError(`Selecione exatamente ${runDaysPerWeek} dias de corrida na semana.`);
        return;
      }
      if (preferredStrengthDays.length !== strengthDaysPerWeek) {
        setError(`Selecione exatamente ${strengthDaysPerWeek} dias de musculação na semana.`);
        return;
      }
      setError("");
    }
    setStep((s) => Math.min(3, s + 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/athletes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          age: Number(age),
          sex,
          weightKg: Number(weightKg),
          heightCm: Number(heightCm),
          experienceLevel,
          runningExperienceDuration,
          runDaysPerWeek,
          strengthDaysPerWeek,
          preferredRunDays,
          preferredStrengthDays,
          mainGoal,
          injuryHistory: injuryHistory.trim(),
          maxHrKnown: maxHrKnown ? Number(maxHrKnown) : null,
          restingHrKnown: restingHrKnown ? Number(restingHrKnown) : null,
          thresholdHrKnown: thresholdHrKnown ? Number(thresholdHrKnown) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erro ao salvar cadastro.");
        setSubmitting(false);
        return;
      }
      onCreated(data.athlete.id, dateOfBirth);
      onClose();
    } catch {
      setError("Erro de conexão ao cadastrar aluno.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between bg-[#0B1120] px-6 py-5 text-white">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-orange-400">
              Avaliação Inicial Personalizada
            </p>
            <h2 className="mt-0.5 text-xl font-bold">
              Cadastro do Aluno — Programa Personalizado
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Progress Steps */}
        <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 px-6 py-3">
          {[
            { num: 1, label: "Dados Físicos", icon: User },
            { num: 2, label: "Rotina & Objetivo", icon: Activity },
            { num: 3, label: "Saúde & Cardíaco", icon: HeartPulse },
          ].map((s) => {
            const Icon = s.icon;
            const active = step === s.num;
            const done = step > s.num;
            return (
              <div
                key={s.num}
                className={`flex items-center gap-2 text-xs font-semibold ${
                  active
                    ? "text-orange-600"
                    : done
                    ? "text-emerald-600"
                    : "text-slate-400"
                }`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full border text-xs ${
                    active
                      ? "border-orange-600 bg-orange-50 text-orange-600"
                      : done
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-slate-300 bg-white text-slate-400"
                  }`}
                >
                  {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
                </span>
                <span className="hidden sm:inline">{s.label}</span>
              </div>
            );
          })}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Nome completo *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ex: Rafael Oliveira"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Data de nascimento * (usada no acesso do aluno)</label>
                <input type="date" required value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Idade (anos) *
                  </label>
                  <input
                    type="number"
                    min={14}
                    max={90}
                    required
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono tabular-nums focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Sexo (para estimativas fisiológicas) *
                  </label>
                  <select
                    value={sex}
                    onChange={(e) => setSex(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
                  >
                    <option value="masculino">Masculino</option>
                    <option value="feminino">Feminino</option>
                    <option value="outro">Outro / Prefiro não informar</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Peso atual (kg) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={30}
                    max={250}
                    required
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono tabular-nums focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Altura (cm) *
                  </label>
                  <input
                    type="number"
                    min={120}
                    max={230}
                    required
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono tabular-nums focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-600 leading-relaxed">
                <strong className="text-slate-800">Nota técnica:</strong> Peso e altura complementam sua avaliação física e o controle de impacto articular, mas{" "}
                <strong>nunca determinam isoladamente seus ritmos de corrida</strong>. O pace será calculado a partir do seu Teste de 3 km.
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Nível de experiência na corrida *
                  </label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
                  >
                    <option value="iniciante">Iniciante</option>
                    <option value="intermediario">Intermediário</option>
                    <option value="avancado">Avançado</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Tempo de experiência correndo *
                  </label>
                  <select
                    value={runningExperienceDuration}
                    onChange={(e) => setRunningExperienceDuration(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
                  >
                    <option value="menos_3_meses">Menos de 3 meses</option>
                    <option value="3_12_meses">3 a 12 meses</option>
                    <option value="1_3_anos">1 a 3 anos</option>
                    <option value="mais_3_anos">Mais de 3 anos</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Objetivo principal do ciclo de treinamento *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {[
                    { id: "comecar", label: "Começar a correr" },
                    { id: "condicionamento", label: "Condicionamento" },
                    { id: "5km", label: "Prova de 5 km" },
                    { id: "10km", label: "Prova de 10 km" },
                    { id: "21km", label: "Meia Maratona (21 km)" },
                    { id: "42km", label: "Maratona (42 km) — 24 semanas" },
                  ].map((g) => (
                    <button
                      type="button"
                      key={g.id}
                      onClick={() => setMainGoal(g.id)}
                      className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                        mainGoal === g.id
                          ? "border-orange-500 bg-orange-50 text-orange-800 shadow-xs"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
                {mainGoal === "42km" && (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-900">
                    <strong>Atenção:</strong> o ciclo de maratona é destinado a corredores com base aeróbica e volume semanal já consolidados. O teste de 3 km estima ritmos, mas não comprova preparo para 42,2 km. O treinador deve avaliar histórico recente, longões, saúde e disponibilidade antes de liberar a planilha.
                  </p>
                )}
              </div>

              {/* Run Availability */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-sky-600" />
                    Dias de corrida por semana
                  </label>
                  <div className="flex gap-1.5">
                    {[2, 3, 4, 5, 6].map((d) => (
                      <button
                        type="button"
                        key={d}
                        onClick={() => handleRunDaysChange(d)}
                        className={`h-8 w-8 rounded-lg text-xs font-bold transition ${
                          runDaysPerWeek === d
                            ? "bg-sky-600 text-white"
                            : "bg-white border border-slate-300 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {d}x
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-2">
                    Escolha os {runDaysPerWeek} dias preferenciais de corrida ({preferredRunDays.length}/{runDaysPerWeek}):
                  </p>
                  <div className="grid grid-cols-7 gap-1.5">
                    {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                      const active = preferredRunDays.includes(day);
                      return (
                        <button
                          type="button"
                          key={day}
                          onClick={() =>
                            toggleDay(day, preferredRunDays, setPreferredRunDays, runDaysPerWeek)
                          }
                          className={`rounded-lg py-2 text-xs font-bold transition ${
                            active
                              ? "bg-sky-600 text-white shadow-xs"
                              : "bg-white border border-slate-200 text-slate-600 hover:border-sky-300"
                          }`}
                        >
                          {DAY_NAMES_SHORT[day]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Strength Availability */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                    <Activity className="h-4 w-4 text-teal-600" />
                    Dias de musculação por semana
                  </label>
                  <div className="flex gap-1.5">
                    {[0, 1, 2, 3, 4, 5, 6, 7].map((d) => (
                      <button
                        type="button"
                        key={d}
                        onClick={() => handleStrengthDaysChange(d)}
                        className={`h-8 w-8 rounded-lg text-xs font-bold transition ${
                          strengthDaysPerWeek === d
                            ? "bg-teal-600 text-white"
                            : "bg-white border border-slate-300 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {d}x
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-2">
                    {strengthDaysPerWeek === 0 ? "Você optou por não incluir musculação neste plano." : `Escolha os ${strengthDaysPerWeek} dias preferenciais de musculação (${preferredStrengthDays.length}/${strengthDaysPerWeek}):`}
                  </p>
                  <div className="grid grid-cols-7 gap-1.5">
                    {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                      const active = preferredStrengthDays.includes(day);
                      return (
                        <button
                          type="button"
                          key={day}
                          onClick={() =>
                            toggleDay(
                              day,
                              preferredStrengthDays,
                              setPreferredStrengthDays,
                              strengthDaysPerWeek
                            )
                          }
                          className={`rounded-lg py-2 text-xs font-bold transition ${
                            active
                              ? "bg-teal-600 text-white shadow-xs"
                              : "bg-white border border-slate-200 text-slate-600 hover:border-teal-300"
                          }`}
                        >
                          {DAY_NAMES_SHORT[day]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Histórico de lesões ou limitações físicas
                </label>
                <textarea
                  rows={3}
                  value={injuryHistory}
                  onChange={(e) => setInjuryHistory(e.target.value)}
                  placeholder="Ex: Condromalácia patelar leve, histórico de canelite, dor lombar ou deixe em branco se não houver."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div>
                  <h4 className="text-sm font-bold text-slate-800">
                    Parâmetros de Frequência Cardíaca (Opcional)
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Se você conhece sua FC máxima e/ou FC de repouso (medida ao acordar), informe abaixo para cálculo individualizado pelo Método de Karvonen. Caso não saiba, usaremos estimativa claramente sinalizada.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      FC Máxima (bpm)
                    </label>
                    <input
                      type="number"
                      min={130}
                      max={230}
                      value={maxHrKnown}
                      onChange={(e) => setMaxHrKnown(e.target.value)}
                      placeholder="Ex: 192"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums focus:border-orange-500 focus:outline-none"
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
                      value={restingHrKnown}
                      onChange={(e) => setRestingHrKnown(e.target.value)}
                      placeholder="Ex: 56"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums focus:border-orange-500 focus:outline-none"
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
                      value={thresholdHrKnown}
                      onChange={(e) => setThresholdHrKnown(e.target.value)}
                      placeholder="Ex: 172"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-4 text-xs text-orange-900">
                <strong>Próximo passo obrigatório:</strong> Após concluir seu cadastro, o aplicativo solicitará o seu{" "}
                <strong>Teste Inicial de 3 km</strong> antes de liberar a planilha personalizada. O ciclo tem duração de 90 dias (ou 180 dias para maratona), sem renovação automática não autorizada.
              </div>
            </div>
          )}
        </form>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-4">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => {
                setError("");
                setStep((s) => s - 1);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
            >
              <ChevronLeft className="h-4 w-4" />
              Voltar
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-500 hover:text-slate-800"
            >
              Cancelar
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-orange-700 transition"
            >
              Próximo passo
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-orange-700 disabled:opacity-60 transition"
            >
              {submitting ? "Salvando avaliação..." : "Concluir Cadastro e Ir para Teste de 3 km"}
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
