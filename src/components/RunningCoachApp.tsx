"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Calendar,
  Dumbbell,
  Gauge,
  LayoutDashboard,
  TrendingUp,
  UserPlus,
  CalendarClock,
  Lock,
  Sparkles,
  ChevronDown,
  FileText,
} from "lucide-react";
import type { Athlete, Workout } from "@/db/schema";
import type { AthleteStateResponse } from "@/types/app";
import { OnboardingModal } from "./OnboardingModal";
import { ThreeKmTestGate } from "./ThreeKmTestGate";
import { WorkoutDetailModal } from "./WorkoutDetailModal";
import { OverviewTab } from "./OverviewTab";
import { CalendarTab } from "./CalendarTab";
import { ZonesAndPacesTab } from "./ZonesAndPacesTab";
import { StrengthTab } from "./StrengthTab";
import { EvolutionTab } from "./EvolutionTab";
import { SubscriptionAndReportTab } from "./SubscriptionAndReportTab";
import { AuthScreen } from "./AuthScreen";

type TabKey =
  | "painel"
  | "calendario"
  | "zonas"
  | "musculacao"
  | "evolucao"
  | "assinatura";

const NAV_ITEMS: Array<{
  key: TabKey;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: "painel", label: "Painel Principal", shortLabel: "Painel", icon: LayoutDashboard },
  { key: "calendario", label: "Planilha de Treino", shortLabel: "Planilha", icon: Calendar },
  { key: "zonas", label: "Zonas FC & Ritmos", shortLabel: "Ritmos", icon: Gauge },
  { key: "musculacao", label: "Musculação Corrida", shortLabel: "Força", icon: Dumbbell },
  { key: "evolucao", label: "Evolução & Reavaliação", shortLabel: "Evolução", icon: TrendingUp },
  { key: "assinatura", label: "Plano 90d & Relatório", shortLabel: "Plano", icon: CalendarClock },
];

