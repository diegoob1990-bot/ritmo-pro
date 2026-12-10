import type { StrengthExercisePrescription } from "@/db/schema";

export interface StrengthExerciseCatalogItem extends StrengthExercisePrescription {
  difficulty: "iniciante" | "intermediario" | "avancado";
  equipment: string;
  keyCue: string;
}

export const STRENGTH_EXERCISE_CATALOG: StrengthExerciseCatalogItem[] = [
  // ===================== MEMBROS INFERIORES =====================
  {
    id: "agachamento",
    name: "Agachamento Livre ou Guiado",
    category: "inferiores",
    muscleGroup: "Quadríceps, glúteos e estabilizadores do tronco",
    sets: 3,
    reps: "10–12",
    restSeconds: 75,
    guidance:
      "Pés na largura dos ombros, coluna neutra e peito aberto. Desça controlando o movimento até cerca de 90° nos joelhos, mantendo os joelhos alinhados com a ponta dos pés. Suba empurrando o chão com os calcanhares.",
    runningBenefit:
      "Aumenta a força de propulsão na fase de impulso e melhora a absorção de impacto nos joelhos.",
    imageUrl: "/images/strength-lower.jpg",
    difficulty: "iniciante",
    equipment: "Barra, halteres ou Smith",
    keyCue: "Joelhos alinhados e descida controlada (2–3s)",
  },
  {
    id: "leg-press",
    name: "Leg Press 45° ou Horizontal",
    category: "inferiores",
    muscleGroup: "Quadríceps, glúteo máximo e posteriores",
    sets: 3,
    reps: "10–12",
    restSeconds: 75,
    guidance:
      "Apoie toda a lombar no encosto e posicione os pés na largura do quadril. Flexione os joelhos sem tirar o quadril do banco e empurre sem hiperestender totalmente os joelhos no topo.",
    runningBenefit:
      "Permite desenvolver força muscular de membros inferiores com baixa sobrecarga axial na coluna.",
    imageUrl: "/images/strength-lower.jpg",
    difficulty: "iniciante",
    equipment: "Máquina Leg Press",
    keyCue: "Mantenha o quadril sempre apoiado no banco",
  },
  {
    id: "cadeira-extensora",
    name: "Cadeira Extensora",
    category: "inferiores",
    muscleGroup: "Quadríceps (vasto medial, lateral e reto femoral)",
    sets: 3,
    reps: "12–15",
    restSeconds: 60,
    guidance:
      "Ajuste o encosto para alinhar o eixo da máquina ao joelho. Estenda as pernas de forma controlada, segure 1 segundo no topo e retorne devagar sem soltar o peso.",
    runningBenefit:
      "Fortalece o quadríceps e protege a articulação patelofemoral contra sobrecargas em descidas e longões.",
    imageUrl: "/images/strength-lower.jpg",
    difficulty: "iniciante",
    equipment: "Cadeira extensora",
    keyCue: "Fase excêntrica lenta para proteção tendínea",
  },
  {
    id: "mesa-flexora",
    name: "Mesa Flexora",
    category: "inferiores",
    muscleGroup: "Isquiotibiais (posteriores de coxa)",
    sets: 3,
    reps: "12",
    restSeconds: 60,
    guidance:
      "Mantenha o quadril firme contra o banco sem arquear a lombar. Flexione os joelhos levando o rolo em direção aos glúteos e retorne com controle total.",
    runningBenefit:
      "Previne estiramentos de posteriores de coxa, especialmente em treinos intervalados e ritmos rápidos.",
    imageUrl: "/images/strength-lower.jpg",
    difficulty: "iniciante",
    equipment: "Mesa ou cadeira flexora",
    keyCue: "Não eleve o quadril ao puxar a carga",
  },
  {
    id: "stiff",
    name: "Stiff com Barra ou Halteres",
    category: "inferiores",
    muscleGroup: "Posteriores de coxa, glúteos e eretores da espinha",
    sets: 3,
    reps: "10",
    restSeconds: 75,
    guidance:
      "Joelhos levemente semiflexionados e coluna reta. Projete o quadril para trás deslizando os halteres próximos às pernas até sentir alongamento nos posteriores, depois contraia os glúteos para retornar.",
    runningBenefit:
      "Desenvolve a cadeia posterior, essencial para a economia de corrida e potência de passada.",
    imageUrl: "/images/strength-lower.jpg",
    difficulty: "intermediario",
    equipment: "Halteres ou barra",
    keyCue: "Movimento nasce na dobradiça do quadril",
  },
  {
    id: "elevacao-pelvica",
    name: "Elevação Pélvica (Hip Thrust)",
    category: "inferiores",
    muscleGroup: "Glúteo máximo e posteriores de coxa",
    sets: 3,
    reps: "12",
    restSeconds: 60,
    guidance:
      "Apoie as escápulas em um banco estável com pés firmes no solo. Eleve o quadril até alinhar ombros, quadril e joelhos, contraindo intensamente os glúteos por 1 segundo no topo.",
    runningBenefit:
      "Maximiza a extensão de quadril na corrida, reduzindo sobrecarga em isquiotibiais e lombar.",
    imageUrl: "/images/strength-lower.jpg",
    difficulty: "iniciante",
    equipment: "Banco + barra ou anilha",
    keyCue: "Queixo levemente recolhido, evite hiperextensão lombar",
  },
  {
    id: "afundo-passada",
    name: "Afundo e Passada",
    category: "inferiores",
    muscleGroup: "Quadríceps, glúteo médio, glúteo máximo e core",
    sets: 3,
    reps: "10 cada perna",
    restSeconds: 60,
    guidance:
      "Dê um passo firme à frente mantendo o tronco ereto. Flexione ambos os joelhos até próximo de 90° sem deixar o joelho da frente colapsar para dentro. Empurre o chão para voltar.",
    runningBenefit:
      "Reproduz a mecânica unilateral da corrida, corrigindo assimetrias de força entre as pernas.",
    imageUrl: "/images/strength-lower.jpg",
    difficulty: "iniciante",
    equipment: "Peso corporal ou halteres",
    keyCue: "Estabilidade pélvica e joelho alinhado",
  },
  {
    id: "panturrilhas",
    name: "Panturrilhas (Em Pé e Sentado)",
    category: "inferiores",
    muscleGroup: "Gastrocnêmio e sóleo",
    sets: 3,
    reps: "15–20",
    restSeconds: 45,
    guidance:
      "Suba na ponta dos pés com amplitude máxima, segure 1 segundo no alto e desça lentamente até alongar bem o tendão de Aquiles. Alterne variações com joelho estendido e flexionado.",
    runningBenefit:
      "Fundamental para absorção de impacto no tornozelo, prevenção de canelite e fascite plantar.",
    imageUrl: "/images/strength-lower.jpg",
    difficulty: "iniciante",
    equipment: "Step ou máquina de panturrilha",
    keyCue: "Amplitude completa sem balançar o corpo",
  },
  {
    id: "abdutores-adutores",
    name: "Abdutores e Adutores",
    category: "inferiores",
    muscleGroup: "Glúteo médio, tensor da fáscia lata e adutores",
    sets: 3,
    reps: "12–15",
    restSeconds: 45,
    guidance:
      "Realize a abertura (abdução) e fechamento (adução) na cadeira específica ou com mini band, mantendo o tronco estável e ritmo controlado em toda a amplitude.",
    runningBenefit:
      "Estabiliza a pelve durante o apoio unipodal, prevenindo síndrome da banda iliotibial e dores no joelho.",
    imageUrl: "/images/strength-lower.jpg",
    difficulty: "iniciante",
    equipment: "Cadeira abdutora/adutora ou mini band",
    keyCue: "Controle total na volta sem bater as placas",
  },

  // ===================== CORE E ESTABILIDADE =====================
  {
    id: "prancha",
    name: "Prancha Isométrica Frontal",
    category: "core",
    muscleGroup: "Transverso do abdômen, reto abdominal e ombros",
    sets: 3,
    reps: "35–50 seg",
    restSeconds: 45,
    guidance:
      "Antebraços apoiados sob os ombros, corpo alinhado da cabeça aos calcanhares. Contraia abdômen e glúteos mantendo respiração constante sem deixar o quadril cair.",
    runningBenefit:
      "Mantém a postura eficiente mesmo nos quilômetros finais de treinos longos e provas.",
    imageUrl: "/images/strength-core.jpg",
    difficulty: "iniciante",
    equipment: "Colchonete",
    keyCue: "Corpo em linha reta e respiração fluida",
  },
  {
    id: "prancha-lateral",
    name: "Prancha Lateral",
    category: "core",
    muscleGroup: "Oblíquos, quadrado lombar e glúteo médio",
    sets: 3,
    reps: "30–40 seg cada lado",
    restSeconds: 45,
    guidance:
      "Apoie o antebraço alinhado ao ombro e eleve o quadril formando uma linha reta lateral. Mantenha o peito aberto e evite girar o tronco para frente.",
    runningBenefit:
      "Evita queda lateral do quadril a cada passada, economizando energia mecânica.",
    imageUrl: "/images/strength-core.jpg",
    difficulty: "iniciante",
    equipment: "Colchonete",
    keyCue: "Quadril alto e ombro afastado da orelha",
  },
  {
    id: "abdominais",
    name: "Abdominais (Dead Bug / Supra Controlado)",
    category: "core",
    muscleGroup: "Reto abdominal e musculatura profunda do core",
    sets: 3,
    reps: "14–16",
    restSeconds: 45,
    guidance:
      "Deitado em decúbito dorsal, mantenha a lombar pressionada suavemente contra o colchonete. Execute extensões alternadas de braço e perna opostos (Dead Bug) ou flexão curta de tronco sem puxar o pescoço.",
    runningBenefit:
      "Melhora a transferência de força entre membros inferiores e superiores durante o ciclo da corrida.",
    imageUrl: "/images/strength-core.jpg",
    difficulty: "iniciante",
    equipment: "Colchonete",
    keyCue: "Lombar estável e controle respiratório",
  },
  {
    id: "estabilidade-quadril",
    name: "Estabilidade de Quadril (Clamshell e Ponte Unilateral)",
    category: "core",
    muscleGroup: "Glúteo médio, rotadores externos e pelve",
    sets: 3,
    reps: "12 cada lado",
    restSeconds: 45,
    guidance:
      "Com mini band acima dos joelhos, execute abertura lateral de joelho deitado de lado (Clamshell) sem rodar o quadril, seguido de elevação pélvica com uma perna estendida.",
    runningBenefit:
      "Corrige valgo dinâmico de joelho e reduz significativamente o risco de lesões por sobrecarga.",
    imageUrl: "/images/strength-core.jpg",
    difficulty: "iniciante",
    equipment: "Mini band + colchonete",
    keyCue: "Pelve nivelada durante toda a execução",
  },
  {
    id: "equilibrio-unilateral",
    name: "Equilíbrio Unilateral (Apoio Unipodal + Avião)",
    category: "core",
    muscleGroup: "Tornozelo, glúteo médio, posteriores e propriocepção",
    sets: 3,
    reps: "8–10 cada perna",
    restSeconds: 45,
    guidance:
      "Em apoio em um só pé com joelho levemente flexionado, incline o tronco à frente enquanto estende a outra perna atrás formando um 'T' (stiff unilateral). Retorne mantendo o equilíbrio.",
    runningBenefit:
      "Aprimora propriocepção de tornozelo e joelho, aumentando a segurança em pisos irregulares e curvas.",
    imageUrl: "/images/strength-core.jpg",
    difficulty: "intermediario",
    equipment: "Peso corporal ou halter leve",
    keyCue: "Foco visual fixo e quadril paralelo ao chão",
  },

  // ===================== MEMBROS SUPERIORES =====================
  {
    id: "supino",
    name: "Supino Reto com Halteres ou Barra",
    category: "superiores",
    muscleGroup: "Peitoral maior, deltoide anterior e tríceps",
    sets: 3,
    reps: "10–12",
    restSeconds: 60,
    guidance:
      "Escápulas estabilizadas no banco, pés firmes no solo. Desça os halteres na linha média do peitoral com cotovelos a ~45° do tronco e empurre de volta com controle.",
    runningBenefit:
      "Equilibra a musculatura anterior do tronco e auxilia na mecânica respiratória e postura ereta.",
    imageUrl: "/images/strength-upper.jpg",
    difficulty: "iniciante",
    equipment: "Banco reto + halteres ou barra",
    keyCue: "Cotovelos a 45°, sem perder estabilidade escapular",
  },
  {
    id: "remada",
    name: "Remada Curvada ou Baixa",
    category: "superiores",
    muscleGroup: "Dorsal, romboides, trapézio médio e bíceps",
    sets: 3,
    reps: "10–12",
    restSeconds: 60,
    guidance:
      "Mantenha a coluna alinhada e puxe o peso em direção ao umbigo fechando as escápulas atrás. Evite dar impulsos com a lombar e controle o retorno.",
    runningBenefit:
      "Fortalece as costas para evitar ombros caídos e fechamento torácico durante corridas longas.",
    imageUrl: "/images/strength-upper.jpg",
    difficulty: "iniciante",
    equipment: "Polia baixa ou halteres",
    keyCue: "Inicie a puxada fechando as escápulas",
  },
  {
    id: "puxada",
    name: "Puxada Frontal na Polia",
    category: "superiores",
    muscleGroup: "Latíssimo do dorso, bíceps e estabilizadores escapulares",
    sets: 3,
    reps: "10–12",
    restSeconds: 60,
    guidance:
      "Segure a barra um pouco além da largura dos ombros, estufe levemente o peito e puxe a barra em direção à parte superior do peitoral, mantendo o tronco estável.",
    runningBenefit:
      "Melhora o alinhamento da cintura escapular e a coordenação do balanço dos braços.",
    imageUrl: "/images/strength-upper.jpg",
    difficulty: "iniciante",
    equipment: "Polia alta (Pulldown)",
    keyCue: "Puxe com os cotovelos para baixo e para trás",
  },
  {
    id: "desenvolvimento-ombros",
    name: "Desenvolvimento de Ombros",
    category: "superiores",
    muscleGroup: "Deltoides (anterior e médio) e tríceps",
    sets: 3,
    reps: "10–12",
    restSeconds: 60,
    guidance:
      "Sentado ou em pé com core firme, eleve os halteres acima da cabeça sem arquear a lombar. Desça controladamente até a altura das orelhas.",
    runningBenefit:
      "Aumenta a resistência dos ombros para sustentar a cadência dos braços sem tensão cervical.",
    imageUrl: "/images/strength-upper.jpg",
    difficulty: "iniciante",
    equipment: "Halteres ou máquina",
    keyCue: "Abdômen contraído para proteger a lombar",
  },
  {
    id: "biceps",
    name: "Rosca Bíceps com Halteres",
    category: "superiores",
    muscleGroup: "Bíceps braquial e braquiorradial",
    sets: 3,
    reps: "12",
    restSeconds: 45,
    guidance:
      "Cotovelos junto ao tronco, flexione os antebraços levando os halteres em direção aos ombros sem balançar as costas. Retorne estendendo com controle.",
    runningBenefit:
      "Mantém o ângulo de ~90° nos cotovelos estável durante o balanço vigoroso em sprints e subidas.",
    imageUrl: "/images/strength-upper.jpg",
    difficulty: "iniciante",
    equipment: "Halteres",
    keyCue: "Cotovelos fixos ao lado do corpo",
  },
  {
    id: "triceps",
    name: "Tríceps Corda na Polia ou Banco",
    category: "superiores",
    muscleGroup: "Tríceps braquial",
    sets: 3,
    reps: "12",
    restSeconds: 45,
    guidance:
      "Com cotovelos fixos ao lado do tronco, estenda completamente os antebraços afastando as pontas da corda no final do movimento e retorne devagar.",
    runningBenefit:
      "Auxilia na extensão do braço para trás na corrida, impulsionando a coordenação cruzada.",
    imageUrl: "/images/strength-upper.jpg",
    difficulty: "iniciante",
    equipment: "Polia alta com corda",
    keyCue: "Apenas os antebraços se movem",
  },
];

