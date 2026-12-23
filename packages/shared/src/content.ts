import type { MuralData, QuestData } from './types.js';

export const MURALS: readonly MuralData[] = [
  {
    id: 'mural_tamar',
    areaName: 'Base do Projeto TAMAR',
    title: 'Projeto TAMAR em Guriri (desde 1988)',
    summary:
      'A base avançada do TAMAR em Guriri foi implantada em 1988 e hoje é gerida pelo ICMBio. Ela monitora cerca de 53 km de litoral entre Urussuquara e Conceição da Barra.',
    facts: [
      'A principal espécie com desova em Guriri é a tartaruga-cabeçuda (Caretta caretta).',
      'O litoral norte capixaba também é uma das poucas áreas regulares de desova da tartaruga-de-couro (Dermochelys coriacea), a maior do mundo.',
      'À noite, luzes brancas fortes e som alto na praia desorientam os filhotes e estressam as fêmeas.',
    ],
    quiz: [
      {
        id: 'q_tamar_1',
        question: 'Em que ano foi implantada a base avançada do Projeto TAMAR em Guriri?',
        options: ['1975', '1988', '2002'],
        correctIndex: 1,
        explanation: 'A base avançada do TAMAR em Guriri foi criada em 1988 e protege cerca de 53 km de litoral.',
      },
      {
        id: 'q_tamar_2',
        question: 'O que devemos evitar na praia à noite na época de desova?',
        options: ['Luzes fortes e som alto', 'Caminhar devagar pelas passarelas', 'Usar iluminação âmbar segura'],
        correctIndex: 0,
        explanation: 'Luzes brancas intensas e barulho alto atrapalham as fêmeas e confundem o caminho dos filhotes até o mar.',
      },
    ],
    xpReward: 45,
  },
  {
    id: 'mural_restinga',
    areaName: 'Restinga e Bosque da Praia',
    title: 'A Restinga e o Coqueiro de Guriri',
    summary:
      'Toda a orla da Ilha de Guriri é protegida por uma faixa de restinga cheia de coqueirinhos baixos chamados guriri (Allagoptera arenaria), que dão nome à ilha.',
    facts: [
      'Na tradição indígena, "guriri" significa coco pequeno — referência às palmeiras anãs nativas das dunas.',
      'As raízes da restinga seguram a areia das dunas e protegem a ilha contra a erosão do mar.',
      'No Bosque da Praia (Guriri Sul), as casuarinas oferecem sombra natural e abrigam famílias.',
    ],
    quiz: [
      {
        id: 'q_restinga_1',
        question: 'Por que devemos atravessar a restinga apenas pelas passarelas de madeira?',
        options: [
          'Para não pisotear e destruir as plantas que seguram a areia',
          'Porque a areia da passarela é mais quente',
          'Porque não existem tartarugas no mar',
        ],
        correctIndex: 0,
        explanation: 'A restinga segura as dunas contra a erosão e abriga pequenos animais e ninhos na costa.',
      },
    ],
    xpReward: 35,
  },
  {
    id: 'mural_igrejinha',
    areaName: 'Igrejinha de Guriri (Sul do Centro)',
    title: 'Capela Nossa Senhora dos Navegantes',
    summary:
      'Localizada ao sul do eixo central da orla (Ponto 1 Sul), a Igrejinha de Guriri foi construída em 1975 pelas famílias Bonomo e Cordeiro.',
    facts: [
      'Em sua origem em 1975, a capela era dedicada a Iemanjá, protetora dos pescadores e do mar.',
      'Em 2002, foi restaurada pela comunidade e rededicada a Nossa Senhora dos Navegantes, e passou por nova reforma no fim de 2024.',
      'Todos os dias às 18h, o sino da igrejinha toca para a comunidade.',
    ],
    quiz: [
      {
        id: 'q_igreja_1',
        question: 'Em que ano a Igrejinha de Guriri foi construída na orla?',
        options: ['1914', '1975', '2017'],
        correctIndex: 1,
        explanation: 'Ela foi erguida em 1975 pelas famílias Bonomo e Cordeiro e revitalizada em 2002 e 2024.',
      },
    ],
    xpReward: 35,
  },
  {
    id: 'mural_orla',
    areaName: 'Orla Central e Totem Eu Amo Guriri',
    title: 'Calçadão, Totem e Pórtico',
    summary:
      'O antigo pórtico azul "Porta de Guriri" recebe os visitantes antes da ponte sobre o Rio Mariricu. Na orla, o calçadão chevron conecta o totem "Eu Amo Guriri" e o Guriri Beach.',
    facts: [
      'Cada lixo jogado no calçadão pode ser levado pelo vento para a restinga e para o oceano.',
      'Sacolas plásticas no mar parecem águas-vivas e podem ser engolidas por engano pelas tartarugas marinhas.',
      'Separar plásticos, latas, papéis e vidros nas lixeiras corretas ajuda a manter Guriri limpa o ano inteiro.',
    ],
    quiz: [
      {
        id: 'q_orla_1',
        question: 'Por que uma sacola plástica no mar é tão perigosa para as tartarugas?',
        options: [
          'Porque parece uma água-viva e pode ser engolida',
          'Porque ajuda a água a ficar mais limpa',
          'Porque serve de ninho na areia',
        ],
        correctIndex: 0,
        explanation: 'Tartarugas marinhas se alimentam de águas-vivas e muitas vezes confundem sacolas plásticas flutuando com comida.',
      },
    ],
    xpReward: 35,
  },
  {
    id: 'mural_farol',
    areaName: 'Farol São Mateus e Meleiras (Norte)',
    title: 'Farol São Mateus e a Foz Norte',
    summary:
      'No extremo norte da ilha, próximo à vila fluvial de Meleiras e à foz do Rio São Mateus (Cricaré), fica o Farol São Mateus, orientando navegadores na costa capixaba.',
    facts: [
      'O antigo farol metálico de São Mateus foi instalado em 1914 e substituído pela torre moderna mantida pela Marinha do Brasil.',
      'Em Meleiras, a pesca artesanal e os passeios de barco fazem parte da cultura tradicional da região.',
    ],
    quiz: [
      {
        id: 'q_farol_1',
        question: 'Qual é a principal função do Farol São Mateus na ponta norte?',
        options: ['Orientar embarcações com segurança no mar', 'Esquentar a areia da praia', 'Afastar as tartarugas da ilha'],
        correctIndex: 0,
        explanation: 'O farol sinaliza a costa e a entrada da barra para ajudar navegadores e pescadores.',
      },
    ],
    xpReward: 40,
  },
  {
    id: 'mural_casa_invertida',
    areaName: 'Casa de Cabeça pra Baixo (Guriri Sul)',
    title: 'A Curiosa Casa de Cabeça pra Baixo',
    summary:
      'Situada no Loteamento Mar Aberto em Guriri Sul (entre o Ponto dos Pescadores e o Bosque da Praia), a casa começou a ser construída em janeiro de 2017 por Valdevino Miguel da Silva.',
    facts: [
      'O pedreiro aposentado teve a ideia para se exercitar após recomendação médica contra hipertensão.',
      'O telhado, a chaminé e a caixa d’água azul ficam apoiados no chão, e os móveis lá dentro são invertidos.',
    ],
    quiz: [
      {
        id: 'q_casa_1',
        question: 'Por que Valdevino decidiu construir a Casa de Cabeça pra Baixo em 2017?',
        options: ['Para se exercitar de forma divertida após recomendação médica', 'Porque a casa caiu com o vento', 'Para morar debaixo da areia'],
        correctIndex: 0,
        explanation: 'Ele recusou caminhadas comuns e transformou o exercício diário nessa atração famosa de Guriri.',
      },
    ],
    xpReward: 35,
  },
  {
    id: 'mural_barra_nova',
    areaName: 'Barra Nova (Extremo Sul)',
    title: 'Encontro do Rio Mariricu com o Mar',
    summary:
      'No extremo sul da ilha (oposto ao Farol São Mateus), o canal aberto em 1866 deu origem à Ilha de Guriri. Ali, o Rio Mariricu encontra o mar formando uma ilhazinha de areia.',
    facts: [
      'As águas âmbar do Rio Mariricu vêm dos manguezais e se misturam ao azul-turquesa do Oceano Atlântico.',
      'Os manguezais são berçários naturais de peixes, caranguejos e mariscos — precisam permanecer sempre limpos.',
    ],
    quiz: [
      {
        id: 'q_barra_1',
        question: 'O que aconteceu em 1866 na região de Barra Nova?',
        options: [
          'A abertura do canal isolou a área e deu origem à Ilha de Guriri',
          'O Farol São Mateus foi construído ali no sul',
          'O Projeto TAMAR foi inaugurado em Barra Nova',
        ],
        correctIndex: 0,
        explanation: 'A abertura do canal em 1866 separou a faixa costeira do continente, originando a maior ilha do Espírito Santo.',
      },
    ],
    xpReward: 45,
  },
];

export const QUESTS: readonly QuestData[] = [
  {
    id: 'quest_tamar_welcome',
    title: 'Primeiro Turno no TAMAR',
    type: 'Principal',
    areaName: 'Base do Projeto TAMAR',
    description: 'Leia o mural da Base do Projeto TAMAR e responda ao quiz sobre as tartarugas marinhas.',
    targetCount: 1,
    xpReward: 80,
  },
  {
    id: 'quest_clean_beach',
    title: 'Patrulha da Praia Limpa',
    type: 'Diária',
    areaName: 'Praia e Restinga',
    description: 'Recolha pelo menos 5 resíduos espalhados pela praia ou calçadão e recicle na lixeira seletiva.',
    targetCount: 5,
    xpReward: 100,
  },
  {
    id: 'quest_silence_shore',
    title: 'Silêncio para a Vida Marinha',
    type: 'Principal',
    areaName: 'Orla de Guriri',
    description: 'Converse com o DJ Poluidor perto da praia para desligar a caixa de som alta e recolher o lixo.',
    targetCount: 1,
    xpReward: 120,
  },
];
