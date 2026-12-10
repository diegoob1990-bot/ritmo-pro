import type {
  Athlete,
  IntervalBlock,
  StrengthExercisePrescription,
  ThreeKmTest,
  Workout,
} from "@/db/schema";
import { getStrengthSessionForSlot } from "./strength-library";

export interface HeartRateZone {
  zone: number;
  code: string;
  name: string;
  minBpm: number;
  maxBpm: number;
  percentLabel: string;
  physiologicalObjective: string;
  recommendedWorkouts: string;
  perceivedEffort: string;
  colorClass: string;
  barHex: string;
}

export interface HeartRateProfile {
  zones: HeartRateZone[];
  maxHrUsed: number;
  restingHrUsed: number | null;
  thresholdHrUsed: number | null;
  isEstimated: boolean;
  methodLabel: string;
  disclaimer: string;
}

export interface PacePrescription {
  key: "regenerativo" | "rodagem_leve" | "longao" | "ritmado";
  name: string;
  paceMinSec: number;
  paceMaxSec: number;
  paceRangeLabel: string;
  speedRangeKmh: string;
  hrZone: string;
  hrRangeLabel: string;
  objective: string;
  guidance: string;
  color: string;
}

export interface IntervalPacePrescription {
  distanceMeters: 400 | 600 | 800 | 1000 | 2000;
  label: string;
  paceSecPerKm: number;
  paceLabel: string;
  splitTimeSeconds: number;
  splitTimeLabel: string;
  recoveryLabel: string;
  hrZone: string;
  objective: string;
  typicalSession: string;
}

export interface TrainingPacesProfile {
  reference3kPaceSec: number;
  reference3kPaceLabel: string;
  estimatedVdot: number;
  referenceSpeedKmh: number;
  basePaces: PacePrescription[];
  intervals: IntervalPacePrescription[];
  methodologyNote: string;
}

export function formatPace(secPerKm: number): string {
  if (!Number.isFinite(secPerKm) || secPerKm <= 0) return "--:--/km";
  const rounded = Math.round(secPerKm);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}/km`;
}

export function formatPaceShort(secPerKm: number): string {
  if (!Number.isFinite(secPerKm) || secPerKm <= 0) return "--:--";
  const rounded = Math.round(secPerKm);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function formatTimeMMSS(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return "00:00";
  const rounded = Math.round(totalSeconds);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function formatDurationMinutes(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return "0 min";
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded} min`;
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}

export function calculateBmiAssessment(weightKg: number, heightCm: number) {
  const heightM = heightCm / 100;
  const bmi = heightM > 0 ? Number((weightKg / (heightM * heightM)).toFixed(1)) : 0;
  let classification = "Peso adequado";
  let coachingNote =
    "Composição corporal compatível com progressão padrão. Peso e altura complementam a avaliação física, mas os ritmos são definidos exclusivamente pelo seu desempenho em corrida.";
  if (bmi < 18.5) {
    classification = "Abaixo do peso";
    coachingNote =
      "Atenção ao aporte energético e fortalecimento muscular para preservar massa magra durante o ciclo de 12 semanas.";
  } else if (bmi >= 25 && bmi < 30) {
    classification = "Sobrepeso (atenção à carga articular)";
    coachingNote =
      "O peso não define seu pace, mas recomenda-se progressão gradual do volume semanal e prioridade na musculação de membros inferiores para proteção articular.";
  } else if (bmi >= 30) {
    classification = "Carga articular elevada";
    coachingNote =
      "Os ritmos seguem seu teste de 3 km, com proteção adicional na progressão de quilometragem, foco em terrenos regulares e fortalecimento preventivo.";
  }
  return { bmi, classification, coachingNote };
}

export function analyzeThreeKmTest(totalTimeSeconds: number, experienceLevel: string) {
  const avgPaceSecPerKm = totalTimeSeconds / 3;
  const avgSpeedKmh = Number((3 / (totalTimeSeconds / 3600)).toFixed(2));

  // Jack Daniels VDOT physiological formula for 3000m time trial
  const timeMin = totalTimeSeconds / 60;
  const velocityMPerMin = 3000 / timeMin;
  const vo2 = -4.6 + 0.182258 * velocityMPerMin + 0.000104 * velocityMPerMin * velocityMPerMin;
  const pctVo2Max =
    0.8 +
    0.1894393 * Math.exp(-0.012778 * timeMin) +
    0.2989558 * Math.exp(-0.1932605 * timeMin);
  const estimatedVdot = Number(Math.max(20, Math.min(82, vo2 / pctVo2Max)).toFixed(1));

  // Conservative reference pace calibration for beginners so prescriptions remain safe and sustainable
  const safetyFactor =
    experienceLevel === "iniciante" ? 1.03 : experienceLevel === "intermediario" ? 1.01 : 1.0;
  const referencePaceSecPerKm = Math.round(avgPaceSecPerKm * safetyFactor);

  return {
    totalTimeSeconds,
    avgPaceSecPerKm: Number(avgPaceSecPerKm.toFixed(1)),
    avgSpeedKmh,
    referencePaceSecPerKm,
    estimatedVdot,
  };
}

