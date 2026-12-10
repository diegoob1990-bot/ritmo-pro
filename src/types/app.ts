import type {
  Athlete,
  CoachAlert,
  ThreeKmTest,
  WeightLog,
  Workout,
} from "@/db/schema";
import type {
  HeartRateProfile,
  OverloadEvaluation,
  ReevaluationComparison,
  TrainingPacesProfile,
} from "@/lib/coaching-engine";

export interface SubscriptionSummary {
  totalDays: number;
  daysRemaining: number;
  daysElapsed: number;
  progressPercent: number;
  isExpired: boolean;
  isExpiringSoon: boolean;
  autoRenew: boolean;
  startDateIso: string;
  endDateIso: string;
}

export interface BmiAssessment {
  bmi: number;
  classification: string;
  coachingNote: string;
}

export interface AthleteStateResponse {
  athlete: Athlete;
  tests: ThreeKmTest[];
  workouts: Workout[];
  weightLogs: WeightLog[];
  alerts: CoachAlert[];
  hrProfile: HeartRateProfile;
  pacesProfile: TrainingPacesProfile | null;
  bmiAssessment: BmiAssessment;
  subscription: SubscriptionSummary;
  overloadStatus: OverloadEvaluation;
  reevaluationComparison: ReevaluationComparison | null;
}

export const DAY_NAMES_SHORT: Record<number, string> = {
  1: "Seg",
  2: "Ter",
  3: "Qua",
  4: "Qui",
  5: "Sex",
  6: "Sáb",
  7: "Dom",
};

export const DAY_NAMES_FULL: Record<number, string> = {
  1: "Segunda-feira",
  2: "Terça-feira",
  3: "Quarta-feira",
  4: "Quinta-feira",
  5: "Sexta-feira",
  6: "Sábado",
  7: "Domingo",
};

export const GOAL_LABELS: Record<string, string> = {
  "5km": "Performance nos 5 km",
  "10km": "Performance nos 10 km",
  "21km": "Meia Maratona (21 km)",
  "42km": "Maratona (42 km)",
  condicionamento: "Melhorar Condicionamento",
  comecar: "Começar a Correr",
};

export const EXPERIENCE_LABELS: Record<string, string> = {
  iniciante: "Iniciante",
  intermediario: "Intermediário",
  avancado: "Avançado",
};

export const EXPERIENCE_DURATION_LABELS: Record<string, string> = {
  menos_3_meses: "Menos de 3 meses",
  "3_12_meses": "3 a 12 meses",
  "1_3_anos": "1 a 3 anos",
  mais_3_anos: "Mais de 3 anos",
};

export const PHASE_META: Record<
  string,
  { name: string; months: string; weeks: string; summary: string; color: string }
> = {
  base: {
    name: "Mês 1 — Construção de Base",
    months: "Mês 1",
    weeks: "Semanas 1 a 4",
    summary: "Adaptação aos estímulos, desenvolvimento aeróbico, introdução gradual à qualidade e fortalecimento.",
    color: "sky",
  },
  desenvolvimento: {
    name: "Mês 2 — Desenvolvimento",
    months: "Mês 2",
    weeks: "Semanas 5 a 8",
    summary: "Aumento progressivo do volume, evolução dos intervalados, ritmo sustentado e longões.",
    color: "amber",
  },
  consolidacao: {
    name: "Mês 3 — Evolução e Consolidação",
    months: "Mês 3",
    weeks: "Semanas 9 a 12",
    summary: "Treinos específicos para o objetivo, velocidade, consolidação dos ritmos e polimento para o teste final.",
    color: "orange",
  },
  especifico: {
    name: "Preparação específica para maratona",
    months: "Meses 4 e 5",
    weeks: "Semanas 13 a 20",
    summary: "Longões progressivos, resistência específica e semanas de assimilação para preparar a distância de 42 km.",
    color: "orange",
  },
  polimento: {
    name: "Polimento e redução de carga",
    months: "Mês 6",
    weeks: "Semanas 21 a 24",
    summary: "Redução gradual do volume, manutenção leve da intensidade e recuperação para a prova.",
    color: "emerald",
  },
};

export interface CategoryMeta {
  label: string;
  shortLabel: string;
  badgeClass: string;
  borderAccent: string;
  dotColor: string;
  cardBg: string;
}

export const CATEGORY_META: Record<string, CategoryMeta> = {
  regenerativo: {
    label: "Regenerativo",
    shortLabel: "Regen",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    borderAccent: "border-l-emerald-500",
    dotColor: "bg-emerald-500",
    cardBg: "bg-emerald-50/40",
  },
  rodagem_leve: {
    label: "Rodagem Leve",
    shortLabel: "Leve Z2",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
    borderAccent: "border-l-sky-500",
    dotColor: "bg-sky-500",
    cardBg: "bg-sky-50/40",
  },
  longao: {
    label: "Longão",
    shortLabel: "Longão",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
    borderAccent: "border-l-indigo-500",
    dotColor: "bg-indigo-500",
    cardBg: "bg-indigo-50/40",
  },
  ritmado: {
    label: "Ritmado (Tempo Run)",
    shortLabel: "Ritmado",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    borderAccent: "border-l-amber-500",
    dotColor: "bg-amber-500",
    cardBg: "bg-amber-50/40",
  },
  intervalado: {
    label: "Intervalado",
    shortLabel: "Tiros",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    borderAccent: "border-l-rose-500",
    dotColor: "bg-rose-500",
    cardBg: "bg-rose-50/40",
  },
  musculacao: {
    label: "Musculação",
    shortLabel: "Força",
    badgeClass: "bg-teal-50 text-teal-800 border-teal-200",
    borderAccent: "border-l-teal-600",
    dotColor: "bg-teal-600",
    cardBg: "bg-teal-50/30",
  },
  teste_3km: {
    label: "Teste de 3 km",
    shortLabel: "Teste 3k",
    badgeClass: "bg-orange-100 text-orange-800 border-orange-300",
    borderAccent: "border-l-orange-600",
    dotColor: "bg-orange-600",
    cardBg: "bg-orange-50/60",
  },
  descanso: {
    label: "Descanso",
    shortLabel: "Descanso",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
    borderAccent: "border-l-slate-300",
    dotColor: "bg-slate-400",
    cardBg: "bg-slate-50/70",
  },
};

export function getCategoryMeta(category: string): CategoryMeta {
  return CATEGORY_META[category] ?? CATEGORY_META.rodagem_leve;
}