export interface StrengthRoutineTemplate {
  code: string;
  title: string;
  focus: string;
  durationMin: number;
  exercises: StrengthExercisePrescription[];
  coachObjective: string;
  executionGuidance: string;
}

function getByIds(
  ids: string[],
  phase: "base" | "desenvolvimento" | "consolidacao",
  experienceLevel: string,
  isDeload: boolean
): StrengthExercisePrescription[] {
  const setsMultiplier = isDeload ? -1 : phase === "desenvolvimento" && experienceLevel === "avancado" ? 1 : 0;

  return ids
    .map((id) => STRENGTH_EXERCISE_CATALOG.find((e) => e.id === id))
    .filter((e): e is StrengthExerciseCatalogItem => Boolean(e))
    .map((ex) => {
      const baseSets = ex.sets;
      const adjustedSets = Math.max(2, Math.min(4, baseSets + setsMultiplier));
      let reps = ex.reps;
      if (phase === "base" && !reps.includes("seg")) {
        reps = reps.includes("cada") ? "12 cada" : "12–15";
      } else if (phase === "desenvolvimento" && !reps.includes("seg")) {
        reps = reps.includes("cada") ? "10 cada" : "8–12";
      } else if (phase === "consolidacao" && !reps.includes("seg")) {
        reps = reps.includes("cada") ? "8–10 cada" : "8–10";
      }

      return {
        id: ex.id,
        name: ex.name,
        category: ex.category,
        muscleGroup: ex.muscleGroup,
        sets: adjustedSets,
        reps,
        restSeconds: ex.restSeconds,
        guidance: ex.guidance,
        runningBenefit: ex.runningBenefit,
        imageUrl: ex.imageUrl,
        alternatives: ({
          "agachamento": ["Agachamento com halteres", "Agachamento livre com peso corporal"],
          "leg-press": ["Agachamento goblet com halter", "Agachamento livre"],
          "cadeira-extensora": ["Agachamento espanhol com faixa", "Step-up em banco baixo"],
          "mesa-flexora": ["Flexão de joelhos com bola suíça", "Ponte de posterior deslizando os pés em toalha"],
          "stiff": ["Stiff com halteres", "Bom dia com elástico"],
          "elevacao-pelvica": ["Ponte de glúteos no solo", "Ponte unilateral"],
          "afundo-passada": ["Afundo com peso corporal", "Step-up em banco baixo"],
          "panturrilhas": ["Elevação de panturrilha em degrau", "Elevação unilateral com apoio"],
          "abdutores-adutores": ["Abdução lateral de quadril deitado", "Caminhada lateral com miniband"],
          "supino": ["Flexão de braços", "Supino com halteres"],
          "remada": ["Remada curvada com halteres", "Remada unilateral com halter"],
          "puxada": ["Pullover com halter", "Remada com elástico preso em ponto firme"],
          "desenvolvimento-ombros": ["Desenvolvimento com halteres", "Elevação lateral com halteres"],
          "biceps": ["Rosca direta com halteres", "Rosca com elástico"],
          "triceps": ["Tríceps testa com halter", "Extensão de tríceps com elástico"],
          "prancha": ["Prancha com joelhos apoiados", "Dead bug"],
          "prancha-lateral": ["Prancha lateral com joelhos apoiados", "Abdução lateral de quadril"],
          "abdominais": ["Dead bug", "Bird dog"],
          "estabilidade-quadril": ["Clamshell sem miniband", "Ponte unilateral"],
          "equilibrio-unilateral": ["Apoio unipodal no chão", "Avião unilateral sem carga"],
        } as Record<string, string[]>)[ex.id] ?? ["Use halteres ou peso corporal para reproduzir o mesmo padrão de movimento."],
      };
    });
}