export function calculateHeartRateZones(
  athlete: Pick<Athlete, "age" | "sex" | "maxHrKnown" | "restingHrKnown" | "thresholdHrKnown">
): HeartRateProfile {
  const hasMaxHr = typeof athlete.maxHrKnown === "number" && athlete.maxHrKnown >= 130 && athlete.maxHrKnown <= 230;
  const hasRestingHr =
    typeof athlete.restingHrKnown === "number" && athlete.restingHrKnown >= 32 && athlete.restingHrKnown <= 110;
  const hasThresholdHr =
    typeof athlete.thresholdHrKnown === "number" && athlete.thresholdHrKnown >= 110 && athlete.thresholdHrKnown <= 215;

  // Tanaka formula (208 - 0.7 * age) when FCmáx is unknown
  const estimatedMaxHr = Math.round(208 - 0.7 * athlete.age);
  const maxHrUsed = hasMaxHr ? (athlete.maxHrKnown as number) : estimatedMaxHr;
  const restingHrUsed = hasRestingHr ? (athlete.restingHrKnown as number) : null;
  const thresholdHrUsed = hasThresholdHr ? (athlete.thresholdHrKnown as number) : null;

  let isEstimated = !hasMaxHr;
  let methodLabel = "";
  let disclaimer = "";

  const computeBpm = (pct: number): number => {
    if (hasMaxHr && hasRestingHr && restingHrUsed !== null) {
      // Karvonen Formula (Heart Rate Reserve - HRR)
      return Math.round(restingHrUsed + pct * (maxHrUsed - restingHrUsed));
    }
    return Math.round(maxHrUsed * pct);
  };

  if (hasMaxHr && hasRestingHr) {
    isEstimated = false;
    methodLabel = hasThresholdHr
      ? "Karvonen (FCR) + Limiar Individual informado"
      : "Método de Karvonen (FCmáx + FCrep informadas)";
    disclaimer =
      "Zonas calculadas com sua FC máxima e FC de repouso informadas (Reserva de Frequência Cardíaca). O teste de 3 km é usado como referência de desempenho de corrida e não substitui uma avaliação ergoespirométrica clínica.";
  } else if (hasMaxHr) {
    isEstimated = false;
    methodLabel = "Baseado na FC máxima informada";
    disclaimer =
      "Zonas calculadas a partir da FC máxima informada. Informe também sua FC de repouso (ao acordar) para habilitar o cálculo ainda mais preciso pela Reserva de Frequência Cardíaca (Karvonen).";
  } else {
    isEstimated = true;
    methodLabel = "Estimativa fisiológica (Fórmula de Tanaka: 208 − 0,7 × idade)";
    disclaimer =
      "ATENÇÃO — VALORES ESTIMADOS: Como sua FC máxima não foi informada diretamente, estas faixas são estimativas populacionais e não medições exatas. O teste de 3 km serve como referência de desempenho, mas não deve ser usado isoladamente para afirmar que as zonas cardíacas foram medidas com precisão. Utilize sempre a sensação de esforço (PSE) em conjunto.";
  }

  let z1Min = computeBpm(0.5);
  let z1Max = computeBpm(0.6);
  let z2Min = z1Max + 1;
  let z2Max = computeBpm(0.7);
  let z3Min = z2Max + 1;
  let z3Max = computeBpm(0.8);
  let z4Min = z3Max + 1;
  let z4Max = computeBpm(0.9);
  let z5Min = z4Max + 1;
  const z5Max = maxHrUsed;

  // If athlete provided an individual lactate threshold HR, refine Z3/Z4/Z5 boundary around it
  if (hasThresholdHr && thresholdHrUsed && thresholdHrUsed < maxHrUsed - 4 && thresholdHrUsed > z2Max + 8) {
    z4Max = thresholdHrUsed;
    z5Min = thresholdHrUsed + 1;
    z4Min = Math.round(thresholdHrUsed * 0.93);
    z3Max = z4Min - 1;
    z3Min = Math.max(z2Max + 1, Math.round(thresholdHrUsed * 0.85));
    z2Max = z3Min - 1;
    z2Min = Math.max(z1Max + 1, Math.round(thresholdHrUsed * 0.74));
    z1Max = z2Min - 1;
    z1Min = Math.max(85, Math.round(thresholdHrUsed * 0.62));
  }

  const zones: HeartRateZone[] = [
    {
      zone: 1,
      code: "Z1",
      name: "Zona 1 — Recuperação",
      minBpm: z1Min,
      maxBpm: z1Max,
      percentLabel: hasMaxHr && hasRestingHr ? "50–60% FCR" : "50–60% FCmáx",
      physiologicalObjective:
        "Acelerar a remoção metabólica, promover recuperação ativa e ativar circulação periférica sem estresse cardiovascular.",
      recommendedWorkouts: "Aquecimento, desaquecimento e treinos regenerativos.",
      perceivedEffort: "Muito leve (PSE 2–3/10) — conversa fluida sem esforço.",
      colorClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
      barHex: "#10B981",
    },
    {
      zone: 2,
      code: "Z2",
      name: "Zona 2 — Resistência Aeróbica Leve",
      minBpm: z2Min,
      maxBpm: z2Max,
      percentLabel: hasMaxHr && hasRestingHr ? "60–70% FCR" : "60–70% FCmáx",
      physiologicalObjective:
        "Aumentar densidade mitocondrial, capilarização muscular e eficiência na oxidação de gorduras (base aeróbica).",
      recommendedWorkouts: "Rodagem leve, construção de base e maior parte dos longões.",
      perceivedEffort: "Leve e confortável (PSE 4–5/10) — consegue falar frases completas.",
      colorClass: "bg-sky-50 text-sky-800 border-sky-200",
      barHex: "#0284C7",
    },
    {
      zone: 3,
      code: "Z3",
      name: "Zona 3 — Intensidade Moderada",
      minBpm: z3Min,
      maxBpm: z3Max,
      percentLabel: hasMaxHr && hasRestingHr ? "70–80% FCR" : "70–80% FCmáx",
      physiologicalObjective:
        "Aprimorar capacidade aeróbica sustentada, economia de corrida e transição para ritmo de prova (10 km / 21 km).",
      recommendedWorkouts: "Progressões finais de longão, rodagens moderadas e início de tempo runs.",
      perceivedEffort: "Moderado a firme (PSE 6/10) — frases curtas, respiração ritmada.",
      colorClass: "bg-amber-50 text-amber-800 border-amber-200",
      barHex: "#D97706",
    },
    {
      zone: 4,
      code: "Z4",
      name: "Zona 4 — Limiar e Intensidade Alta",
      minBpm: z4Min,
      maxBpm: z4Max,
      percentLabel: hasThresholdHr ? "Limiar Individual" : hasMaxHr && hasRestingHr ? "80–90% FCR" : "80–90% FCmáx",
      physiologicalObjective:
        "Elevar o limiar de lactato, permitindo sustentar velocidades mais altas por períodos prolongados antes da fadiga.",
      recommendedWorkouts: "Treino ritmado (Tempo Run), séries longas de 1.000 m e 2.000 m.",
      perceivedEffort: "Forte e controlado (PSE 7–8/10) — fala apenas palavras isoladas.",
      colorClass: "bg-orange-50 text-orange-800 border-orange-200",
      barHex: "#EA580C",
    },
    {
      zone: 5,
      code: "Z5",
      name: "Zona 5 — Esforço Máximo",
      minBpm: z5Min,
      maxBpm: z5Max,
      percentLabel: hasMaxHr && hasRestingHr ? "90–100% FCR" : "90–100% FCmáx",
      physiologicalObjective:
        "Estimular potência aeróbica máxima (VO2máx), recrutamento neuromuscular e velocidade de pico.",
      recommendedWorkouts: "Tiros curtos e médios (400 m, 600 m, 800 m) e final de testes máximos.",
      perceivedEffort: "Muito forte / Máximo (PSE 9–10/10) — esforço sustentável apenas por minutos.",
      colorClass: "bg-rose-50 text-rose-800 border-rose-200",
      barHex: "#E11D48",
    },
  ];

  return {
    zones,
    maxHrUsed,
    restingHrUsed,
    thresholdHrUsed,
    isEstimated,
    methodLabel,
    disclaimer,
  };
}

