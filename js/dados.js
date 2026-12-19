/* ============================================================
   DADOS — perguntas do quiz e catálogos. Edite à vontade.
   A lógica que escolhe as cartas está em js/logica.js.
   ============================================================ */

/* ---------- ÁREAS (pergunta 1) ----------
   abertura: começo da frase do resultado ("Você é de tráfego pago e ...").
   cats / catsApoio: categorias do catálogo de competências (js/catalogo-competencias.js)
   que mais combinam com a área (principal e de apoio). */
window.AREAS = [
  { id: "marketing", rotulo: "Marketing / growth", abertura: "Você é de marketing", cats: ["mkt"], catsApoio: ["copy", "dados", "auto", "seo", "ads"] },
  { id: "publicidade", rotulo: "Publicidade e propaganda", abertura: "Você é de publicidade", cats: ["mkt", "design"], catsApoio: ["copy", "video_cod", "imagem_ia", "ads"] },
  { id: "social", rotulo: "Social media / conteúdo", abertura: "Você é de social media", cats: ["social"], catsApoio: ["copy", "video_ed", "design", "mkt"] },
  { id: "copy", rotulo: "Copywriting / redação", abertura: "Você é de copy", cats: ["copy"], catsApoio: ["mkt", "seo", "social"] },
  { id: "trafego", rotulo: "Tráfego pago / mídia", abertura: "Você é de tráfego pago", cats: ["ads"], catsApoio: ["dados", "mkt", "copy", "web"] },
  { id: "seo", rotulo: "SEO", abertura: "Você é de SEO", cats: ["seo"], catsApoio: ["copy", "dados", "web"] },
  { id: "crm", rotulo: "CRM / e-mail / automação", abertura: "Você é de CRM", cats: ["crm"], catsApoio: ["auto", "dados", "copy"] },
  { id: "dados", rotulo: "Dados / analytics", abertura: "Você é de dados de marketing", cats: ["dados"], catsApoio: ["auto", "ads", "seo"] },
  { id: "design", rotulo: "Design / direção de arte", abertura: "Você é de design", cats: ["design"], catsApoio: ["imagem_ia", "web", "video_cod"] },
  { id: "audiovisual", rotulo: "Audiovisual / edição de vídeo", abertura: "Você é do audiovisual", cats: ["video_ed"], catsApoio: ["video_cod", "imagem_ia", "social"] },
  { id: "video_ia", rotulo: "Vídeo e imagem com IA", abertura: "Você trabalha com vídeo e imagem com IA", cats: ["imagem_ia"], catsApoio: ["video_ed", "video_cod", "design"] },
  { id: "video_codigo", rotulo: "Motion / vídeo por código", abertura: "Você trabalha com motion e vídeo por código", cats: ["video_cod"], catsApoio: ["video_ed", "design", "web"] },
  { id: "web", rotulo: "Sites / landing pages", abertura: "Você cria sites e landing pages", cats: ["web"], catsApoio: ["design", "seo", "copy"] },
  { id: "ecommerce", rotulo: "E-commerce", abertura: "Você é de e-commerce", cats: ["ecom"], catsApoio: ["ads", "crm", "seo", "mkt"] },
  { id: "outro", rotulo: "Outra área do marketing", abertura: "", cats: ["mkt"], catsApoio: ["copy", "social", "auto"] },
  // --- a partir daqui: os outros nichos da pergunta 1 (não aparecem como especialidade de marketing) ---
  { id: "vendas", rotulo: "Vendas e atendimento", abertura: "Você é de vendas e atendimento", cats: ["vendas"], catsApoio: ["crm", "copy", "dados", "auto"], nicho: true },
  { id: "tecnologia", rotulo: "Tecnologia e dados", abertura: "Você é de tecnologia", cats: ["ti"], catsApoio: ["dados", "auto", "web"], nicho: true },
  { id: "admfin", rotulo: "Administração e finanças", abertura: "Você é de administração e finanças", cats: ["fin"], catsApoio: ["dados", "auto"], nicho: true },
  { id: "rh", rotulo: "RH e gestão de pessoas", abertura: "Você é de RH", cats: ["rh"], catsApoio: ["dados", "auto", "copy"], nicho: true },
  { id: "educacao", rotulo: "Educação", abertura: "Você é da educação", cats: ["edu"], catsApoio: ["copy", "design", "video_ed"], nicho: true },
  { id: "saude", rotulo: "Saúde", abertura: "Você é da saúde", cats: ["saude"], catsApoio: ["dados", "auto"], nicho: true },
  { id: "direito", rotulo: "Direito", abertura: "Você é do direito", cats: ["juridico"], catsApoio: ["copy", "auto", "dados"], nicho: true },
  { id: "engenharia", rotulo: "Engenharia e indústria", abertura: "Você é de engenharia", cats: ["eng"], catsApoio: ["dados", "auto", "ti"], nicho: true },
  { id: "geral", rotulo: "Outra área", abertura: "", cats: ["auto"], catsApoio: ["copy", "dados"], nicho: true }
];

/* ---------- NICHOS (pergunta 1) ----------
   define.areas: as áreas (ids de AREAS) que o nicho ativa no resultado. A primeira é a principal.
   Marketing deixa vazio: a pessoa escolhe a especialidade logo abaixo (opcional).
   reacao: o que o Merlin responde quando a pessoa escolhe. */
window.NICHOS = [
  { id: "marketing", rotulo: "Marketing e comunicação", define: { areas: [] }, reacao: "Boa. Marketing é onde mais tem certificado de IA." },
  { id: "vendas", rotulo: "Vendas e atendimento", define: { areas: ["vendas"] }, reacao: "Boa. Tem certificado de IA feito pra vendas." },
  { id: "tecnologia", rotulo: "Tecnologia e dados", define: { areas: ["tecnologia"] }, reacao: "Boa. Aqui a IA já aparece como requisito de vaga." },
  { id: "admfin", rotulo: "Administração e finanças", define: { areas: ["admfin"] }, reacao: "Boa. Planilha e relatório são onde a IA mais ajuda." },
  { id: "rh", rotulo: "RH e gestão de pessoas", define: { areas: ["rh"] }, reacao: "Boa. Tem trilha de IA pensada pra RH." },
  { id: "criativo", rotulo: "Design e audiovisual", define: { areas: ["design", "audiovisual", "video_ia"] }, reacao: "Boa. Tem muita ferramenta de IA pra quem cria." },
  { id: "educacao", rotulo: "Educação", define: { areas: ["educacao"] }, reacao: "Boa. Tem certificado de IA feito pra quem ensina." },
  { id: "saude", rotulo: "Saúde", define: { areas: ["saude"] }, reacao: "Boa. Na saúde, IA pede cuidado, e tem curso sério pra isso." },
  { id: "direito", rotulo: "Direito", define: { areas: ["direito"] }, reacao: "Boa. No direito, usar IA com critério já pesa." },
  { id: "engenharia", rotulo: "Engenharia e indústria", define: { areas: ["engenharia"] }, reacao: "Boa. Tem trilha de IA pra quem projeta e opera." },
  { id: "geral", rotulo: "Outra área", define: { areas: ["geral"] }, reacao: "Boa. Vou montar pelo que serve pra qualquer área." }
];

/* ---------- FORÇAS (pergunta 4) ----------
   bem: "Você é de vendas e [vende bem]."
   comIA: "você mostra que [vende melhor com IA]."
   nome: usado em "Sua força é [negociação]". */
window.FORCAS = [
  { id: "comunicacao", rotulo: "Comunicação", nome: "comunicação", bem: "se comunica bem", comIA: "se comunica melhor com IA" },
  { id: "organizacao", rotulo: "Organização", nome: "organização", bem: "organiza bem", comIA: "organiza melhor com IA" },
  { id: "numeros", rotulo: "Análise de números", nome: "análise de números", bem: "analisa bem", comIA: "analisa melhor com IA" },
  { id: "criatividade", rotulo: "Criatividade", nome: "criatividade", bem: "cria bem", comIA: "cria melhor com IA" },
  { id: "problemas", rotulo: "Resolver problemas", nome: "resolver problemas", bem: "resolve bem", comIA: "resolve melhor com IA" },
  { id: "lideranca", rotulo: "Liderar pessoas", nome: "liderança", bem: "lidera bem", comIA: "lidera melhor com IA" },
  { id: "vendas", rotulo: "Vender / negociar", nome: "negociação", bem: "vende bem", comIA: "vende melhor com IA" },
  { id: "aprender", rotulo: "Aprender rápido", nome: "aprender rápido", bem: "aprende rápido", comIA: "aprende ainda mais rápido com IA" }
];

