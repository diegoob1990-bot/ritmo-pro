"use client";

import { useState } from "react";
import { Activity, LockKeyhole, UserRound } from "lucide-react";

type Props = { onAuthenticated: (session: { role: "coach" | "athlete"; athleteId: number | null; planExpired?: boolean; planEndDate?: string | null }) => void };

export function AuthScreen({ onAuthenticated }: Props) {
  const [mode, setMode] = useState<"login" | "activate">("login");
  const [role, setRole] = useState<"coach" | "athlete">("athlete");
  const [login, setLogin] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [activationCode, setActivationCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError("");
    if (mode === "activate" && password !== confirmPassword) { setError("As senhas não coincidem."); return; }
    setBusy(true);
    try {
      const endpoint = mode === "activate" ? "/api/auth/activate" : "/api/auth/login";
      const payload = mode === "activate"
        ? { dateOfBirth, activationCode, password }
        : role === "coach" ? { role, login, password } : { role, dateOfBirth, password };
      const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Não foi possível entrar.");
      const sessionResponse = await fetch("/api/auth/me");
      const sessionInfo = sessionResponse.ok ? await sessionResponse.json() : {};
      onAuthenticated({
        role: result.role,
        athleteId: result.athleteId ?? null,
        planExpired: Boolean(sessionInfo.planExpired),
        planEndDate: sessionInfo.planEndDate ?? null,
      });
    } catch (e) { setError(e instanceof Error ? e.message : "Falha de conexão. Tente novamente."); }
    finally { setBusy(false); }
  }

  return <main className="min-h-screen bg-[#0B1120] flex items-center justify-center px-4 py-10">
    <section className="w-full max-w-md rounded-3xl bg-white p-7 shadow-2xl">
      <div className="mb-7 flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-600"><Activity className="h-6 w-6 text-white" /></div><div><h1 className="text-2xl font-black text-slate-900">RitmoPro</h1><p className="text-sm text-slate-500">Sua evolução começa aqui</p></div></div>
      <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1"><button type="button" onClick={() => {setMode("login");setError("");}} className={`rounded-lg py-2 text-sm font-bold ${mode === "login" ? "bg-white text-slate-900 shadow" : "text-slate-500"}`}>Entrar</button><button type="button" onClick={() => {setMode("activate");setRole("athlete");setError("");}} className={`rounded-lg py-2 text-sm font-bold ${mode === "activate" ? "bg-white text-slate-900 shadow" : "text-slate-500"}`}>Primeiro acesso</button></div>
      {mode === "login" && <div className="mb-4 flex gap-2"><button type="button" onClick={() => setRole("athlete")} className={`flex-1 rounded-xl border p-3 text-sm font-bold ${role === "athlete" ? "border-orange-500 bg-orange-50 text-orange-700" : "border-slate-200 text-slate-500"}`}><UserRound className="mx-auto mb-1 h-4 w-4"/>Aluno</button><button type="button" onClick={() => setRole("coach")} className={`flex-1 rounded-xl border p-3 text-sm font-bold ${role === "coach" ? "border-orange-500 bg-orange-50 text-orange-700" : "border-slate-200 text-slate-500"}`}><LockKeyhole className="mx-auto mb-1 h-4 w-4"/>Treinador</button></div>}
      <form onSubmit={submit} className="space-y-4">
        {(mode === "activate" || role === "athlete") && <label className="block text-sm font-semibold text-slate-700">Data de nascimento<input required type="date" value={dateOfBirth} onChange={e=>setDateOfBirth(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3"/></label>}
        {mode === "activate" && <label className="block text-sm font-semibold text-slate-700">Código de ativação<input required autoCapitalize="characters" value={activationCode} onChange={e=>setActivationCode(e.target.value.toUpperCase())} placeholder="Código fornecido pelo treinador" className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3"/></label>}
        {mode === "login" && role === "coach" && <label className="block text-sm font-semibold text-slate-700">Usuário<input required value={login} onChange={e=>setLogin(e.target.value)} autoComplete="username" className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3"/></label>}
        <label className="block text-sm font-semibold text-slate-700">Senha<input required type="password" minLength={mode === "activate" ? 10 : 1} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode === "activate" ? "new-password" : "current-password"} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3"/></label>
        {mode === "activate" && <label className="block text-sm font-semibold text-slate-700">Confirme sua senha<input required type="password" minLength={10} value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} autoComplete="new-password" className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3"/></label>}
        {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        <button disabled={busy} className="w-full rounded-xl bg-orange-600 py-3.5 font-bold text-white hover:bg-orange-500 disabled:opacity-60">{busy ? "Aguarde..." : mode === "activate" ? "Ativar minha conta" : "Entrar no RitmoPro"}</button>
      </form>
      <p className="mt-5 text-center text-xs leading-relaxed text-slate-400">No primeiro acesso, o aluno precisa da data de nascimento e do código individual fornecido pelo treinador.</p>
    </section>
  </main>;
}