export function calculateTrainingPaces(
  test: Pick<ThreeKmTest, "avgPaceSecPerKm" | "referencePaceSecPerKm" | "estimatedVdot" | "avgSpeedKmh">,
  experienceLevel: string,
  hrProfile: HeartRateProfile
): TrainingPacesProfile {
  const ref = test.referencePaceSecPerKm;
  // Slightly wider easy buffer for beginners to protect aerobic adaptation
  const expEasyAdd = experienceLevel === "iniciante" ? 12 : experienceLevel === "intermediario" ? 5 : 0;

  const z1 = hrProfile.zones[0];
  const z2 = hrProfile.zones[1];
  const z3 = hrProfile.zones[2];
  const z4 = hrProfile.zones[3];
  const z5 = hrProfile.zones[4];

  const regenMin = Math.round(ref * 1.3 + expEasyAdd);
  const regenMax = Math.round(ref * 1.38 + expEasyAdd);

  const easyMin = Math.round(ref * 1.2 + expEasyAdd * 0.6);
  const easyMax = Math.round(ref * 1.28 + expEasyAdd * 0.6);

  const longMin = Math.round(ref * 1.18 + expEasyAdd * 0.5);
  const longMax = Math.round(ref * 1.26 + expEasyAdd * 0.5);

  const tempoMin = Math.round(ref * 1.06);
  const tempoMax = Math.round(ref * 1.11);

  const paceToKmh = (secPerKm: number) => (3600 / secPerKm).toFixed(1);

  const basePaces: PacePrescription[] = [
    {
      key: "regenerativo",
      name: "Treino Regenerativo",
      paceMinSec: regenMin,
      paceMaxSec: regenMax,
      paceRangeLabel: `${formatPaceShort(regenMin)} – ${formatPaceShort(regenMax)}/km`,
      speedRangeKmh: `${paceToKmh(regenMax)} – ${paceToKmh(regenMin)} km/h`,
      hrZone: "Z1 – Z2 baixa",
      hrRangeLabel: `${z1.minBpm}–${Math.round((z2.minBpm + z2.maxBpm) / 2)} bpm`,
      objective: "Recuperação muscular ativa, baixa exigência cardiovascular e redução de rigidez pós-treinos intensos.",
      guidance: "Mantenha passada solta e respiração nasal ou conversa fácil. Se sentir cansaço, reduza o ritmo sem culpa.",
      color: "emerald",
    },
    {
      key: "rodagem_leve",
      name: "Treino de Rodagem Leve",
      paceMinSec: easyMin,
      paceMaxSec: easyMax,
      paceRangeLabel: `${formatPaceShort(easyMin)} – ${formatPaceShort(easyMax)}/km`,
      speedRangeKmh: `${paceToKmh(easyMax)} – ${paceToKmh(easyMin)} km/h`,
      hrZone: "Z2",
      hrRangeLabel: `${z2.minBpm}–${z2.maxBpm} bpm`,
      objective: "Construção da base aeróbica, eficiência mitocondrial e controle rigoroso da frequência cardíaca.",
      guidance: "A base de toda evolução na corrida. Evite transformar sua rodagem leve em corrida moderada.",
      color: "sky",
    },
    {
      key: "longao",
      name: "Treino Longo (Longão)",
      paceMinSec: longMin,
      paceMaxSec: longMax,
      paceRangeLabel: `${formatPaceShort(longMin)} – ${formatPaceShort(longMax)}/km`,
      speedRangeKmh: `${paceToKmh(longMax)} – ${paceToKmh(longMin)} km/h`,
      hrZone: "Z2 – Z3 baixa",
      hrRangeLabel: `${z2.minBpm}–${Math.round((z3.minBpm + z3.maxBpm) / 2)} bpm`,
      objective: "Desenvolver resistência muscular, adaptação tendínea e capacidade de sustentar esforço prolongado.",
      guidance: "Comece na parte mais lenta da faixa e mantenha cadência regular. Hidrate-se a cada 20–25 minutos.",
      color: "indigo",
    },
    {
      key: "ritmado",
      name: "Treino Ritmado (Tempo Run)",
      paceMinSec: tempoMin,
      paceMaxSec: tempoMax,
      paceRangeLabel: `${formatPaceShort(tempoMin)} – ${formatPaceShort(tempoMax)}/km`,
      speedRangeKmh: `${paceToKmh(tempoMax)} – ${paceToKmh(tempoMin)} km/h`,
      hrZone: "Z3 alta – Z4",
      hrRangeLabel: `${z4.minBpm}–${z4.maxBpm} bpm`,
      objective: "Elevar o limiar de lactato e melhorar a capacidade de sustentar ritmos rápidos sem quebrar.",
      guidance: "Esforço 'confortavelmente difícil': firme e constante, mas nunca um sprint desesperado. Sempre faça 10 min de aquecimento.",
      color: "amber",
    },
  ];

  // Specific interval paces for 400m, 600m, 800m, 1000m, 2000m
  const intervalConfigs: Array<{
    distanceMeters: 400 | 600 | 800 | 1000 | 2000;
    factor: number;
    recoveryLabel: string;
    hrZone: string;
    objective: string;
    typicalSession: string;
  }> = [
    {
      distanceMeters: 400,
      factor: 0.925,
      recoveryLabel: "90s a 2 min (trote muito leve ou caminhada)",
      hrZone: `Z5 (${z5.minBpm}–${z5.maxBpm} bpm)`,
      objective: "Velocidade de base, economia mecânica e recrutamento neuromuscular.",
      typicalSession: "8–12 × 400 m com foco em postura e passada reativa",
    },
    {
      distanceMeters: 600,
      factor: 0.945,
      recoveryLabel: "2 min (trote leve)",
      hrZone: `Z5 (${z5.minBpm}–${z5.maxBpm} bpm)`,
      objective: "Transição entre velocidade pura e potência aeróbica máxima (VO2máx).",
      typicalSession: "6–8 × 600 m mantendo regularidade entre o 1º e o último tiro",
    },
    {
      distanceMeters: 800,
      factor: 0.965,
      recoveryLabel: "2 min a 2 min 30s (trote leve)",
      hrZone: `Z4–Z5 (${z4.maxBpm - 4}–${z5.maxBpm} bpm)`,
      objective: "Estímulo clássico de VO2máx e tolerância a ritmos fortes de 5 km.",
      typicalSession: "5–6 × 800 m em ritmo controlado e consistente",
    },
    {
      distanceMeters: 1000,
      factor: 0.985,
      recoveryLabel: "2 min 30s a 3 min (trote leve)",
      hrZone: `Z4–Z5 (${z4.minBpm + 4}–${z5.minBpm + 4} bpm)`,
      objective: "Desenvolvimento direto da velocidade aeróbica máxima (ritmo próximo ao teste de 3 km).",
      typicalSession: "4–5 × 1.000 m com ritmo uniforme",
    },
    {
      distanceMeters: 2000,
      factor: 1.035,
      recoveryLabel: "3 min (trote leve)",
      hrZone: `Z4 (${z4.minBpm}–${z4.maxBpm} bpm)`,
      objective: "Resistência de limiar e especificidade para provas de 5 km, 10 km e 21 km.",
      typicalSession: "2–3 × 2.000 m sustentando ritmo forte e econômico",
    },
  ];

  const intervals: IntervalPacePrescription[] = intervalConfigs.map((cfg) => {
    const paceSec = Math.round(ref * cfg.factor);
    const splitSec = Math.round((paceSec * cfg.distanceMeters) / 1000);
    return {
      distanceMeters: cfg.distanceMeters,
      label: cfg.distanceMeters >= 1000 ? `${cfg.distanceMeters / 1000}.000 m` : `${cfg.distanceMeters} m`,
      paceSecPerKm: paceSec,
      paceLabel: formatPace(paceSec),
      splitTimeSeconds: splitSec,
      splitTimeLabel: formatTimeMMSS(splitSec),
      recoveryLabel: cfg.recoveryLabel,
      hrZone: cfg.hrZone,
      objective: cfg.objective,
      typicalSession: cfg.typicalSession,
    };
  });

  return {
    reference3kPaceSec: ref,
    reference3kPaceLabel: formatPace(ref),
    estimatedVdot: test.estimatedVdot,
    referenceSpeedKmh: test.avgSpeedKmh,
    basePaces,
    intervals,
    methodologyNote:
      "Ritmos prescritos por modelo fisiológico baseado no seu teste de 3 km (VDOT/vVO2máx), ajustados ao seu nível de experiência e histórico. Peso e altura não determinam o pace.",
  };
}