export function RunningCoachApp() {
  const [athletesList, setAthletesList] = useState<Athlete[]>([]);
  const [authSession, setAuthSession] = useState<{ role: "coach" | "athlete"; athleteId: number | null; planExpired?: boolean; planEndDate?: string | null } | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [selectedAthleteId, setSelectedAthleteId] = useState<number | null>(null);
  const [athleteData, setAthleteData] = useState<AthleteStateResponse | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>("painel");
  const [loading, setLoading] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 6000);
  }, []);

  const fetchAthletesList = useCallback(async (preferredId?: number) => {
    if (authSession?.role !== "coach") return;
    const res = await fetch("/api/athletes");
    const json = await res.json();
    const list: Athlete[] = json.athletes ?? [];
    setAthletesList(list);
    if (preferredId) {
      setSelectedAthleteId(preferredId);
    } else if (list.length > 0) {
      setSelectedAthleteId((prev) => prev ?? list[0].id);
    }
  }, [authSession]);

  const fetchAthleteState = useCallback(async (athleteId: number) => {
    const res = await fetch(`/api/athletes/${athleteId}`);
    if (res.ok) {
      const json: AthleteStateResponse = await res.json();
      setAthleteData(json);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const session = await res.json();
          setAuthSession({ role: session.role, athleteId: session.athleteId ?? null, planExpired: Boolean(session.planExpired), planEndDate: session.planEndDate ?? null });
        }
      } finally { setAuthChecked(true); }
    })();
  }, []);

  useEffect(() => {
    if (!authSession) return;
    (async () => {
      setLoading(true);
      try {
        if (authSession.role === "coach") await fetchAthletesList();
        else if (authSession.athleteId) setSelectedAthleteId(authSession.athleteId);
      } finally { setLoading(false); }
    })();
  }, [authSession, fetchAthletesList]);

  useEffect(() => {
    if (!selectedAthleteId) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/athletes/${selectedAthleteId}`);
        if (res.ok && !cancelled) {
          const json: AthleteStateResponse = await res.json();
          setAthleteData(json);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedAthleteId]);

  const handleRefresh = useCallback(async () => {
    if (!selectedAthleteId) return;
    await Promise.all([fetchAthletesList(selectedAthleteId), fetchAthleteState(selectedAthleteId)]);
  }, [selectedAthleteId, fetchAthletesList, fetchAthleteState]);

  const handleAckAlert = async (alertId: number) => {
    await fetch(`/api/alerts/${alertId}`, { method: "PATCH" });
    await handleRefresh();
  };

  const planLockedBy3k = athleteData ? !athleteData.athlete.planUnlocked : false;
  const planExpired = athleteData ? athleteData.subscription.isExpired : false;

  if (!authChecked) return <div className="min-h-screen bg-[#0B1120] flex items-center justify-center text-white">Carregando RitmoPro...</div>;
  if (!authSession) return <AuthScreen onAuthenticated={setAuthSession} />;
  if (authSession.role === "athlete" && (authSession.planExpired || (athleteData && planExpired))) return (
    <main className="min-h-screen bg-[#0B1120] flex items-center justify-center p-5">
      <section className="w-full max-w-lg rounded-3xl bg-white p-8 text-center shadow-2xl">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600"><Lock className="h-7 w-7" /></div>
        <h1 className="text-2xl font-black text-slate-900">Seu plano RitmoPro venceu</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">O período de acesso terminou{(authSession.planEndDate || athleteData?.subscription.endDateIso) ? ` em ${new Date(authSession.planEndDate || athleteData!.subscription.endDateIso).toLocaleDateString("pt-BR")}` : ""}. Para continuar acessando seus treinos e sua evolução, entre em contato com seu treinador para renovar o plano.</p>
        <button type="button" onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); setAuthSession(null); setAthleteData(null); setSelectedAthleteId(null); }} className="mt-6 w-full rounded-xl bg-orange-600 py-3 font-bold text-white">Sair da conta</button>
      </section>
    </main>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F3F5F8]">
      {/* DESKTOP CARBON SIDEBAR */}
      <aside className="no-print hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0B1120] text-white border-r border-slate-800">
        {/* Brand Logo */}
        <div className="flex items-center gap-3 px-6 py-6 border-b border-slate-800/80">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 shadow-lg shadow-orange-600/30">
            <Activity className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight text-white block leading-none">
              RitmoPro
            </span>
            <span className="text-[11px] font-medium text-slate-400">
              Treinador Virtual • Planos Personalizados
            </span>
          </div>
        </div>

        {/* Athlete Profile Switcher */}
        {authSession.role === "coach" && <div className="px-4 py-4 border-b border-slate-800/80 space-y-2.5">
          <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 px-1">
            Aluno Ativo
          </label>
          <div className="relative">
            <select
              value={selectedAthleteId ?? ""}
              onChange={(e) => {
                setSelectedAthleteId(Number(e.target.value));
                setActiveTab("painel");
              }}
              className="w-full appearance-none rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 pr-8 text-xs font-bold text-white focus:border-orange-500 focus:outline-none"
            >
              {athletesList.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.fullName} {!a.planUnlocked ? "(Falta Teste 3km)" : `• Sem ${a.currentWeek}`}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          </div>

          <button
            type="button"
            disabled={!selectedAthleteId}
            onClick={async () => {
              if (!selectedAthleteId) return;
              const current = athletesList.find((a) => a.id === selectedAthleteId);
              const dateOfBirth = window.prompt(`Informe a data de nascimento de ${current?.fullName ?? "este aluno"} (AAAA-MM-DD):`);
              if (!dateOfBirth) return;
              const response = await fetch(`/api/auth/athletes/${selectedAthleteId}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ dateOfBirth }),
              });
              const result = await response.json();
              if (!response.ok) { showToast(result.error || "Não foi possível gerar o acesso."); return; }
              window.alert(`Código de ativação do aluno: ${result.activationCode}\n\nEntregue este código ao aluno. Ele só poderá ser usado uma vez.`);
            }}
            className="w-full rounded-xl border border-emerald-800/60 px-3.5 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-950/40 disabled:opacity-40"
          >Gerar / redefinir acesso do aluno</button>
          <button
            type="button"
            disabled={!selectedAthleteId}
            onClick={async () => {
              if (!selectedAthleteId) return;
              const current = athletesList.find((a) => a.id === selectedAthleteId);
              if (!window.confirm(`Excluir definitivamente o cadastro de ${current?.fullName ?? "este aluno"}? Os treinos e registros associados também serão apagados. Esta ação não pode ser desfeita.`)) return;
              const response = await fetch(`/api/athletes/${selectedAthleteId}`, { method: "DELETE" });
              if (!response.ok) { const result = await response.json(); showToast(result.error || "Não foi possível excluir o aluno."); return; }
              setAthleteData(null); setSelectedAthleteId(null);
              await fetchAthletesList();
              showToast("Cadastro do aluno excluído.");
            }}
            className="w-full rounded-xl border border-rose-900/60 px-3.5 py-2 text-xs font-bold text-rose-300 hover:bg-rose-950/40 disabled:opacity-40"
          >Excluir aluno selecionado</button>
          <button
            type="button"
            onClick={() => setShowOnboarding(true)}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-orange-500 transition shadow-sm"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Novo Aluno (Avaliação Inicial)
          </button>
        </div>}
        {authSession.role === "athlete" && <div className="px-6 py-4 border-b border-slate-800/80 text-sm font-semibold text-slate-300">Área do aluno</div>}

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            const locked =
              (planLockedBy3k && item.key !== "assinatura") ||
              (planExpired && item.key !== "assinatura");

            return (
              <button
                type="button"
                key={item.key}
                onClick={() => setActiveTab(item.key)}
                className={`w-full flex items-center justify-between rounded-xl px-3.5 py-3 text-sm font-semibold transition ${
                  active
                    ? "bg-slate-800/90 text-white shadow-xs"
                    : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4.5 w-4.5 ${active ? "text-orange-400" : "text-slate-500"}`}
                  />
                  {item.label}
                </span>
                {locked && <Lock className="h-3.5 w-3.5 text-slate-500" />}
              </button>
            );
          })}
        </nav>

        {/* Bottom 90-day Badge */}
        {athleteData && (
          <div className="p-4 border-t border-slate-800/80">
            <div className="rounded-xl bg-slate-900 border border-slate-800 p-3.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-400">Plano de 90 dias</span>
                <span
                  className={`font-mono font-bold ${
                    athleteData.subscription.isExpired
                      ? "text-rose-400"
                      : athleteData.subscription.isExpiringSoon
                      ? "text-amber-400"
                      : "text-emerald-400"
                  }`}
                >
                  {athleteData.subscription.daysRemaining}d restantes
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full ${
                    athleteData.subscription.isExpired
                      ? "bg-rose-500"
                      : athleteData.subscription.isExpiringSoon
                      ? "bg-amber-500"
                      : "bg-orange-500"
                  }`}
                  style={{ width: `${athleteData.subscription.progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        )}
        <button type="button" onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); setAuthSession(null); setAthleteData(null); setSelectedAthleteId(null); }} className="m-4 rounded-lg border border-slate-700 px-3 py-2 text-xs font-bold text-slate-300">Sair da conta</button>
      </aside>

      {/* MOBILE TOP HEADER */}
      <header className="no-print lg:hidden sticky top-0 z-30 bg-[#0B1120] text-white px-4 py-3 flex items-center justify-between gap-2 border-b border-slate-800">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-600">
            <Activity className="h-4 w-4 text-white" />
          </div>
          <div className="min-w-0">
            <span className="text-sm font-extrabold block leading-none">RitmoPro</span>
            {authSession.role === "coach" ? <select
              value={selectedAthleteId ?? ""}
              onChange={(e) => {
                setSelectedAthleteId(Number(e.target.value));
                setActiveTab("painel");
              }}
              className="mt-0.5 bg-transparent text-[11px] font-semibold text-orange-300 focus:outline-none max-w-[165px] truncate"
            >
              {athletesList.map((a) => (
                <option key={a.id} value={a.id} className="bg-slate-900 text-white">
                  {a.fullName}
                </option>
              ))}
            </select> : <span className="mt-0.5 block text-[11px] text-orange-300">Área do aluno</span>}
          </div>
        </div>

        {authSession.role === "coach" && <button
          type="button"
          onClick={() => setShowOnboarding(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-bold text-white"
        >
          <UserPlus className="h-3.5 w-3.5" />
          Novo Aluno
        </button>}
        <button type="button" onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); setAuthSession(null); setAthleteData(null); setSelectedAthleteId(null); }} className="text-xs font-bold text-slate-300">Sair</button>
      </header>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 lg:pl-72 pb-24 lg:pb-10">
        {/* Toast notification */}
        {toastMessage && (
          <div className="no-print fixed top-4 right-4 z-50 max-w-md rounded-2xl border border-emerald-300 bg-[#0B1120] p-4 text-white shadow-2xl flex items-start gap-3">
            <Sparkles className="h-5 w-5 shrink-0 text-orange-400 mt-0.5" />
            <div className="text-xs leading-relaxed">
              <p className="font-bold text-orange-300">Atualização do Treinador Virtual</p>
              <p className="mt-0.5 text-slate-200">{toastMessage}</p>
            </div>
          </div>
        )}

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          {loading || !athleteData ? (
            <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-slate-500">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-orange-600" />
              <p className="text-sm font-semibold">Carregando planejamento personalizado...</p>
            </div>
          ) : planExpired && activeTab !== "assinatura" ? (
            /* 90-DAY EXPIRATION GATE */
            <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm space-y-5 my-8">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
                <Lock className="h-7 w-7" />
              </div>
              <div className="space-y-2">
                <h1 className="text-2xl font-extrabold text-slate-900">
                  Seu ciclo de treinamento foi encerrado
                </h1>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Os recursos exclusivos de treinamento foram encerrados automaticamente ao completar 90 dias, conforme nossas regras transparentes.{" "}
                  <strong>Nenhuma cobrança automática foi realizada.</strong>
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("assinatura")}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0B1120] px-5 py-3 text-sm font-bold text-white hover:bg-slate-800 transition"
                >
                  <FileText className="h-4 w-4 text-orange-400" />
                  Visualizar Relatório Final & Opções de Renovação
                </button>
              </div>
            </div>
          ) : planLockedBy3k && activeTab !== "assinatura" ? (
            /* MANDATORY INITIAL 3 KM TEST GATE */
            <ThreeKmTestGate
              athlete={athleteData.athlete}
              mode="initial"
              onTestCompleted={async () => {
                await handleRefresh();
                setActiveTab("painel");
                showToast(
                  `Teste de 3 km registrado! Zonas cardíacas, ritmos individualizados e sua planilha de ${athleteData.athlete.mainGoal === "42km" ? 24 : 12} semanas foram liberados.`
                );
              }}
            />
          ) : (
            /* UNLOCKED ACTIVE VIEWS */
            <>
              {activeTab === "painel" && (
                <OverviewTab
                  data={athleteData}
                  onSelectWorkout={(w) => setSelectedWorkout(w)}
                  onNavigateTab={(t) => setActiveTab(t as TabKey)}
                  onAckAlert={handleAckAlert}
                />
              )}
              {activeTab === "calendario" && (
                <CalendarTab
                  data={athleteData}
                  onSelectWorkout={(w) => setSelectedWorkout(w)}
                />
              )}
              {activeTab === "zonas" && (
                <ZonesAndPacesTab
                  data={athleteData}
                  onUpdated={async () => {
                    await handleRefresh();
                    showToast("Parâmetros cardíacos atualizados e zonas recalculadas!");
                  }}
                />
              )}
              {activeTab === "musculacao" && (
                <StrengthTab
                  data={athleteData}
                  onSelectWorkout={(w) => setSelectedWorkout(w)}
                />
              )}
              {activeTab === "evolucao" && (
                <EvolutionTab
                  data={athleteData}
                  onUpdated={async () => {
                    await handleRefresh();
                    showToast("Dados de evolução atualizados com sucesso!");
                  }}
                />
              )}
              {activeTab === "assinatura" && (
                <SubscriptionAndReportTab
                  data={athleteData}
                  onUpdated={async () => {
                    await handleRefresh();
                    showToast("Status da assinatura de 90 dias atualizado!");
                  }}
                />
              )}
            </>
          )}
        </div>
      </main>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 px-1 py-1.5 grid grid-cols-6 gap-0.5 shadow-lg">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              type="button"
              key={item.key}
              onClick={() => setActiveTab(item.key)}
              className={`flex flex-col items-center justify-center rounded-lg py-1.5 text-[10px] font-bold transition ${
                active ? "text-orange-600 bg-orange-50/70" : "text-slate-500"
              }`}
            >
              <Icon className="h-4 w-4 mb-0.5" />
              <span className="truncate">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* ONBOARDING MODAL */}
      {authSession.role === "coach" && <OnboardingModal
        open={showOnboarding}
        onClose={() => setShowOnboarding(false)}
        onCreated={async (newAthleteId, dateOfBirth) => {
          await fetchAthletesList(newAthleteId);
          const accessRes = await fetch(`/api/auth/athletes/${newAthleteId}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dateOfBirth }) });
          const accessData = await accessRes.json();
          if (accessRes.ok) window.alert(`Aluno cadastrado!

Código de primeiro acesso (entregue ao aluno): ${accessData.activationCode}

O código só pode ser usado uma vez.`);
          else window.alert(`Aluno cadastrado, mas não foi possível gerar o acesso: ${accessData.error || "erro desconhecido"}. Gere o acesso pelo painel do treinador.`);
          setActiveTab("painel");
          showToast("Cadastro concluído! O aluno já pode ativar a conta. Registre o Teste Inicial de 3 km para liberar a planilha.");
        }}
      />}

      {/* WORKOUT DETAIL & LOG MODAL */}
      {selectedWorkout && (
        <WorkoutDetailModal
          workout={selectedWorkout}
          onClose={() => setSelectedWorkout(null)}
          onUpdated={async (adjustmentNotice) => {
            await handleRefresh();
            if (adjustmentNotice) {
              showToast(adjustmentNotice);
            } else {
              showToast("Treino registrado com sucesso no seu histórico de evolução!");
            }
          }}
        />
      )}

    </div>
  );
}