/* ---------- PERGUNTAS ----------
   fala: o que o Merlin diz no balão.
   grupos: blocos de opções.
     tipo "unica" (1 clique, avança sozinho) ou "multi" (até `max`; sem max = quantas quiser).
     escala: true = nota de 0 a 10 (use `extremos` pra legendar 0 e 10).
     exclusiva: true na opção = marcar ela desmarca as outras ("Nenhum ainda").
   campo: texto livre. `mostrarSe` = só aparece quando aquela opção está marcada.
   descricao (na opção): linha menor de apoio dentro do botão.
   reacao (na opção) / reacaoBaixa / reacaoAlta / reacaoPadrao: resposta do Merlin ao clique.
   A `chave` de cada grupo/campo vira o nome da coluna na planilha de leads. */
function escala(chave) {
  var ops = [];
  for (var i = 0; i <= 10; i++) ops.push({ id: String(i), rotulo: String(i) });
  return { chave: chave, tipo: "unica", escala: true, opcoes: ops };
}

window.PERGUNTAS = [
  {
    id: "area",
    fala: "Vamos começar pelo básico.",
    titulo: "Qual é a sua área?",
    grupos: [
      { chave: "nicho", tipo: "unica", opcoes: window.NICHOS },
      { chave: "areas", tipo: "multi", max: 2, opcional: true, padrao: ["marketing"], mostrarSe: { chave: "nicho", valor: "marketing" },
        rotulo: "Qual é a sua especialidade?", ajuda: "Opcional. Marque até 2 e toque em Continuar.",
        opcoes: window.AREAS.filter(function (a) { return !a.nicho; }).map(function (a) { return { id: a.id, rotulo: a.rotulo }; }) }
    ],
    campo: { chave: "areaOutro", rotulo: "Qual é a sua área?", placeholder: "Ex.: turismo, logística, agro", mostrarSe: "geral", opcional: true },
    reacaoPadrao: "Boa. Tem vaga pedindo IA nessa área."
  },
  {
    id: "situacao",
    fala: "Isso muda o que vale a pena tirar primeiro.",
    titulo: "Em que situação você está?",
    ajuda: "Pode marcar até 2.",
    grupos: [{ chave: "situacao", tipo: "multi", max: 2, opcoes: [
      { id: "crescer", rotulo: "Empregado, querendo crescer", descricao: "Quero promoção, aumento ou uma vaga melhor." },
      { id: "recolocacao", rotulo: "Buscando recolocação", descricao: "Estou sem trabalho e me candidatando." },
      { id: "mudar", rotulo: "Mudando de área", descricao: "Venho de outra área ou quero trocar de função." },
      { id: "primeiro", rotulo: "Primeiro emprego", descricao: "Busco estágio ou a primeira vaga na área." },
      { id: "freela", rotulo: "Freelancer ou autônomo", descricao: "Atendo meus próprios clientes." }
    ] }],
    reacaoPadrao: "Entendi. Vamos no que pesa mais pra você."
  },
  {
    id: "empresa",
    fala: "Pra eu entender o seu cenário.",
    titulo: "Onde você trabalha ou trabalhou por mais tempo?",
    grupos: [{ chave: "empresa", tipo: "unica", opcoes: [
      { id: "agencia", rotulo: "Agência" },
      { id: "pequena", rotulo: "Empresa pequena" },
      { id: "media", rotulo: "Empresa média" },
      { id: "grande", rotulo: "Empresa grande" },
      { id: "startup", rotulo: "Startup" },
      { id: "propria", rotulo: "Por conta própria" }
    ] }],
    campo: { chave: "cargo", rotulo: "Seu cargo (opcional)", placeholder: "Ex.: analista de CRM", opcional: true },
    reacaoPadrao: "Anotado."
  },
  {
    id: "formacao",
    fala: "Sem julgamento. Tem vaga pra todo caminho.",
    titulo: "Qual é a sua formação?",
    grupos: [{ chave: "formacao", tipo: "unica", opcoes: [
      { id: "medio", rotulo: "Ensino médio", descricao: "Completo ou em andamento." },
      { id: "cursando", rotulo: "Cursando faculdade", descricao: "Graduação ou tecnólogo em andamento." },
      { id: "superior", rotulo: "Faculdade completa", descricao: "Graduação ou tecnólogo concluído." },
      { id: "pos", rotulo: "Pós ou MBA", descricao: "Em andamento ou concluído." },
      { id: "livres", rotulo: "Cursos livres", descricao: "Aprendi em cursos e na prática, sem faculdade." }
    ] }],
    campo: { chave: "curso", rotulo: "Qual curso? (opcional)", placeholder: "Ex.: Publicidade e Propaganda", opcional: true },
    reacaoPadrao: "Certo."
  },
  {
    id: "jatem",
    fala: "Assim eu não te indico o que você já fez.",
    titulo: "Quais certificados você já tem?",
    ajuda: "Marque todos os que tiver.",
    grupos: [{ chave: "jaTem", tipo: "multi", opcoes: [
      { id: "google_ads", rotulo: "Google Ads", nichos: ["marketing"] },
      { id: "google_analytics", rotulo: "Google Analytics", nichos: ["marketing"] },
      { id: "meta", rotulo: "Meta (Blueprint)", nichos: ["marketing"] },
      { id: "hubspot", rotulo: "HubSpot", nichos: ["marketing", "vendas"] },
      { id: "rd", rotulo: "RD Station", nichos: ["marketing"] },
      { id: "ia", rotulo: "Algum de IA" },
      { id: "outros", rotulo: "Outros" },
      { id: "nenhum", rotulo: "Nenhum ainda", exclusiva: true }
    ] }],
    campo: { chave: "jaTemOutros", rotulo: "Quais?", placeholder: "Ex.: Semrush, Adobe", mostrarSe: "outros", opcional: true },
    reacaoPadrao: "Boa. Vou tirar esses da sua lista."
  },
  {
    id: "forca",
    fala: "Agora a parte que mais importa.",
    titulo: "Qual é a sua maior força?",
    ajuda: "Escolha até 2.",
    grupos: [{ chave: "forcas", tipo: "multi", max: 2, opcoes: window.FORCAS.map(function (f) { return { id: f.id, rotulo: f.rotulo }; }) }],
    reacaoPadrao: "É isso que vamos destacar."
  },
  {
    id: "ia",
    fala: "Responda pelo que você faz hoje, não pelo que gostaria.",
    titulo: "Como a IA entra no seu trabalho hoje?",
    // descricao: linha menor dentro do botão. O id (0 a 4) é o nível usado em js/logica.js.
    grupos: [{ chave: "ia", tipo: "unica", opcoes: [
      { id: "0", rotulo: "Ainda não uso", descricao: "Nunca usei ou só testei por curiosidade.", reacao: "Tranquilo. Começamos do zero." },
      { id: "1", rotulo: "Uso em tarefas pontuais", descricao: "Tirar dúvida, revisar um texto, ter uma ideia.", reacao: "Já é um começo." },
      { id: "2", rotulo: "Uso toda semana nas entregas", descricao: "Textos, análises ou criativos saem com ajuda de IA.", reacao: "Boa. Dá pra pular o básico." },
      { id: "3", rotulo: "Faz parte do meu processo", descricao: "Tenho prompts e fluxos próprios que repito.", reacao: "Ótimo. Vamos no que diferencia." },
      { id: "4", rotulo: "Crio automações e agentes", descricao: "Ligo a IA a ferramentas e ela executa tarefas.", reacao: "Então vamos direto no avançado." }
    ] }]
  },
  {
    id: "ferramentas",
    fala: "Só pra eu saber de onde você parte.",
    titulo: "Quais IAs você já usou?",
    ajuda: "Marque todas.",
    grupos: [{ chave: "ferramentas", tipo: "multi", opcoes: [
      { id: "chatgpt", rotulo: "ChatGPT" },
      { id: "claude", rotulo: "Claude" },
      { id: "gemini", rotulo: "Gemini" },
      { id: "copilot", rotulo: "Copilot" },
      { id: "canva", rotulo: "IA do Canva" },
      { id: "imagem", rotulo: "IA de imagem" },
      { id: "video", rotulo: "IA de vídeo" },
      { id: "nenhuma", rotulo: "Nenhuma", exclusiva: true }
    ] }],
    reacaoPadrao: "Anotado."
  },
  {
    id: "nota_usa",
    fala: "Agora cinco notas rápidas, de 0 a 10.",
    titulo: "Quanto você sabe usar IA pra trabalhar melhor?",
    grupos: [Object.assign(escala("nota_sabe_usar"), { extremos: ["0 = não sei por onde começar", "10 = uso todo dia, com método"] })],
    reacaoBaixa: "Normal. É aí que o mapa ajuda.", reacaoAlta: "Ótimo. Vamos provar isso no papel.", reacaoPadrao: "Dá pra subir essa nota."
  },
  {
    id: "nota_tempo",
    fala: "Pense na sua última semana de trabalho.",
    titulo: "Quanto a IA já economiza do seu tempo hoje?",
    grupos: [Object.assign(escala("nota_economiza_tempo"), { extremos: ["0 = nada", "10 = muitas horas por semana"] })],
    reacaoBaixa: "Tem muito tempo pra ganhar aí.", reacaoAlta: "Isso vale ouro numa entrevista.", reacaoPadrao: "Anotado."
  },
  {
    id: "nota_busca",
    fala: "Essa é entre nós.",
    titulo: "Quanto você está procurando uma vaga nova agora?",
    grupos: [Object.assign(escala("nota_busca_vaga"), { extremos: ["0 = não estou procurando", "10 = procurando todo dia"] })],
    reacaoBaixa: "Certo. Então o foco é crescer onde está.", reacaoAlta: "Entendi. Vamos acelerar.", reacaoPadrao: "Bom saber."
  },
  {
    id: "nota_curriculo",
    fala: "Abra o seu LinkedIn de cabeça.",
    titulo: "Quanto o seu currículo e o seu LinkedIn mostram o que você sabe de IA?",
    grupos: [Object.assign(escala("nota_curriculo_mostra"), { extremos: ["0 = não mostram nada", "10 = está tudo lá"] })],
    reacaoBaixa: "É o caso da maioria. Dá pra resolver.", reacaoAlta: "Ótimo. Vamos reforçar.", reacaoPadrao: "Dá pra melhorar isso."
  },
  {
    id: "nota_peso",
    fala: "Última nota.",
    titulo: "Quanto você acha que saber IA vai pesar na sua próxima contratação?",
    grupos: [Object.assign(escala("nota_ia_pesa"), { extremos: ["0 = não vai pesar", "10 = vai decidir"] })],
    reacaoPadrao: "Anotado."
  },
  {
    id: "candidaturas",
    fala: "Quase lá.",
    titulo: "Em quantas vagas você se candidatou nos últimos 30 dias?",
    grupos: [{ chave: "candidaturas", tipo: "unica", opcoes: [
      { id: "0", rotulo: "Nenhuma" },
      { id: "1a5", rotulo: "1 a 5" },
      { id: "6a20", rotulo: "6 a 20" },
      { id: "20mais", rotulo: "Mais de 20" }
    ] }],
    reacaoPadrao: "Entendi."
  },
  {
    id: "tempo",
    fala: "Última. Seu mapa precisa caber na sua semana.",
    titulo: "Quanto tempo você tem por semana pra estudar?",
    grupos: [
      { chave: "tempo", tipo: "unica", opcoes: [
        { id: "ate2", rotulo: "Até 2h" },
        { id: "2a5", rotulo: "2 a 5h" },
        { id: "5mais", rotulo: "Mais de 5h" }
      ] },
      { chave: "pago", tipo: "unica", rotulo: "Topa pagar por algum certificado?", opcoes: [
        { id: "gratis", rotulo: "Só grátis" },
        { id: "pago", rotulo: "Topo pagar se valer" }
      ] }
    ],
    reacaoPadrao: "Fechado. Já tenho o que preciso."
  }
];