export function getStrengthSessionForSlot(
  slotIndex: number,
  strengthDaysPerWeek: number,
  phase: "base" | "desenvolvimento" | "consolidacao",
  experienceLevel: string,
  isDeload: boolean
): StrengthRoutineTemplate {
  const phaseLabel =
    phase === "base"
      ? "Resistência Muscular & Adaptação"
      : phase === "desenvolvimento"
      ? "Força Específica & Estabilidade"
      : "Manutenção de Força & Prevenção";

  if (strengthDaysPerWeek <= 2) {
    // 2x/semana: Full Body A & Full Body B cobrindo todos os grupos essenciais
    if (slotIndex % 2 === 0) {
      return {
        code: "Força A",
        title: `Musculação A — Inferiores + Core + Empurrar`,
        focus: phaseLabel,
        durationMin: isDeload ? 35 : 45,
        exercises: getByIds(
          [
            "agachamento",
            "stiff",
            "afundo-passada",
            "panturrilhas",
            "supino",
            "desenvolvimento-ombros",
            "prancha",
            "estabilidade-quadril",
          ],
          phase,
          experienceLevel,
          isDeload
        ),
        coachObjective:
          "Desenvolver força de membros inferiores, estabilidade pélvica e sustentação postural sem gerar fadiga excessiva para as corridas principais.",
        executionGuidance:
          "Mantenha 2 repetições de reserva (RIR 2) — nunca vá até a falha muscular em dias próximos a treinos intensos de corrida. Foque na técnica limpa.",
      };
    }
    return {
      code: "Força B",
      title: `Musculação B — Posterior + Puxar + Equilíbrio`,
      focus: phaseLabel,
      durationMin: isDeload ? 35 : 45,
      exercises: getByIds(
        [
          "leg-press",
          "elevacao-pelvica",
          "mesa-flexora",
          "cadeira-extensora",
          "abdutores-adutores",
          "remada",
          "puxada",
          "prancha-lateral",
          "equilibrio-unilateral",
        ],
        phase,
        experienceLevel,
        isDeload
      ),
      coachObjective:
        "Reforçar glúteos, posteriores e musculatura dorsal para proteger joelhos e otimizar a economia de passada.",
      executionGuidance:
        "Execute a fase excêntrica de forma controlada (2 segundos) e respeite os intervalos de descanso indicados.",
    };
  }

  if (strengthDaysPerWeek === 3) {
    const mod = slotIndex % 3;
    if (mod === 0) {
      return {
        code: "Força A",
        title: "Musculação A — Membros Inferiores (Base & Propulsão)",
        focus: phaseLabel,
        durationMin: isDeload ? 35 : 45,
        exercises: getByIds(
          [
            "agachamento",
            "leg-press",
            "cadeira-extensora",
            "elevacao-pelvica",
            "panturrilhas",
            "prancha",
          ],
          phase,
          experienceLevel,
          isDeload
        ),
        coachObjective:
          "Construir potência de impulsão e resistência muscular em quadríceps, glúteos e panturrilhas.",
        executionGuidance:
          "Priorize qualidade de movimento e alinhamento de joelhos. Evite fadiga máxima antes de treinos intervalados.",
      };
    }
    if (mod === 1) {
      return {
        code: "Força B",
        title: "Musculação B — Membros Superiores + Core Postural",
        focus: phaseLabel,
        durationMin: isDeload ? 30 : 40,
        exercises: getByIds(
          [
            "supino",
            "remada",
            "puxada",
            "desenvolvimento-ombros",
            "biceps",
            "triceps",
            "abdominais",
            "prancha-lateral",
          ],
          phase,
          experienceLevel,
          isDeload
        ),
        coachObjective:
          "Fortalecer cintura escapular, braços e core para manter postura eficiente e balanço coordenado dos braços.",
        executionGuidance:
          "Sessão complementar ideal entre dias de corrida para permitir recuperação ativa das pernas.",
      };
    }
    return {
      code: "Força C",
      title: "Musculação C — Posterior, Unilateral & Prevenção",
      focus: phaseLabel,
      durationMin: isDeload ? 35 : 45,
      exercises: getByIds(
        [
          "stiff",
          "mesa-flexora",
          "afundo-passada",
          "abdutores-adutores",
          "estabilidade-quadril",
          "equilibrio-unilateral",
          "panturrilhas",
        ],
        phase,
        experienceLevel,
        isDeload
      ),
      coachObjective:
        "Corrigir assimetrias unilaterais, blindar posteriores de coxa e estabilizar quadril e tornozelos.",
      executionGuidance:
        "Mantenha atenção redobrada à estabilidade pélvica nos exercícios unilaterais.",
    };
  }

  // 4x/semana: Divisão inteligente A/B/C/D protegendo recuperação da corrida
  const mod = slotIndex % 4;
  if (mod === 0) {
    return {
      code: "Força A",
      title: "Musculação A — Inferiores (Força Anterior & Glúteo)",
      focus: phaseLabel,
      durationMin: isDeload ? 35 : 45,
      exercises: getByIds(
        ["agachamento", "leg-press", "cadeira-extensora", "elevacao-pelvica", "panturrilhas"],
        phase,
        experienceLevel,
        isDeload
      ),
      coachObjective: "Força máxima relativa de quadríceps e glúteos para absorção de impacto.",
      executionGuidance: "Cargas moderadas a firmes com controle técnico total (RIR 2).",
    };
  }
  if (mod === 1) {
    return {
      code: "Força B",
      title: "Musculação B — Superiores (Empurrar & Puxar)",
      focus: phaseLabel,
      durationMin: isDeload ? 30 : 40,
      exercises: getByIds(
        ["supino", "remada", "puxada", "desenvolvimento-ombros", "biceps", "triceps"],
        phase,
        experienceLevel,
        isDeload
      ),
      coachObjective: "Equilíbrio muscular completo de tronco e braços sem sobrecarregar as pernas.",
      executionGuidance: "Cadência fluida e foco em postura escapular aberta.",
    };
  }
  if (mod === 2) {
    return {
      code: "Força C",
      title: "Musculação C — Cadeia Posterior & Unilaterais",
      focus: phaseLabel,
      durationMin: isDeload ? 35 : 45,
      exercises: getByIds(
        ["stiff", "mesa-flexora", "afundo-passada", "abdutores-adutores", "panturrilhas"],
        phase,
        experienceLevel,
        isDeload
      ),
      coachObjective: "Proteção de isquiotibiais e fortalecimento unilateral específico para corrida.",
      executionGuidance: "Não comprometa a técnica por carga. Mantenha o quadril estável.",
    };
  }
  return {
    code: "Força D",
    title: "Musculação D — Core, Estabilidade & Propriocepção",
    focus: phaseLabel,
    durationMin: 30,
    exercises: getByIds(
      ["prancha", "prancha-lateral", "abdominais", "estabilidade-quadril", "equilibrio-unilateral"],
      phase,
      experienceLevel,
      isDeload
    ),
    coachObjective: "Sessão leve de estabilidade central, quadril e prevenção de lesões.",
    executionGuidance: "Excelente estímulo neuromuscular de baixo impacto articular.",
  };
}