export function getDefaultDaysForAvailability(runDays: number, strengthDays: number) {
  // Day indices: 1=Seg, 2=Ter, 3=Qua, 4=Qui, 5=Sex, 6=Sab, 7=Dom
  const runMap: Record<number, number[]> = {
    2: [3, 7],
    3: [2, 4, 7],
    4: [2, 3, 5, 7],
    5: [2, 3, 4, 6, 7],
    6: [1, 2, 3, 4, 6, 7],
  };
  const strengthMap: Record<number, number[]> = {
    2: [1, 5],
    3: [1, 3, 5],
    4: [1, 2, 4, 5],
  };
  return {
    runDaysList: runMap[Math.max(2, Math.min(6, runDays))] ?? [2, 4, 7],
    strengthDaysList: strengthDays <= 0 ? [] : strengthDays <= 4 ? (strengthMap[strengthDays] ?? [1, 5]) : [1, 2, 3, 4, 5, 6, 7].slice(0, Math.min(7, strengthDays)),
  };
}

function addDays(baseDate: Date, days: number): string {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function getMondayOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay(); // 0=Sun, 1=Mon...
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export interface GeneratedWorkoutRow {
  athleteId: number;
  weekNumber: number;
  dayOfWeek: number;
  scheduledDate: string;
  phase: "base" | "desenvolvimento" | "consolidacao" | "especifico" | "polimento";
  category: string;
  title: string;
  subtitle: string;
  distanceKm: number | null;
  estimatedDurationMin: number;
  targetPaceMinSec: number | null;
  targetPaceMaxSec: number | null;
  targetHrZone: string | null;
  targetHrMin: number | null;
  targetHrMax: number | null;
  restIntervals: string | null;
  intervalsDetail: IntervalBlock[] | null;
  strengthExercises: StrengthExercisePrescription[] | null;
  executionGuidance: string;
  coachObjective: string;
  plannedLoad: number;
  status: string;
}

export function generateTrainingPlan(
  athlete: Athlete,
  test: ThreeKmTest,
  startDateInput?: Date
): GeneratedWorkoutRow[] {
  const hrProfile = calculateHeartRateZones(athlete);
  const paces = calculateTrainingPaces(test, athlete.experienceLevel, hrProfile);

  const regen = paces.basePaces.find((p) => p.key === "regenerativo")!;
  const easy = paces.basePaces.find((p) => p.key === "rodagem_leve")!;
  const longP = paces.basePaces.find((p) => p.key === "longao")!;
  const tempo = paces.basePaces.find((p) => p.key === "ritmado")!;

  const z1 = hrProfile.zones[0];
  const z2 = hrProfile.zones[1];
  const z3 = hrProfile.zones[2];
  const z4 = hrProfile.zones[3];
  const z5 = hrProfile.zones[4];

  const startMonday = getMondayOfWeek(startDateInput ?? new Date());

  const runDaysList =
    Array.isArray(athlete.preferredRunDays) && athlete.preferredRunDays.length > 0
      ? [...athlete.preferredRunDays].sort((a, b) => a - b)
      : getDefaultDaysForAvailability(athlete.runDaysPerWeek, athlete.strengthDaysPerWeek).runDaysList;

  const strengthDaysList = athlete.strengthDaysPerWeek === 0 ? [] :
    Array.isArray(athlete.preferredStrengthDays) && athlete.preferredStrengthDays.length > 0
      ? [...athlete.preferredStrengthDays].sort((a, b) => a - b)
      : getDefaultDaysForAvailability(athlete.runDaysPerWeek, athlete.strengthDaysPerWeek).strengthDaysList;

  const hasInjuryNote = Boolean(athlete.injuryHistory && athlete.injuryHistory.trim().length > 3);
  const injuryExtraNote = hasInjuryNote
    ? ` Atenção ao histórico informado (${athlete.injuryHistory?.trim()}): suspenda a intensidade se surgir dor pontual (>3/10).`
    : "";

  // Base weekly mileage scaling by goal + experience
  const goalBaseLongKm: Record<string, number> = {
    comecar: 4,
    condicionamento: 6,
    "5km": 6,
    "10km": 8,
    "21km": 11,
    "42km": 16,
  };
  const expScale =
    athlete.experienceLevel === "iniciante" ? 0.85 : athlete.experienceLevel === "intermediario" ? 1.0 : 1.22;
  const injuryScale = hasInjuryNote ? 0.92 : 1.0;

  const baseEasyKm = Math.max(
    3,
    Math.round(((goalBaseLongKm[athlete.mainGoal] ?? 6) * 0.65 * expScale * injuryScale) * 2) / 2
  );
  const baseLongStartKm = Math.max(
    4,
    Math.round(((goalBaseLongKm[athlete.mainGoal] ?? 6) * expScale * injuryScale) * 2) / 2
  );

  // Ciclo padrão de 12 semanas; maratona usa 24 semanas com base, desenvolvimento,
  // preparação específica e polimento final. Semanas de assimilação reduzem carga.
  const isMarathon = athlete.mainGoal === "42km";
  const cycleWeeks = isMarathon ? 24 : 12;
  const standardFactors = [0.85, 0.95, 1.05, 0.85, 1.08, 1.15, 1.22, 0.95, 1.25, 1.32, 1.2, 0.72];
  const marathonFactors = [
    0.72, 0.82, 0.92, 0.76, 0.98, 1.05, // Base
    0.86, 1.08, 1.16, 0.90, 1.18, 1.24, // Desenvolvimento
    1.00, 1.22, 1.28, 0.98, 1.30, 1.34, 1.18, 0.92, // Específico + assimilação
    0.82, 0.66, 0.48, 0.30, // Polimento
  ];
  const weekVolumeFactors = isMarathon ? marathonFactors : standardFactors;

  const rows: GeneratedWorkoutRow[] = [];

  for (let week = 1; week <= cycleWeeks; week++) {
    const phase: GeneratedWorkoutRow["phase"] = !isMarathon
      ? week <= 4 ? "base" : week <= 8 ? "desenvolvimento" : "consolidacao"
      : week <= 6 ? "base" : week <= 12 ? "desenvolvimento" : week <= 20 ? "especifico" : "polimento";
    const isDeload = isMarathon ? [4, 7, 10, 13, 16, 20].includes(week) : [4, 8, 12].includes(week);
    const volFactor = weekVolumeFactors[week - 1];

    // Determine running roles for the chosen run days in this week
    // Last run day of the week is always the Longão (or Final 3km Test in Week 12)
    const numRuns = runDaysList.length;
    const runRoleByDay = new Map<number, string>();

    runDaysList.forEach((day, idx) => {
      if (!isMarathon && week === 12 && idx === numRuns - 1) {
        runRoleByDay.set(day, "teste_3km");
        return;
      }
      if (idx === numRuns - 1) {
        runRoleByDay.set(day, "longao");
      } else if (numRuns === 2) {
        runRoleByDay.set(day, week <= 2 ? "rodagem_leve" : week % 2 === 1 ? "ritmado" : "intervalado");
      } else if (numRuns === 3) {
        if (idx === 0) runRoleByDay.set(day, "rodagem_leve");
        if (idx === 1) {
          if (week === 1) runRoleByDay.set(day, "rodagem_leve");
          else if (week === 12) runRoleByDay.set(day, "regenerativo");
          else runRoleByDay.set(day, week % 2 === 0 ? "intervalado" : "ritmado");
        }
      } else if (numRuns === 4) {
        if (idx === 0) runRoleByDay.set(day, "rodagem_leve");
        if (idx === 1) runRoleByDay.set(day, week === 1 ? "rodagem_leve" : "intervalado");
        if (idx === 2) runRoleByDay.set(day, (!isMarathon && week === 12) || (isMarathon && week >= 21) ? "regenerativo" : week <= 2 ? "regenerativo" : "ritmado");
      } else {
        // 5 or 6 run days: strictly interleave quality and easy/regenerative!
        if (idx === 0) runRoleByDay.set(day, "regenerativo");
        else if (idx === 1) runRoleByDay.set(day, "intervalado");
        else if (idx === 2) runRoleByDay.set(day, "rodagem_leve");
        else if (idx === 3) runRoleByDay.set(day, (!isMarathon && week === 12) || (isMarathon && week >= 21) ? "regenerativo" : "ritmado");
        else runRoleByDay.set(day, "regenerativo");
      }
    });

    let strengthSlotCounter = 0;

    for (let day = 1; day <= 7; day++) {
      const scheduledDate = addDays(startMonday, (week - 1) * 7 + (day - 1));
      const runRole = runRoleByDay.get(day);
      const hasStrength = strengthDaysList.includes(day) && !((!isMarathon && week === 12 && day >= 6) || (isMarathon && week >= 21));

      // 1. Add Running Workout if scheduled on this day
      if (runRole) {
        if (runRole === "teste_3km") {
          rows.push({
            athleteId: athlete.id,
            weekNumber: week,
            dayOfWeek: day,
            scheduledDate,
            phase,
            category: "teste_3km",
            title: "Reavaliação Final — Teste de 3 km",
            subtitle: `Comparativo de evolução do ciclo de ${cycleWeeks} semanas`,
            distanceKm: 5, // 2km aquecimento/desaquecimento + 3km teste
            estimatedDurationMin: 35,
            targetPaceMinSec: Math.round(test.avgPaceSecPerKm * 0.96),
            targetPaceMaxSec: Math.round(test.avgPaceSecPerKm),
            targetHrZone: "Z4 – Z5",
            targetHrMin: z4.minBpm,
            targetHrMax: z5.maxBpm,
            restIntervals: "10–15 min aquecimento leve antes do teste",
            intervalsDetail: null,
            strengthExercises: null,
            executionGuidance:
              "Faça 10 a 15 minutos de aquecimento progressivo + 3 acelerações curtas. Percorra os 3 km em terreno plano na maior intensidade sustentável possível, mantendo ritmo constante. Registre o resultado na aba Reavaliação para recalcular seus ritmos e gerar seu relatório final.",
            coachObjective:
              `Mensurar o ganho real de desempenho, evolução de pace e eficiência cardiovascular ao final do ciclo de ${cycleWeeks} semanas.`,
            plannedLoad: 68,
            status: "pending",
          });
        } else if (runRole === "regenerativo") {
          const dist = Math.max(3, Math.round(baseEasyKm * 0.78 * volFactor * 2) / 2);
          const avgPace = (regen.paceMinSec + regen.paceMaxSec) / 2;
          const durMin = Math.round((dist * avgPace) / 60);
          rows.push({
            athleteId: athlete.id,
            weekNumber: week,
            dayOfWeek: day,
            scheduledDate,
            phase,
            category: "regenerativo",
            title: `Treino Regenerativo — ${dist} km`,
            subtitle: "Recuperação ativa e soltura muscular",
            distanceKm: dist,
            estimatedDurationMin: durMin,
            targetPaceMinSec: regen.paceMinSec,
            targetPaceMaxSec: regen.paceMaxSec,
            targetHrZone: "Z1 – Z2 baixa",
            targetHrMin: z1.minBpm,
            targetHrMax: Math.round((z2.minBpm + z2.maxBpm) / 2),
            restIntervals: "Ritmo contínuo leve (pode intercalar caminhada se necessário)",
            intervalsDetail: null,
            strengthExercises: null,
            executionGuidance: `Corra de forma muito confortável entre ${regen.paceRangeLabel}. Priorize passadas curtas, ombros relaxados e respiração fácil.${injuryExtraNote}`,
            coachObjective:
              "Promover recuperação muscular, manter circulação ativa e preparar o organismo para o próximo estímulo de qualidade.",
            plannedLoad: Math.round(durMin * 0.65),
            status: "pending",
          });
        } else if (runRole === "rodagem_leve") {
          const dist = Math.max(3.5, Math.round(baseEasyKm * volFactor * 2) / 2);
          const avgPace = (easy.paceMinSec + easy.paceMaxSec) / 2;
          const durMin = Math.round((dist * avgPace) / 60);
          rows.push({
            athleteId: athlete.id,
            weekNumber: week,
            dayOfWeek: day,
            scheduledDate,
            phase,
            category: "rodagem_leve",
            title: `Rodagem Leve Aeróbica — ${dist} km`,
            subtitle: isDeload ? "Semana de assimilação — controle rigoroso de Z2" : "Construção de resistência aeróbica",
            distanceKm: dist,
            estimatedDurationMin: durMin,
            targetPaceMinSec: easy.paceMinSec,
            targetPaceMaxSec: easy.paceMaxSec,
            targetHrZone: "Z2",
            targetHrMin: z2.minBpm,
            targetHrMax: z2.maxBpm,
            restIntervals: "Ritmo contínuo em Zona 2",
            intervalsDetail: null,
            strengthExercises: null,
            executionGuidance: `Mantenha o pace controlado entre ${easy.paceRangeLabel} e frequência cardíaca em Z2 (${z2.minBpm}–${z2.maxBpm} bpm). Evite acelerar nas subidas.${injuryExtraNote}`,
            coachObjective:
              "Desenvolver capilarização, resistência aeróbica de base e eficiência metabólica sem gerar fadiga residual excessiva.",
            plannedLoad: Math.round(durMin * 0.85),
            status: "pending",
          });
        } else if (runRole === "longao") {
          const goalLongMax: Record<string, number> = {
            comecar: 7,
            condicionamento: 11,
            "5km": 10,
            "10km": 14,
            "21km": 19,
            "42km": 32,
          };
          const maxLong = isMarathon ? Math.min(32, goalLongMax[athlete.mainGoal]) : (goalLongMax[athlete.mainGoal] ?? 12) * expScale;
          const progressWeeks = isMarathon ? 18 : 10;
          const rawLong = baseLongStartKm + Math.min(week - 1, progressWeeks) * ((maxLong - baseLongStartKm) / progressWeeks);
          const taperFactor = isMarathon && week >= 21 ? ({ 21: 0.78, 22: 0.62, 23: 0.45, 24: 0.30 } as Record<number, number>)[week] : 1;
          const dist = isMarathon && week === 24
            ? 42.2
            : Math.max(4.5, Math.round((isDeload ? rawLong * 0.78 : rawLong * taperFactor) * 2) / 2);
          const avgPace = (longP.paceMinSec + longP.paceMaxSec) / 2;
          const durMin = Math.round((dist * avgPace) / 60);
          rows.push({
            athleteId: athlete.id,
            weekNumber: week,
            dayOfWeek: day,
            scheduledDate,
            phase,
            category: "longao",
            title: isMarathon && week === 24 ? "Prova-alvo — Maratona (42,2 km)" : `Treino Longo (Longão) — ${dist} km`,
            subtitle: isMarathon && week === 24
              ? "Semana da prova — executar somente se houver preparação adequada e liberação do treinador"
              : phase === "base"
                ? "Resistência aeróbica progressiva"
                : phase === "desenvolvimento"
                ? "Volume contínuo com controle de ritmo"
                : "Consolidação de resistência específica",
            distanceKm: dist,
            estimatedDurationMin: durMin,
            targetPaceMinSec: longP.paceMinSec,
            targetPaceMaxSec: longP.paceMaxSec,
            targetHrZone: "Z2 – Z3 baixa",
            targetHrMin: z2.minBpm,
            targetHrMax: Math.round((z3.minBpm + z3.maxBpm) / 2),
            restIntervals: "Ritmo contínuo — hidratação a cada 20–25 min",
            intervalsDetail: null,
            strengthExercises: null,
            executionGuidance: isMarathon && week === 24
              ? `Prova-alvo de 42,2 km. Largue conservador, respeite a estratégia de ritmo e hidratação previamente testada e não tente compensar tempo perdido acelerando. A participação depende de preparação progressiva, ausência de sinais de lesão e avaliação do treinador.${injuryExtraNote}`
              : `Inicie nos primeiros 2 km no limite mais lento (${formatPace(longP.paceMaxSec)}) e estabilize entre ${longP.paceRangeLabel}. Controle a frequência cardíaca para não subir cedo demais.${injuryExtraNote}`,
            coachObjective:
              "Expandir resistência aeróbica, tolerância muscular à distância e eficiência energética para o objetivo principal.",
            plannedLoad: Math.round(durMin * 1.05),
            status: "pending",
          });
        } else if (runRole === "ritmado") {
          const tempoKmBase = phase === "base" ? 3 : phase === "desenvolvimento" ? 4.5 : 5.5;
          const tempoKm = Math.max(2.5, Math.round(tempoKmBase * (isDeload ? 0.75 : 1) * expScale * 2) / 2);
          const totalDist = Number((tempoKm + 3).toFixed(1)); // 2km aq + tempo + 1km desaq
          const avgPace = (tempo.paceMinSec + tempo.paceMaxSec) / 2;
          const durMin = Math.round(((tempoKm * avgPace) + (3 * easy.paceMaxSec)) / 60);

          rows.push({
            athleteId: athlete.id,
            weekNumber: week,
            dayOfWeek: day,
            scheduledDate,
            phase,
            category: "ritmado",
            title: `Treino Ritmado (Tempo Run) — ${tempoKm} km`,
            subtitle: `Total ${totalDist} km (2 km aquec. + ${tempoKm} km limiar + 1 km desaq.)`,
            distanceKm: totalDist,
            estimatedDurationMin: durMin,
            targetPaceMinSec: tempo.paceMinSec,
            targetPaceMaxSec: tempo.paceMaxSec,
            targetHrZone: "Z3 alta – Z4",
            targetHrMin: z4.minBpm,
            targetHrMax: z4.maxBpm,
            restIntervals: "Bloco contínuo de ritmo sustentado após 10–12 min de aquecimento",
            intervalsDetail: null,
            strengthExercises: null,
            executionGuidance: `Aqueça 2 km em ritmo leve (${easy.paceRangeLabel}). Execute o bloco principal de ${tempoKm} km sustentando ${tempo.paceRangeLabel} (esforço firme e controlado, Z4). Finalize com 1 km bem leve.${injuryExtraNote}`,
            coachObjective:
              "Desenvolver o limiar de lactato e ensinar o corpo a sustentar velocidades mais rápidas com estabilidade metabólica.",
            plannedLoad: Math.round(durMin * 1.28),
            status: "pending",
          });
        } else if (runRole === "intervalado") {
          // Rotate scientifically through 400m, 600m, 800m, 1000m, 2000m across the 12 weeks!
          const intervalScheduleByWeek: Record<number, { dist: 400 | 600 | 800 | 1000 | 2000; reps: number }> = {
            1: { dist: 400, reps: 6 },
            2: { dist: 400, reps: 8 },
            3: { dist: 600, reps: 6 },
            4: { dist: 400, reps: 6 }, // deload
            5: { dist: 800, reps: 5 },
            6: { dist: 1000, reps: 4 },
            7: { dist: 600, reps: 8 },
            8: { dist: 800, reps: 4 }, // deload
            9: { dist: 1000, reps: 5 },
            10: { dist: 2000, reps: 3 },
            11: { dist: 800, reps: 6 },
            12: { dist: 400, reps: 4 }, // taper sharpness
          };
          const chosen = intervalScheduleByWeek[isMarathon ? ((week - 1) % 12) + 1 : week] ?? { dist: 800, reps: 5 };
          const adjustedReps =
            athlete.experienceLevel === "iniciante"
              ? Math.max(2, chosen.reps - 1)
              : athlete.experienceLevel === "avancado"
              ? chosen.reps + 1
              : chosen.reps;

          const intervalSpec = paces.intervals.find((i) => i.distanceMeters === chosen.dist)!;
          const workKm = (adjustedReps * chosen.dist) / 1000;
          const totalDist = Number((workKm + 3).toFixed(1)); // aquecimento + tiros + desaquecimento
          const durMin = Math.round(
            12 + (adjustedReps * (intervalSpec.splitTimeSeconds + 135)) / 60 + 8
          );

          const block: IntervalBlock = {
            reps: adjustedReps,
            distanceMeters: chosen.dist,
            targetPaceSecPerKm: intervalSpec.paceSecPerKm,
            targetPaceLabel: intervalSpec.paceLabel,
            recovery: intervalSpec.recoveryLabel,
            hrZone: intervalSpec.hrZone,
          };

          rows.push({
            athleteId: athlete.id,
            weekNumber: week,
            dayOfWeek: day,
            scheduledDate,
            phase,
            category: "intervalado",
            title: `Treino Intervalado — ${adjustedReps} × ${intervalSpec.label}`,
            subtitle: `Pace-alvo ${intervalSpec.paceLabel} • Parcial ${intervalSpec.splitTimeLabel}`,
            distanceKm: totalDist,
            estimatedDurationMin: durMin,
            targetPaceMinSec: intervalSpec.paceSecPerKm - 4,
            targetPaceMaxSec: intervalSpec.paceSecPerKm + 4,
            targetHrZone: chosen.dist >= 2000 ? "Z4" : "Z4 – Z5",
            targetHrMin: chosen.dist >= 2000 ? z4.minBpm : z4.maxBpm - 4,
            targetHrMax: chosen.dist >= 2000 ? z4.maxBpm : z5.maxBpm,
            restIntervals: intervalSpec.recoveryLabel,
            intervalsDetail: [block],
            strengthExercises: null,
            executionGuidance: `Faça 12 min de aquecimento leve + 3 educativos. Realize ${adjustedReps} séries de ${intervalSpec.label} a ${intervalSpec.paceLabel} (~${intervalSpec.splitTimeLabel} por tiro) com recuperação de ${intervalSpec.recoveryLabel}. Desaqueça 10 min bem leve.${injuryExtraNote}`,
            coachObjective: `${intervalSpec.objective} Progressão específica da Semana ${week} (${phase}).`,
            plannedLoad: Math.round(durMin * 1.42),
            status: "pending",
          });
        }
      }

      // 2. Add Strength Workout if scheduled on this day
      if (hasStrength) {
        const session = getStrengthSessionForSlot(
          strengthSlotCounter,
          athlete.strengthDaysPerWeek,
          phase === "especifico" || phase === "polimento" ? "consolidacao" : phase,
          athlete.experienceLevel,
          isDeload
        );
        strengthSlotCounter++;
        rows.push({
          athleteId: athlete.id,
          weekNumber: week,
          dayOfWeek: day,
          scheduledDate,
          phase,
          category: "musculacao",
          title: session.title,
          subtitle: `${session.focus} • ${session.exercises.length} exercícios`,
          distanceKm: null,
          estimatedDurationMin: session.durationMin,
          targetPaceMinSec: null,
          targetPaceMaxSec: null,
          targetHrZone: null,
          targetHrMin: null,
          targetHrMax: null,
          restIntervals: "45s a 75s entre séries",
          intervalsDetail: null,
          strengthExercises: session.exercises,
          executionGuidance: `${session.executionGuidance}${
            runRole
              ? " Como há corrida no mesmo dia, realize a corrida primeiro ou separe as sessões por pelo menos 6 horas."
              : ""
          }`,
          coachObjective: session.coachObjective,
          plannedLoad: isDeload ? 28 : 38,
          status: "pending",
        });
      }

      // 3. If neither run nor strength on this day, explicitly add Descanso / Recuperação
      if (!runRole && !hasStrength) {
        rows.push({
          athleteId: athlete.id,
          weekNumber: week,
          dayOfWeek: day,
          scheduledDate,
          phase,
          category: "descanso",
          title: "Descanso & Recuperação",
          subtitle: "Mobilidade articular leve ou repouso total",
          distanceKm: null,
          estimatedDurationMin: 15,
          targetPaceMinSec: null,
          targetPaceMaxSec: null,
          targetHrZone: "Z1",
          targetHrMin: null,
          targetHrMax: null,
          restIntervals: "Recuperação plena",
          intervalsDetail: null,
          strengthExercises: null,
          executionGuidance:
            "A adaptação fisiológica acontece no descanso. Priorize sono de 7–9h, hidratação e, se desejar, 10–15 min de alongamento leve ou liberação miofascial.",
          coachObjective:
            "Permitir supercompensação muscular e prevenção de lesões por sobrecarga.",
          plannedLoad: 0,
          status: "pending",
        });
      }
    }
  }

  return rows;
}

export interface OverloadEvaluation {
  overloadDetected: boolean;
  severity: "info" | "warning" | "critical";
  readinessScore: number; // 0..100
  title: string;
  message: string;
  recommendation: string;
  shouldAdjustNextWorkout: boolean;
}

/** @deprecated Use generateTrainingPlan; kept for existing demo utilities. */
export const generateTwelveWeekPlan = generateTrainingPlan;

export function evaluateOverloadFromLogs(
  recentCompletedWorkouts: Workout[],
  latestFeedback?: {
    fatigueLevel?: number | null;
    painLevel?: number | null;
    painLocation?: string | null;
    perceivedEffort?: number | null;
  }
): OverloadEvaluation {
  const recent = recentCompletedWorkouts
    .filter((w) => w.status === "completed")
    .slice(-5);

  const avgFatigue =
    recent.length > 0
      ? recent.reduce((acc, w) => acc + (w.fatigueLevel ?? 2), 0) / recent.length
      : 2;
  const maxPain = Math.max(
    latestFeedback?.painLevel ?? 0,
    ...recent.map((w) => w.painLevel ?? 0)
  );
  const highRpeCount = recent.filter((w) => (w.perceivedEffort ?? 0) >= 8).length;

  const latestFatigue = latestFeedback?.fatigueLevel ?? recent[recent.length - 1]?.fatigueLevel ?? 2;
  const latestPain = latestFeedback?.painLevel ?? recent[recent.length - 1]?.painLevel ?? 0;

  if (latestPain >= 4 || maxPain >= 4) {
    return {
      overloadDetected: true,
      severity: "critical",
      readinessScore: 38,
      title: "Alerta de Dor / Risco de Lesão Detectado",
      message: `Você registrou dor significativa (${latestPain}/5${
        latestFeedback?.painLocation ? ` em ${latestFeedback.painLocation}` : ""
      }). O Treinador Virtual bloqueou aumentos de intensidade.`,
      recommendation:
        "Convertemos seu próximo treino intenso em sessão regenerativa leve com volume reduzido em 30%. Caso a dor persista ao caminhar ou correr, faça repouso e busque avaliação fisioterapêutica.",
      shouldAdjustNextWorkout: true,
    };
  }

  if (latestFatigue >= 4 || avgFatigue >= 3.6 || highRpeCount >= 3 || latestPain === 3) {
    return {
      overloadDetected: true,
      severity: "warning",
      readinessScore: 58,
      title: "Sinais de Fadiga Acumulada / Sobrecarga",
      message: `Fadiga recente elevada (${avgFatigue.toFixed(1)}/5) ou esforço consecutivo alto. A progressão automática foi pausada para proteger sua adaptação.`,
      recommendation:
        "O Treinador Virtual suavizou o próximo estímulo de alta intensidade para priorizar recuperação aeróbica (Z1–Z2) e sono reparador.",
      shouldAdjustNextWorkout: true,
    };
  }

  const readinessScore = Math.max(
    65,
    Math.min(98, Math.round(96 - (avgFatigue - 1) * 7 - latestPain * 8))
  );

  return {
    overloadDetected: false,
    severity: "info",
    readinessScore,
    title: "Adaptação Positiva — Prontidão Ideal",
    message:
      "Seus registros recentes indicam ótima assimilação da carga de corrida e musculação, sem sinais de sobrecarga.",
    recommendation:
      "Mantenha a consistência dos ritmos em Zona 2 nos treinos leves para chegar inteiro aos treinos de qualidade.",
    shouldAdjustNextWorkout: false,
  };
}

export interface ReevaluationComparison {
  initialTest: ThreeKmTest;
  latestTest: ThreeKmTest;
  timeDiffSeconds: number; // negative means faster (improvement)
  paceDiffSecPerKm: number; // negative means faster
  speedDiffKmh: number;
  vdotDiff: number;
  cardiovascularNote: string;
  improvements: string[];
  improved: boolean;
}

export function compareThreeKmTests(
  initialTest: ThreeKmTest,
  latestTest: ThreeKmTest
): ReevaluationComparison {
  const timeDiffSeconds = latestTest.totalTimeSeconds - initialTest.totalTimeSeconds;
  const paceDiffSecPerKm = Number(
    (latestTest.avgPaceSecPerKm - initialTest.avgPaceSecPerKm).toFixed(1)
  );
  const speedDiffKmh = Number((latestTest.avgSpeedKmh - initialTest.avgSpeedKmh).toFixed(2));
  const vdotDiff = Number((latestTest.estimatedVdot - initialTest.estimatedVdot).toFixed(1));
  const improved = timeDiffSeconds < 0;

  let cardiovascularNote =
    "Registre a frequência cardíaca média em ambos os testes com relógio compatível para análise comparativa de eficiência cardíaca.";

  if (initialTest.avgHr && latestTest.avgHr) {
    const hrDiff = latestTest.avgHr - initialTest.avgHr;
    if (improved && hrDiff <= 0) {
      cardiovascularNote = `Excelente ganho cardiovascular: você correu ${Math.abs(
        timeDiffSeconds
      )}s mais rápido com FC média ${Math.abs(hrDiff)} bpm menor (${initialTest.avgHr} → ${
        latestTest.avgHr
      } bpm), evidenciando maior eficiência cardíaca.`;
    } else if (improved && hrDiff > 0) {
      cardiovascularNote = `Você melhorou o tempo em ${Math.abs(
        timeDiffSeconds
      )}s com maior capacidade de sustentar esforço elevado (FC média ${initialTest.avgHr} → ${
        latestTest.avgHr
      } bpm).`;
    } else if (!improved && hrDiff < -3) {
      cardiovascularNote = `Apesar do tempo similar, a FC média reduziu em ${Math.abs(
        hrDiff
      )} bpm (${initialTest.avgHr} → ${latestTest.avgHr} bpm), mostrando economia cardiovascular.`;
    } else {
      cardiovascularNote = `FC média comparável entre os testes (${initialTest.avgHr} bpm → ${latestTest.avgHr} bpm).`;
    }
  }

  const improvements: string[] = [];
  if (timeDiffSeconds < 0) {
    improvements.push(
      `Redução de ${Math.abs(timeDiffSeconds)} segundos no tempo total dos 3 km (${formatTimeMMSS(
        initialTest.totalTimeSeconds
      )} → ${formatTimeMMSS(latestTest.totalTimeSeconds)}).`
    );
    improvements.push(
      `Evolução de ${Math.abs(paceDiffSecPerKm).toFixed(0)} seg/km no pace médio (${formatPace(
        initialTest.avgPaceSecPerKm
      )} → ${formatPace(latestTest.avgPaceSecPerKm)}).`
    );
  } else if (timeDiffSeconds === 0) {
    improvements.push("Manutenção exata do tempo de referência nos 3 km.");
  } else {
    improvements.push(
      `Tempo atual ${timeDiffSeconds}s acima do teste inicial — avalie fadiga acumulada, clima ou hidratação no dia do teste.`
    );
  }

  if (speedDiffKmh > 0) {
    improvements.push(`Aumento de +${speedDiffKmh.toFixed(2)} km/h na velocidade média sustentável.`);
  }
  if (vdotDiff > 0) {
    improvements.push(
      `Índice fisiológico de corrida (VDOT estimado) evoluiu de ${initialTest.estimatedVdot} para ${latestTest.estimatedVdot} (+${vdotDiff}).`
    );
  }

  return {
    initialTest,
    latestTest,
    timeDiffSeconds,
    paceDiffSecPerKm,
    speedDiffKmh,
    vdotDiff,
    cardiovascularNote,
    improvements,
    improved,
  };
}

export function getSubscriptionSummary(athlete: Pick<Athlete, "subscriptionStartDate" | "subscriptionEndDate" | "subscriptionStatus" | "autoRenew">) {
  const now = new Date();
  const start = new Date(athlete.subscriptionStartDate);
  const end = new Date(athlete.subscriptionEndDate);
  const totalDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
  const msRemaining = end.getTime() - now.getTime();
  const daysRemaining = Math.max(0, Math.ceil(msRemaining / (1000 * 60 * 60 * 24)));
  const daysElapsed = Math.min(totalDays, Math.max(0, totalDays - daysRemaining));
  const isExpired = athlete.subscriptionStatus === "expired" || daysRemaining <= 0;
  const isExpiringSoon = !isExpired && daysRemaining <= 14;

  return {
    totalDays,
    daysRemaining,
    daysElapsed,
    progressPercent: Math.min(100, Math.round((daysElapsed / totalDays) * 100)),
    isExpired,
    isExpiringSoon,
    autoRenew: athlete.autoRenew,
    startDateIso: start.toISOString(),
    endDateIso: end.toISOString(),
  };
}