/* Certificados que saem da lista quando a pessoa marca que já tem (pergunta "jatem").
   chave = id da opção · valor = ids em CERTIFICADOS. */
window.CERT_JA_TEM = {
  google_ads: ["google-ads-cert"],
  google_analytics: ["google-analytics-cert"],
  meta: ["meta-dma"],
  hubspot: ["hubspot-ai-marketers", "hubspot-digital-marketing", "hubspot-inbound"]
};

/* ---------- CATÁLOGO DE CERTIFICADOS (marketing e áreas vizinhas) ----------
   Links conferidos em 18/dez/2026 (todos responderam, menos o da Meta, que bloqueia
   checagem automática). Tempo e preço são APROXIMADOS: confira no link oficial.

   areas : ids de AREAS em que o certificado encaixa melhor, ou ["todas"].
   horas : tempo aproximado. Até 2h entra como "termine hoje".
   pago  : true/false.
   nivel : 0 = nunca usou IA · 1 = já usa um pouco · 2 = técnico.
   peso  : 1 a 3 — quanto pesa no currículo (define a ordem das cartas).
   ia    : true = certificado de IA · false = certificado da profissão.
   geral : true = certificado de base que também serve pros nichos fora do marketing (com peso menor que os específicos).
   gancho: linha "Por que conta" da carta.
   aprende: linha "O que você aprende" da carta. */
window.CERTIFICADOS = [
  // --- IA ---
  { id: "claude-101", nome: "Claude 101", emissor: "Anthropic", ia: true, horas: 2, tempo: "cerca de 2h", pago: false, nivel: 0, peso: 1, areas: ["todas"],
    link: "https://anthropic.skilljar.com/claude-101", gancho: "É o começo mais curto pra usar o Claude nas tarefas do dia a dia.",
    aprende: "A usar o Claude pra escrever, resumir e analisar no dia a dia." },
  { id: "ai-fluency", nome: "AI Fluency: Framework & Foundations", emissor: "Anthropic", ia: true, horas: 4, tempo: "cerca de 4h", pago: false, nivel: 0, peso: 2,
    areas: ["marketing", "publicidade", "copy", "social", "crm", "outro"], geral: true,
    link: "https://anthropic.skilljar.com/ai-fluency-framework-foundations", gancho: "Ensina a delegar pra IA e a conferir o que ela entrega, com critério.",
    aprende: "A delegar tarefas pra IA, descrever bem o que quer e avaliar o que ela entrega." },
  { id: "claude-code-in-action", nome: "Claude Code in Action", emissor: "Anthropic", ia: true, horas: 3, tempo: "cerca de 3h", pago: false, nivel: 1, peso: 2,
    areas: ["web", "video_codigo", "dados", "audiovisual", "seo", "tecnologia", "engenharia"],
    link: "https://anthropic.skilljar.com/claude-code-in-action", gancho: "É a base pra instalar e usar as skills e plugins do seu mapa.",
    aprende: "A usar o Claude Code pra automatizar tarefas e criar arquivos e páginas." },
  { id: "google-intro-genai", nome: "Introduction to Generative AI", emissor: "Google Cloud", ia: true, horas: 1, tempo: "cerca de 45 min", pago: false, nivel: 0, peso: 1, areas: ["todas"],
    link: "https://www.cloudskillsboost.google/course_templates/536", gancho: "Você sai com um selo do Google e o vocabulário que as vagas usam.",
    aprende: "O que é IA generativa, como funciona e onde ela se aplica." },
  { id: "google-ai-essentials", nome: "Google AI Essentials", emissor: "Google", ia: true, horas: 8, tempo: "menos de 10h", pago: true, nivel: 0, peso: 3,
    areas: ["marketing", "publicidade", "social", "copy", "design", "ecommerce", "outro"], geral: true,
    link: "https://grow.google/ai-essentials/", gancho: "É um dos nomes que recrutador mais reconhece em IA pra quem não é técnico.",
    aprende: "A escrever bons prompts e usar IA com responsabilidade nas tarefas do trabalho." },
  { id: "ms-linkedin-genai", nome: "Career Essentials in Generative AI", emissor: "Microsoft + LinkedIn", ia: true, horas: 5, tempo: "cerca de 5h", pago: false, nivel: 0, peso: 2,
    areas: ["marketing", "crm", "dados", "ecommerce", "trafego"], geral: true,
    link: "https://www.linkedin.com/learning/paths/career-essentials-in-generative-ai-by-microsoft-and-linkedin", gancho: "O certificado já entra direto no seu perfil do LinkedIn.",
    aprende: "Os conceitos de IA generativa e como usar no trabalho com ética." },
  { id: "openai-academy", nome: "OpenAI Academy", emissor: "OpenAI", ia: true, horas: 3, tempo: "cerca de 3h", pago: false, nivel: 1, peso: 2,
    areas: ["copy", "social", "publicidade", "design", "video_ia"], geral: true,
    link: "https://academy.openai.com/", gancho: "Trilhas práticas de quem faz o ChatGPT, pra quem já usa e quer método.",
    aprende: "A usar o ChatGPT com método em tarefas de trabalho." },
  { id: "hubspot-ai-marketers", nome: "AI for Marketers", emissor: "HubSpot Academy", ia: true, horas: 2, tempo: "cerca de 2h", pago: false, nivel: 0, peso: 2,
    areas: ["marketing", "social", "copy", "crm", "trafego", "seo", "ecommerce", "publicidade", "outro"],
    link: "https://academy.hubspot.com/courses/ai-for-marketers", gancho: "É IA aplicada direto em tarefa de marketing, com nome conhecido no mercado.",
    aprende: "A usar IA em conteúdo, campanhas e análise de marketing." },
  { id: "salesforce-ai-associate", nome: "Salesforce Certified AI Associate", emissor: "Salesforce", ia: true, horas: 15, tempo: "cerca de 15h + prova", pago: true, nivel: 1, peso: 3,
    areas: ["crm", "dados", "vendas"],
    link: "https://trailhead.salesforce.com/credentials/aiassociate", gancho: "Certificação com prova da maior plataforma de CRM do mundo.",
    aprende: "Fundamentos de IA, dados e uso responsável dentro de CRM." },

  // --- Marketing geral ---
  { id: "hubspot-digital-marketing", nome: "Digital Marketing", emissor: "HubSpot Academy", ia: false, horas: 5, tempo: "cerca de 5h", pago: false, nivel: 0, peso: 2,
    areas: ["marketing", "publicidade", "ecommerce", "outro"],
    link: "https://academy.hubspot.com/courses/digital-marketing", gancho: "Cobre o funil inteiro e dá um selo que muita vaga cita.",
    aprende: "A planejar conteúdo, redes sociais, anúncios e e-mail dentro de um funil." },
  { id: "hubspot-inbound", nome: "Inbound Marketing", emissor: "HubSpot Academy", ia: false, horas: 5, tempo: "cerca de 5h", pago: false, nivel: 0, peso: 2,
    areas: ["marketing", "crm", "copy"],
    link: "https://academy.hubspot.com/courses/inbound-marketing", gancho: "É o certificado de marketing mais pedido em vaga de inbound.",
    aprende: "A atrair, converter e nutrir leads com a metodologia inbound." },
  { id: "google-dm-ecommerce", nome: "Google Digital Marketing & E-commerce Certificate", emissor: "Google", ia: false, horas: 150, tempo: "cerca de 6 meses, no seu ritmo", pago: true, nivel: 0, peso: 3,
    areas: ["marketing", "ecommerce", "social", "trafego", "outro"],
    link: "https://grow.google/certificates/digital-marketing-ecommerce/", gancho: "É o certificado profissional completo do Google pra quem quer mudar de nível.",
    aprende: "A montar campanhas, medir resultado e operar loja virtual, do zero." },
  { id: "linkedin-marketing", nome: "LinkedIn Marketing Academy", emissor: "LinkedIn", ia: false, horas: 4, tempo: "cerca de 4h", pago: false, nivel: 0, peso: 2,
    areas: ["trafego", "marketing"],
    link: "https://training.marketing.linkedin.com/", gancho: "Bom pra quem atende B2B e precisa provar que sabe anunciar no LinkedIn.",
    aprende: "A criar, segmentar e medir campanhas no LinkedIn Ads." },

  // --- Conteúdo, copy e social ---
  { id: "hubspot-content", nome: "Content Marketing", emissor: "HubSpot Academy", ia: false, horas: 7, tempo: "cerca de 7h", pago: false, nivel: 0, peso: 2,
    areas: ["copy", "seo", "social"],
    link: "https://academy.hubspot.com/courses/content-marketing", gancho: "Mostra que você escreve com estratégia, não só com talento.",
    aprende: "A planejar, produzir e distribuir conteúdo que gera demanda." },
  { id: "hubspot-social", nome: "Social Media Marketing", emissor: "HubSpot Academy", ia: false, horas: 5, tempo: "cerca de 5h", pago: false, nivel: 0, peso: 2,
    areas: ["social"],
    link: "https://academy.hubspot.com/courses/social-media", gancho: "Dá um selo de estratégia de social pra quem já executa bem.",
    aprende: "A montar estratégia, calendário e medição de redes sociais." },

  // --- Tráfego pago ---
  { id: "google-ads-cert", nome: "Certificações do Google Ads", emissor: "Google Skillshop", ia: false, horas: 4, tempo: "cerca de 4h cada", pago: false, nivel: 0, peso: 3,
    areas: ["trafego", "ecommerce"],
    link: "https://skillshop.withgoogle.com/", gancho: "É a primeira coisa que olham no currículo de quem mexe com mídia paga.",
    aprende: "A criar e otimizar campanhas de pesquisa, display, vídeo e shopping." },
  { id: "meta-dma", nome: "Meta Certified Digital Marketing Associate", emissor: "Meta", ia: false, horas: 15, tempo: "cerca de 15h + prova", pago: true, nivel: 0, peso: 3,
    areas: ["trafego", "social", "publicidade"],
    link: "https://www.facebook.com/business/learn/certification", gancho: "Certificação com prova de quem é dono do Instagram e do Facebook.",
    aprende: "A criar, gerenciar e medir anúncios no Facebook e no Instagram." },
  { id: "hubspot-digital-ads", nome: "Digital Advertising", emissor: "HubSpot Academy", ia: false, horas: 4, tempo: "cerca de 4h", pago: false, nivel: 0, peso: 2,
    areas: ["trafego", "publicidade"],
    link: "https://academy.hubspot.com/courses/digital-advertising", gancho: "Junta estratégia de anúncio e jornada do cliente num certificado só.",
    aprende: "A planejar mídia paga, segmentar público e otimizar anúncios." },
  { id: "microsoft-ads", nome: "Microsoft Advertising Learning Lab", emissor: "Microsoft", ia: false, horas: 4, tempo: "cerca de 4h", pago: false, nivel: 0, peso: 1,
    areas: ["trafego"],
    link: "https://about.ads.microsoft.com/en/resources/training-certification/learning-lab", gancho: "Pouca gente tem, e diferencia quem já tem Google Ads.",
    aprende: "A anunciar na rede de pesquisa da Microsoft (Bing)." },
  { id: "amazon-ads", nome: "Amazon Ads Academy", emissor: "Amazon Ads", ia: false, horas: 4, tempo: "cerca de 4h por certificação", pago: false, nivel: 0, peso: 2,
    areas: ["ecommerce", "trafego"],
    link: "https://advertising.amazon.com/academy", gancho: "Quem vende em marketplace procura exatamente esse selo.",
    aprende: "A anunciar produtos dentro da Amazon e ler os resultados." },

  // --- SEO e dados ---
  { id: "semrush-academy", nome: "Semrush Academy (SEO)", emissor: "Semrush", ia: false, horas: 4, tempo: "cerca de 4h por curso", pago: false, nivel: 0, peso: 2,
    areas: ["seo", "copy"],
    link: "https://academy.semrush.com/", gancho: "Cursos curtos de SEO com certificado da ferramenta que as agências usam.",
    aprende: "A pesquisar palavras-chave, otimizar páginas e acompanhar posições." },
  { id: "google-analytics-cert", nome: "Certificação do Google Analytics", emissor: "Google Skillshop", ia: false, horas: 4, tempo: "cerca de 4h", pago: false, nivel: 0, peso: 3,
    areas: ["dados", "trafego", "seo", "ecommerce", "web"],
    link: "https://skillshop.withgoogle.com/", gancho: "Prova que você sabe ler o número, não só gerar o relatório.",
    aprende: "A configurar o GA4 e ler relatórios pra tomar decisão." },

  // --- CRM e e-mail ---
  { id: "hubspot-email", nome: "Email Marketing", emissor: "HubSpot Academy", ia: false, horas: 4, tempo: "cerca de 4h", pago: false, nivel: 0, peso: 2,
    areas: ["crm"],
    link: "https://academy.hubspot.com/courses/email-marketing", gancho: "Cobre segmentação, entregabilidade e teste, que é o dia a dia de CRM.",
    aprende: "A segmentar a base, escrever e-mails e melhorar entrega e abertura." },
  { id: "hubspot-marketing-hub", nome: "HubSpot Marketing Hub Software", emissor: "HubSpot Academy", ia: false, horas: 5, tempo: "cerca de 5h", pago: false, nivel: 0, peso: 2,
    areas: ["crm"],
    link: "https://academy.hubspot.com/courses/hubspot-marketing-software", gancho: "Mostra que você opera a ferramenta, não só entende o conceito.",
    aprende: "A operar o HubSpot: automações, formulários, e-mails e relatórios." },
  { id: "hubspot-revops", nome: "Revenue Operations", emissor: "HubSpot Academy", ia: false, horas: 6, tempo: "cerca de 6h", pago: false, nivel: 1, peso: 2,
    areas: ["crm", "dados"],
    link: "https://academy.hubspot.com/courses/revenue-operations", gancho: "Liga marketing, vendas e dados, que é pra onde o CRM está indo.",
    aprende: "A alinhar marketing, vendas e atendimento com processos e dados." },
  { id: "salesforce-mc", nome: "Marketing Cloud Engagement Specialist", emissor: "Salesforce", ia: false, horas: 30, tempo: "cerca de 30h + prova", pago: true, nivel: 1, peso: 3,
    areas: ["crm"],
    link: "https://trailhead.salesforce.com/credentials/marketingcloudengagementspecialist", gancho: "É a certificação que as grandes empresas pedem pra analista de CRM.",
    aprende: "A operar e-mail, jornadas e dados no Marketing Cloud." },
  { id: "klaviyo-academy", nome: "Klaviyo Academy", emissor: "Klaviyo", ia: false, horas: 4, tempo: "cerca de 4h", pago: false, nivel: 0, peso: 2,
    areas: ["crm", "ecommerce"],
    link: "https://academy.klaviyo.com/", gancho: "Referência em e-mail e automação pra loja online.",
    aprende: "A criar fluxos automáticos e campanhas de e-mail pra e-commerce." },

  // --- Design, audiovisual e sites ---
  { id: "adobe-acp", nome: "Adobe Certified Professional", emissor: "Adobe", ia: false, horas: 30, tempo: "cerca de 30h + prova", pago: true, nivel: 0, peso: 3,
    areas: ["design", "audiovisual", "publicidade", "video_ia", "video_codigo"],
    link: "https://certifiedprofessional.adobe.com/", gancho: "Certificação com prova em Photoshop, Premiere ou After Effects.",
    aprende: "A dominar Photoshop, Illustrator ou Premiere no nível cobrado pela prova oficial." },
  { id: "davinci-resolve", nome: "Treinamento oficial do DaVinci Resolve", emissor: "Blackmagic Design", ia: false, horas: 10, tempo: "cerca de 10h por módulo", pago: false, nivel: 0, peso: 2,
    areas: ["audiovisual", "video_ia", "video_codigo"],
    link: "https://www.blackmagicdesign.com/products/davinciresolve/training", gancho: "Material e prova oficiais do editor que mais cresce no mercado.",
    aprende: "A editar, corrigir cor e finalizar vídeo no DaVinci Resolve." },
  { id: "google-ux", nome: "Google UX Design Certificate", emissor: "Google", ia: false, horas: 150, tempo: "cerca de 6 meses, no seu ritmo", pago: true, nivel: 0, peso: 3,
    areas: ["design", "web"],
    link: "https://grow.google/certificates/ux-design/", gancho: "Certificado profissional do Google pra quem desenha telas e páginas.",
    aprende: "A pesquisar usuários, prototipar e testar interfaces." },
  { id: "webflow-cert", nome: "Certificações da Webflow University", emissor: "Webflow", ia: false, horas: 5, tempo: "cerca de 5h", pago: false, nivel: 0, peso: 2,
    areas: ["web", "design"],
    link: "https://university.webflow.com/certifications", gancho: "Prova que você entrega site no ar sem depender de programador.",
    aprende: "A construir sites responsivos no Webflow, sem depender de dev." },
  // --- OUTROS NICHOS (links conferidos em 19/dez/2026) ---
  { id: "ibm-genai-sales", nome: "Generative AI for Sales Professionals", emissor: "IBM (Coursera)", ia: true, horas: 30, tempo: "cerca de 30h", pago: true, nivel: 1, peso: 3, areas: ["vendas"],
    link: "https://www.coursera.org/specializations/generative-ai-for-sales-professionals", gancho: "É certificado da IBM feito só pra vendas, com selo pro LinkedIn.",
    aprende: "A prospectar, personalizar abordagens e acelerar o fechamento com IA." },
  { id: "ibm-genai-support", nome: "Generative AI for Customer Support", emissor: "IBM (Coursera)", ia: true, horas: 27, tempo: "cerca de 27h", pago: true, nivel: 1, peso: 3, areas: ["vendas"],
    link: "https://www.coursera.org/specializations/generative-ai-for-customer-support", gancho: "É credencial da IBM voltada direto a atendimento e suporte.",
    aprende: "A automatizar respostas, montar FAQs e ler o sentimento do cliente com IA." },
  { id: "hubspot-ai-gtm", nome: "AI for GTM Bootcamp", emissor: "HubSpot Academy", ia: true, horas: 6, tempo: "programa de 6 semanas", pago: false, nivel: 1, peso: 2, areas: ["vendas"],
    link: "https://academy.hubspot.com/courses/ai-for-gtm-bootcamp", gancho: "É certificação gratuita da HubSpot que cobre IA no ciclo comercial inteiro.",
    aprende: "A ganhar eficiência em vendas e atendimento e a automatizar rotinas com IA." },
  { id: "hubspot-inbound-sales", nome: "Inbound Sales", emissor: "HubSpot Academy", ia: false, horas: 3, tempo: "cerca de 3h", pago: false, nivel: 0, peso: 2, areas: ["vendas"],
    link: "https://academy.hubspot.com/courses/inbound-sales", gancho: "É uma das certificações gratuitas de vendas mais conhecidas.",
    aprende: "A identificar, abordar e qualificar leads com método." },
  { id: "hubspot-sales-hub", nome: "HubSpot Sales Hub Software", emissor: "HubSpot Academy", ia: false, horas: 2, tempo: "cerca de 2h", pago: false, nivel: 0, peso: 1, areas: ["vendas"],
    link: "https://academy.hubspot.com/courses/hubspot-sales-hub-software", gancho: "Mostra que você opera um CRM de vendas que muita empresa usa.",
    aprende: "A tocar o funil, as tarefas e os relatórios de vendas no CRM." },
  { id: "ai-fluency-small-biz", nome: "AI Fluency for Small Businesses", emissor: "Anthropic", ia: true, horas: 2, tempo: "cerca de 2h", pago: false, nivel: 0, peso: 2, areas: ["vendas","admfin","geral"],
    link: "https://anthropic.skilljar.com/ai-fluency-for-small-businesses", gancho: "É certificado da Anthropic focado em uso prático de IA no contato com clientes e na rotina.",
    aprende: "A delegar pra IA, descrever bem o pedido e conferir o que ela entrega." },
  { id: "linkedin-genai-sales", nome: "Generative AI for Sales and Services Professionals", emissor: "LinkedIn Learning", ia: true, horas: 1, tempo: "cerca de 30 min", pago: true, nivel: 0, peso: 1, areas: ["vendas"],
    link: "https://www.linkedin.com/learning/generative-ai-for-sales-and-services-professionals", gancho: "É curto e o certificado vai direto pro seu perfil do LinkedIn.",
    aprende: "Onde a IA generativa entra em vendas e serviços e que cuidados tomar." },
  { id: "claude-api", nome: "Building with the Claude API", emissor: "Anthropic", ia: true, horas: 8, tempo: "cerca de 8h", pago: false, nivel: 2, peso: 3, areas: ["tecnologia"],
    link: "https://anthropic.skilljar.com/claude-with-the-anthropic-api", gancho: "Mostra que você sabe construir produto com IA, e não só usar o chat.",
    aprende: "A integrar o Claude em aplicações: prompts, ferramentas, RAG, MCP e agentes." },
  { id: "mcp-intro", nome: "Introduction to Model Context Protocol", emissor: "Anthropic", ia: true, horas: 2, tempo: "cerca de 2h", pago: false, nivel: 2, peso: 2, areas: ["tecnologia"],
    link: "https://anthropic.skilljar.com/introduction-to-model-context-protocol", gancho: "MCP é o padrão pra ligar IA a sistemas internos, e pesa pra dev e DevOps.",
    aprende: "A criar servidores e clientes MCP em Python." },
  { id: "github-copilot-cert", nome: "GitHub Copilot (GH-300)", emissor: "GitHub", ia: true, horas: 20, tempo: "cerca de 20h de estudo", pago: true, nivel: 1, peso: 3, areas: ["tecnologia"],
    link: "https://learn.microsoft.com/en-us/credentials/certifications/github-copilot/", gancho: "É a certificação oficial do GitHub pra programação assistida por IA.",
    aprende: "A usar o Copilot com bons prompts, privacidade e uso responsável." },
  { id: "azure-ai-fundamentals", nome: "Microsoft Certified: Azure AI Fundamentals", emissor: "Microsoft", ia: true, horas: 15, tempo: "cerca de 15h de estudo", pago: true, nivel: 1, peso: 3, areas: ["tecnologia"],
    link: "https://learn.microsoft.com/pt-br/credentials/certifications/azure-ai-fundamentals/", gancho: "É a certificação de entrada em IA da Microsoft, com prova em português.",
    aprende: "A explicar conceitos de IA e montar soluções básicas no Azure." },
  { id: "aws-ai-practitioner", nome: "AWS Certified AI Practitioner", emissor: "AWS", ia: true, horas: 20, tempo: "cerca de 20h de estudo", pago: true, nivel: 1, peso: 3, areas: ["tecnologia"],
    link: "https://aws.amazon.com/certification/certified-ai-practitioner/", gancho: "É a credencial de IA do maior provedor de nuvem, com prova em português.",
    aprende: "A entender IA generativa e os serviços da AWS pra cada caso." },
  { id: "databricks-genai", nome: "Generative AI Fundamentals Accreditation", emissor: "Databricks", ia: true, horas: 2, tempo: "cerca de 2h", pago: false, nivel: 0, peso: 2, areas: ["tecnologia"],
    link: "https://www.databricks.com/training/catalog/generative-ai-fundamentals-accreditation-1811", gancho: "É selo de uma das principais plataformas de dados, rápido de tirar.",
    aprende: "Os fundamentos de IA generativa e de LLMs aplicados a dados." },
  { id: "dlai-genai-software", nome: "Generative AI for Software Development", emissor: "DeepLearning.AI (Coursera)", ia: true, horas: 34, tempo: "cerca de 34h", pago: true, nivel: 1, peso: 2, areas: ["tecnologia"],
    link: "https://www.coursera.org/professional-certificates/generative-ai-for-software-development", gancho: "É focado no dia a dia de quem desenvolve software em equipe.",
    aprende: "A escrever, testar, documentar e refatorar código com LLMs." },
  { id: "github-foundations", nome: "GitHub Foundations (GH-900)", emissor: "GitHub", ia: false, horas: 10, tempo: "cerca de 10h de estudo", pago: true, nivel: 0, peso: 2, areas: ["tecnologia"],
    link: "https://learn.microsoft.com/pt-br/credentials/certifications/github-foundations/", gancho: "Comprova o fluxo de trabalho que todo time de tecnologia usa, com prova em português.",
    aprende: "A trabalhar com Git, repositórios e pull requests." },
  { id: "pmi-genai-pm", nome: "Generative AI Overview for Project Managers", emissor: "PMI", ia: true, horas: 1, tempo: "cerca de 1h", pago: false, nivel: 0, peso: 2, areas: ["admfin"],
    link: "https://www.pmi.org/shop/p-/elearning/generative-ai-overview-for-project-managers/el083", gancho: "É selo gratuito do PMI, a principal entidade de gestão de projetos.",
    aprende: "Onde a IA generativa ajuda na gestão de projetos e como começar." },
  { id: "cfi-ai-finance", nome: "AI Workflows in Finance: From Data to Decisions", emissor: "CFI", ia: true, horas: 1, tempo: "cerca de 1h", pago: true, nivel: 1, peso: 2, areas: ["admfin"],
    link: "https://corporatefinanceinstitute.com/course/finance-ai-workflows-from-data-to-decisions/", gancho: "O CFI é referência em finanças corporativas.",
    aprende: "A montar fluxos de análise financeira com Claude, ChatGPT e Excel." },
  { id: "claude-cowork", nome: "Introduction to Claude Cowork", emissor: "Anthropic", ia: true, horas: 2, tempo: "cerca de 2h", pago: false, nivel: 0, peso: 2, areas: ["admfin","rh","vendas","direito","geral"],
    link: "https://anthropic.skilljar.com/introduction-to-claude-cowork", gancho: "É certificado da Anthropic sobre o Claude no trabalho de escritório.",
    aprende: "A passar tarefas de arquivos, pesquisa e planilhas pro Claude, inclusive no Excel e no Word." },
  { id: "linkedin-excel-copilot", nome: "Excel with Copilot: AI-Driven Data Analysis", emissor: "LinkedIn Learning", ia: true, horas: 2, tempo: "cerca de 2h", pago: true, nivel: 1, peso: 2, areas: ["admfin"],
    link: "https://www.linkedin.com/learning/excel-with-copilot-ai-driven-data-analysis", gancho: "Excel com IA é rotina em área administrativa e financeira.",
    aprende: "A analisar dados no Excel com o Copilot: fórmulas, resumos e gráficos." },
  { id: "ibm-genai-pm", nome: "Generative AI for Project Managers", emissor: "IBM (Coursera)", ia: true, horas: 40, tempo: "cerca de 40h", pago: true, nivel: 1, peso: 3, areas: ["admfin"],
    link: "https://www.coursera.org/specializations/generative-ai-for-project-managers", gancho: "É credencial da IBM pra quem coordena projetos e operações.",
    aprende: "A usar IA em planejamento, riscos e comunicação de projetos." },
  { id: "google-pm", nome: "Google Project Management", emissor: "Google (Coursera)", ia: false, horas: 143, tempo: "cerca de 6 meses", pago: true, nivel: 0, peso: 3, areas: ["admfin"],
    link: "https://www.coursera.org/professional-certificates/google-project-management", gancho: "É certificado profissional de gestão de projetos conhecido por recrutadores.",
    aprende: "A iniciar, planejar e executar projetos nos modelos tradicional e ágil." },
  { id: "pmi-kickoff", nome: "KICKOFF", emissor: "PMI", ia: false, horas: 1, tempo: "menos de 1h", pago: false, nivel: 0, peso: 1, areas: ["admfin"],
    link: "https://www.pmi.org/kickoff", gancho: "É selo gratuito do PMI pra quem toca projetos sem ter o cargo de gerente.",
    aprende: "O básico pra conduzir um projeto do início ao fim." },
  { id: "aihr-claude-hr", nome: "Claude for HR", emissor: "AIHR", ia: true, horas: 2, tempo: "cerca de 2h", pago: true, nivel: 0, peso: 2, areas: ["rh"],
    link: "https://www.aihr.com/courses/claude-for-hr/", gancho: "É curso de Claude feito por uma escola de RH conhecida. Exige assinatura da AIHR.",
    aprende: "A usar o Claude e o plugin de RH em planejamento, remuneração e rotinas de pessoas." },
  { id: "aihr-ai-hr", nome: "Artificial Intelligence for HR", emissor: "AIHR", ia: true, horas: 33, tempo: "cerca de 33h", pago: true, nivel: 1, peso: 3, areas: ["rh"],
    link: "https://www.aihr.com/courses/artificial-intelligence-for-hr-certification/", gancho: "O certificado da AIHR é conhecido no mercado de RH.",
    aprende: "A aplicar IA generativa no RH: prompts, agentes, estratégia, ética e privacidade." },
  { id: "shrm-aihi", nome: "AI+HI Specialty Credential", emissor: "SHRM", ia: true, horas: 25, tempo: "cerca de 25h", pago: true, nivel: 1, peso: 3, areas: ["rh"],
    link: "https://www.shrm.org/credentials/specialty-credentials/ai-hi-specialty-credential", gancho: "A SHRM é a maior associação de RH do mundo, e a credencial vira selo digital.",
    aprende: "A identificar usos de IA no RH e montar um plano pra sua empresa." },
  { id: "ibm-genai-hr", nome: "Generative AI for Human Resources (HR) Professionals", emissor: "IBM (Coursera)", ia: true, horas: 40, tempo: "cerca de 40h", pago: true, nivel: 1, peso: 3, areas: ["rh"],
    link: "https://www.coursera.org/specializations/generative-ai-for-human-resources", gancho: "É certificado da IBM específico pra RH, com selo pro LinkedIn.",
    aprende: "A usar IA em recrutamento, onboarding e desenvolvimento." },
  { id: "vanderbilt-genai-hr", nome: "Generative AI for HR Professionals", emissor: "Vanderbilt (Coursera)", ia: true, horas: 4, tempo: "cerca de 4h", pago: true, nivel: 0, peso: 2, areas: ["rh"],
    link: "https://www.coursera.org/learn/generative-ai-for-hr-professionals", gancho: "É curso curto de universidade conhecida, com certificado compartilhável.",
    aprende: "A comparar candidatos, ajustar descrições de vaga e preparar comunicados com IA." },
  { id: "linkedin-genai-recruiting", nome: "Generative AI for Recruiting", emissor: "LinkedIn Learning", ia: true, horas: 4, tempo: "cerca de 4h", pago: true, nivel: 0, peso: 2, areas: ["rh"],
    link: "https://www.linkedin.com/learning/paths/generative-ai-for-recruiting-professional-certificate-by-linkedin-learning", gancho: "O certificado aparece no seu perfil do LinkedIn, onde recrutador já está.",
    aprende: "A usar IA em recrutamento com atenção a viés." },
  { id: "wharton-people-analytics", nome: "People Analytics", emissor: "Wharton (Coursera)", ia: false, horas: 10, tempo: "cerca de 10h", pago: true, nivel: 0, peso: 2, areas: ["rh"],
    link: "https://www.coursera.org/learn/wharton-people-analytics", gancho: "É o curso de referência em people analytics, de Wharton.",
    aprende: "A usar dados em decisões de contratação, desempenho e retenção." },
  { id: "google-people-mgmt", nome: "Google People Management Essentials", emissor: "Google", ia: false, horas: 8, tempo: "cerca de 8h", pago: true, nivel: 0, peso: 2, areas: ["rh"],
    link: "https://grow.google/people-management-essentials/", gancho: "É certificado do Google de gestão de pessoas, disponível em português.",
    aprende: "A definir metas, dar feedback e montar equipes." },
  { id: "ai-fluency-educators", nome: "AI Fluency for Educators", emissor: "Anthropic", ia: true, horas: 3, tempo: "cerca de 3h", pago: false, nivel: 0, peso: 3, areas: ["educacao"],
    link: "https://anthropic.skilljar.com/ai-fluency-for-educators", gancho: "É o curso da Anthropic feito pra docentes e designers instrucionais.",
    aprende: "A aplicar fluência em IA no desenho de cursos, materiais e avaliações." },
  { id: "teaching-ai-fluency", nome: "Teaching AI Fluency", emissor: "Anthropic", ia: true, horas: 3, tempo: "cerca de 3h", pago: false, nivel: 1, peso: 2, areas: ["educacao"],
    link: "https://anthropic.skilljar.com/teaching-ai-fluency", gancho: "Mostra que você sabe ensinar o uso de IA, e não só usar.",
    aprende: "A ensinar e avaliar fluência em IA nas suas turmas." },
  { id: "ai-fluency-pk12", nome: "AI Fluency for pK–12 Educators", emissor: "Anthropic", ia: true, horas: 3, tempo: "cerca de 3h", pago: false, nivel: 0, peso: 2, areas: ["educacao"],
    link: "https://anthropic.skilljar.com/ai-fluency-for-pk12-educators", gancho: "É a versão do curso da Anthropic pra professores da educação básica.",
    aprende: "A usar IA com responsabilidade pra apoiar a aprendizagem dos alunos." },
  { id: "google-genai-educators", nome: "Generative AI for Educators with Gemini", emissor: "Google", ia: true, horas: 2, tempo: "cerca de 2h", pago: false, nivel: 0, peso: 2, areas: ["educacao"],
    link: "https://grow.google/ai-for-educators/", gancho: "É certificado gratuito do Google feito pra professores.",
    aprende: "A economizar tempo, personalizar o ensino e criar atividades com o Gemini." },
  { id: "google-gemini-educator", nome: "Educador Certificado do Gemini", emissor: "Google for Education", ia: true, horas: 4, tempo: "cerca de 4h", pago: false, nivel: 0, peso: 3, areas: ["educacao"],
    link: "https://edu.google.com/intl/ALL_br/learning-center/certifications/", gancho: "É certificação oficial do Google em IA pra educadores, gratuita e com prova em português.",
    aprende: "A usar o Gemini em planos de aula e a aplicar IA com responsabilidade na escola." },
  { id: "avasus-ia-saude", nome: "Introdução à Inteligência Artificial Aplicada à Área da Saúde", emissor: "AVASUS (UFRN)", ia: true, horas: 30, tempo: "cerca de 30h", pago: false, nivel: 0, peso: 3, areas: ["saude"],
    link: "https://avasus.ufrn.br/local/avasplugin/cursos/curso.php?id=812", gancho: "É curso em português de universidade federal, na plataforma de formação do SUS.",
    aprende: "Os fundamentos de IA e como ela apoia diagnóstico e decisão clínica." },
  { id: "google-ai-healthcare", nome: "Google AI for Healthcare Professionals", emissor: "Google (Coursera)", ia: true, horas: 5, tempo: "cerca de 5h", pago: true, nivel: 0, peso: 3, areas: ["saude"],
    link: "https://www.coursera.org/professional-certificates/google-ai-for-healthcare-professionals", gancho: "É certificado do Google feito pra médicos, enfermeiros, farmacêuticos e gestores.",
    aprende: "A usar IA em tarefas administrativas, comunicação com pacientes e estudo." },
  { id: "stanford-ai-healthcare", nome: "AI in Healthcare", emissor: "Stanford Online (Coursera)", ia: true, horas: 60, tempo: "cerca de 60h", pago: true, nivel: 1, peso: 3, areas: ["saude"],
    link: "https://www.coursera.org/specializations/ai-healthcare", gancho: "É certificado de Stanford, referência em IA aplicada à saúde.",
    aprende: "A entender dados clínicos e a avaliar aplicações de IA em saúde." },
  { id: "dlai-ai-medicine", nome: "AI for Medicine", emissor: "DeepLearning.AI (Coursera)", ia: true, horas: 72, tempo: "cerca de 72h", pago: true, nivel: 2, peso: 3, areas: ["saude"],
    link: "https://www.coursera.org/specializations/ai-for-medicine", gancho: "É formação técnica pra quem pesquisa ou desenvolve IA em saúde.",
    aprende: "A construir modelos de IA pra diagnóstico, prognóstico e tratamento." },
  { id: "nida-gcp", nome: "Good Clinical Practice", emissor: "NIDA (NIH)", ia: false, horas: 6, tempo: "cerca de 6h", pago: false, nivel: 0, peso: 2, areas: ["saude"],
    link: "https://gcp.nidatraining.org/", gancho: "Certificado de Boas Práticas Clínicas é pedido em equipes de pesquisa clínica.",
    aprende: "A conduzir pesquisa com seres humanos segundo as Boas Práticas Clínicas." },
  { id: "enap-lgpd", nome: "Introdução à Lei Brasileira de Proteção de Dados Pessoais", emissor: "ENAP", ia: false, horas: 10, tempo: "cerca de 10h", pago: false, nivel: 0, peso: 2, areas: ["saude","direito","rh"],
    link: "https://www.escolavirtual.gov.br/cursos/introducao-a-lei-brasileira-de-protecao-de-dados-pessoais", gancho: "Quem usa IA com dados de pessoas precisa mostrar que conhece a LGPD.",
    aprende: "A aplicar os fundamentos da LGPD ao tratamento de dados pessoais." },
  { id: "vanderbilt-legal-primer", nome: "Generative AI for Legal Services Primer", emissor: "Vanderbilt (Coursera)", ia: true, horas: 4, tempo: "cerca de 4h", pago: true, nivel: 0, peso: 2, areas: ["direito"],
    link: "https://www.coursera.org/learn/generative-ai-for-legal-services-primer", gancho: "É curso curto de universidade conhecida, feito pra serviços jurídicos.",
    aprende: "A usar IA generativa em tarefas jurídicas com atenção a ética e privacidade." },
  { id: "vanderbilt-prompt-law", nome: "Prompt Engineering for Law", emissor: "Vanderbilt (Coursera)", ia: true, horas: 30, tempo: "cerca de 30h", pago: true, nivel: 0, peso: 3, areas: ["direito"],
    link: "https://www.coursera.org/specializations/prompt-engineering-for-law", gancho: "É especialização de universidade conhecida em IA pro direito.",
    aprende: "A escrever prompts pra trabalho jurídico e criar assistentes próprios." },
  { id: "lund-ai-law", nome: "AI & Law", emissor: "Lund University (Coursera)", ia: true, horas: 16, tempo: "cerca de 16h", pago: true, nivel: 0, peso: 2, areas: ["direito"],
    link: "https://www.coursera.org/learn/ai-law", gancho: "É curso de faculdade de direito europeia sobre IA e direito.",
    aprende: "Como a IA afeta áreas do direito e a prática jurídica." },
  { id: "clio-legal-ai", nome: "The Legal AI Fundamentals Certification", emissor: "Clio", ia: true, horas: 2, tempo: "cerca de 2h", pago: false, nivel: 0, peso: 2, areas: ["direito"],
    link: "https://www.clio.com/resources/ai-for-lawyers/legal-ai-fundamentals-certification/", gancho: "É certificado gratuito pra quem é do jurídico e está começando em IA.",
    aprende: "A aplicar IA no escritório: prompts, segurança e política de uso." },
  { id: "iapp-aigp", nome: "AIGP: Artificial Intelligence Governance Professional", emissor: "IAPP", ia: true, horas: 40, tempo: "cerca de 40h de estudo", pago: true, nivel: 1, peso: 3, areas: ["direito"],
    link: "https://iapp.org/certify/aigp/", gancho: "É a credencial internacional de governança de IA pra jurídico, compliance e privacidade.",
    aprende: "A aplicar governança de IA: leis, gestão de risco e ciclo de vida dos sistemas." },
  { id: "mathworks-ml-onramp", nome: "Machine Learning Onramp", emissor: "MathWorks", ia: true, horas: 2, tempo: "cerca de 2h", pago: false, nivel: 0, peso: 2, areas: ["engenharia"],
    link: "https://matlabacademy.mathworks.com/details/machine-learning-onramp/machinelearning", gancho: "MATLAB é padrão em engenharia, e o certificado mostra a primeira aplicação prática de IA.",
    aprende: "A treinar e avaliar modelos de classificação com dados reais." },
  { id: "mathworks-dl-onramp", nome: "Deep Learning Onramp", emissor: "MathWorks", ia: true, horas: 2, tempo: "cerca de 2h", pago: false, nivel: 0, peso: 2, areas: ["engenharia"],
    link: "https://matlabacademy.mathworks.com/details/deep-learning-onramp/deeplearning", gancho: "É a base pra inspeção visual e análise de sinais de sensores.",
    aprende: "A usar redes neurais pra classificar imagens e sinais." },
  { id: "umich-ai-mech", nome: "AI for Mechanical Engineers", emissor: "University of Michigan (Coursera)", ia: true, horas: 24, tempo: "cerca de 24h", pago: true, nivel: 2, peso: 3, areas: ["engenharia"],
    link: "https://www.coursera.org/specializations/ai-for-mechanical-engineers", gancho: "É certificado de universidade de referência, feito pra engenharia mecânica.",
    aprende: "A aplicar IA em projeto, otimização e robótica." },
  { id: "glasgow-applied-ai", nome: "Applied AI for Engineers and Scientists: Foundations", emissor: "University of Glasgow (Coursera)", ia: true, horas: 41, tempo: "cerca de 41h", pago: true, nivel: 1, peso: 3, areas: ["engenharia"],
    link: "https://www.coursera.org/specializations/matlab", gancho: "É trilha universitária de IA pensada pra engenheiros.",
    aprende: "A programar em MATLAB pra IA e machine learning em problemas de engenharia." },
  { id: "mathworks-predictive", nome: "Predicting Failures with Machine Learning", emissor: "MathWorks (edX)", ia: true, horas: 12, tempo: "cerca de 12h", pago: true, nivel: 2, peso: 2, areas: ["engenharia"],
    link: "https://www.edx.org/learn/engineering/mathworks-machine-learning-for-predictive-maintenance", gancho: "Manutenção preditiva é uma das aplicações de IA mais diretas na indústria.",
    aprende: "A prever falhas de equipamentos a partir de dados de sensores." },
  { id: "buffalo-digital-mfg", nome: "Digital Manufacturing & Design Technology", emissor: "University at Buffalo (Coursera)", ia: false, horas: 160, tempo: "cerca de 4 meses", pago: true, nivel: 0, peso: 2, areas: ["engenharia"],
    link: "https://www.coursera.org/specializations/digital-manufacturing-design-technology", gancho: "É formação de base em Indústria 4.0, com certificado de universidade.",
    aprende: "Manufatura digital, fio digital e análise de dados de fábrica." },
  { id: "six-sigma-yb", nome: "Six Sigma Yellow Belt", emissor: "Kennesaw State University (Coursera)", ia: false, horas: 40, tempo: "cerca de 40h", pago: true, nivel: 0, peso: 2, areas: ["engenharia"],
    link: "https://www.coursera.org/specializations/six-sigma-fundamentals", gancho: "Six Sigma é pedido em qualidade, produção e melhoria contínua.",
    aprende: "A aplicar o DMAIC e as ferramentas básicas de qualidade." }
];
