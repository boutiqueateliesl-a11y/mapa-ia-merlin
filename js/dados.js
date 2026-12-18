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
  { id: "outro", rotulo: "Outra área do marketing", abertura: "", cats: ["mkt"], catsApoio: ["copy", "social", "auto"] }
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
    titulo: "Qual é a sua área no marketing?",
    ajuda: "Pode marcar até 3. A primeira que você marcar é a principal.",
    grupos: [{ chave: "areas", tipo: "multi", max: 3, opcoes: window.AREAS.map(function (a) { return { id: a.id, rotulo: a.rotulo }; }) }],
    campo: { chave: "areaOutro", rotulo: "Qual é a outra área?", placeholder: "Ex.: eventos, influência, trade", mostrarSe: "outro" },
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
      { id: "google_ads", rotulo: "Google Ads" },
      { id: "google_analytics", rotulo: "Google Analytics" },
      { id: "meta", rotulo: "Meta (Blueprint)" },
      { id: "hubspot", rotulo: "HubSpot" },
      { id: "rd", rotulo: "RD Station" },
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
    id: "resultado",
    fala: "Pense em algo que você mostraria numa entrevista.",
    titulo: "Qual resultado seu dá mais orgulho?",
    ajuda: "Toque em um exemplo ou escreva o seu, com número se tiver.",
    campo: {
      chave: "resultado", rotulo: "Seu resultado", placeholder: "Ex.: baixei o custo por lead em 30%",
      sugestoes: ["Bati meta de leads", "Fiz um perfil crescer", "Criei campanha que vendeu", "Organizei um processo bagunçado", "Entreguei um projeto no prazo"],
      sugestoesPorArea: {
        marketing: ["Bati meta de leads", "Lancei um produto", "Aumentei as vendas de um canal", "Organizei o funil", "Reduzi o custo de aquisição"],
        publicidade: ["Criei campanha que vendeu", "Ganhei uma concorrência", "Tive campanha premiada", "Aumentei o reconhecimento da marca", "Entreguei campanha no prazo apertado"],
        social: ["Fiz um perfil crescer", "Tive um post que viralizou", "Aumentei o engajamento", "Gerei vendas pelo Instagram", "Organizei o calendário de conteúdo"],
        copy: ["Escrevi página que converteu", "Aumentei a taxa de abertura", "Escrevi anúncio que vendeu", "Criei o tom de voz da marca", "Escrevi um lançamento"],
        trafego: ["Baixei o custo por lead", "Aumentei o ROAS", "Escalei uma conta", "Bati meta de vendas", "Recuperei uma conta que ia mal"],
        seo: ["Coloquei página no topo do Google", "Aumentei o tráfego orgânico", "Recuperei um site que caiu", "Gerei leads por conteúdo", "Organizei o blog"],
        crm: ["Aumentei a taxa de abertura", "Montei uma régua que vendeu", "Reativei clientes parados", "Reduzi o cancelamento", "Organizei a base de contatos"],
        dados: ["Montei um painel que o time usa", "Achei onde o dinheiro vazava", "Automatizei um relatório", "Provei o resultado de uma campanha", "Organizei as métricas"],
        design: ["Criei uma identidade visual", "Fiz peça que performou", "Redesenhei uma página que converteu mais", "Montei um padrão visual", "Entreguei alto volume no prazo"],
        audiovisual: ["Editei vídeo que viralizou", "Entreguei vídeos que performaram", "Reduzi o tempo de edição", "Produzi uma campanha em vídeo", "Montei um canal do zero"],
        video_ia: ["Fiz vídeo com IA que performou", "Reduzi o custo de produção", "Criei imagens de campanha com IA", "Entreguei mais rápido com IA", "Montei um fluxo de produção"],
        video_codigo: ["Fiz vídeo de lançamento", "Criei um modelo de vídeo reutilizável", "Automatizei a produção de vídeos", "Entreguei motion no prazo", "Fiz animação que explicou o produto"],
        web: ["Subi um site que converte", "Aumentei a conversão de uma página", "Deixei o site mais rápido", "Entreguei landing page em poucos dias", "Refiz um site antigo"],
        ecommerce: ["Aumentei as vendas da loja", "Aumentei o ticket médio", "Reduzi carrinho abandonado", "Vendi bem numa data promocional", "Organizei o catálogo"]
      }
    },
    reacaoPadrao: "Isso vai para o seu mapa."
  },
  {
    id: "gosto",
    fala: "Sem resposta certa. Só o que você curte.",
    titulo: "O que você mais gosta de fazer no trabalho?",
    grupos: [{ chave: "gosto", tipo: "unica", opcoes: [
      { id: "criar", rotulo: "Criar" },
      { id: "organizar", rotulo: "Organizar" },
      { id: "analisar", rotulo: "Analisar" },
      { id: "ensinar", rotulo: "Ensinar" },
      { id: "atender", rotulo: "Atender clientes" },
      { id: "automatizar", rotulo: "Automatizar tarefas" }
    ] }],
    reacaoPadrao: "Combina com o que eu estou montando."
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
   gancho: linha "Por que conta" da carta.
   aprende: linha "O que você aprende" da carta. */
window.CERTIFICADOS = [
  // --- IA ---
  { id: "claude-101", nome: "Claude 101", emissor: "Anthropic", ia: true, horas: 2, tempo: "cerca de 2h", pago: false, nivel: 0, peso: 1, areas: ["todas"],
    link: "https://anthropic.skilljar.com/claude-101", gancho: "É o começo mais curto pra usar o Claude nas tarefas do dia a dia.",
    aprende: "A usar o Claude pra escrever, resumir e analisar no dia a dia." },
  { id: "ai-fluency", nome: "AI Fluency: Framework & Foundations", emissor: "Anthropic", ia: true, horas: 4, tempo: "cerca de 4h", pago: false, nivel: 0, peso: 2,
    areas: ["marketing", "publicidade", "copy", "social", "crm", "outro"],
    link: "https://anthropic.skilljar.com/ai-fluency-framework-foundations", gancho: "Ensina a delegar pra IA e a conferir o que ela entrega, com critério.",
    aprende: "A delegar tarefas pra IA, descrever bem o que quer e avaliar o que ela entrega." },
  { id: "claude-code-in-action", nome: "Claude Code in Action", emissor: "Anthropic", ia: true, horas: 3, tempo: "cerca de 3h", pago: false, nivel: 1, peso: 2,
    areas: ["web", "video_codigo", "dados", "audiovisual", "seo"],
    link: "https://anthropic.skilljar.com/claude-code-in-action", gancho: "É a base pra instalar e usar as skills e plugins do seu mapa.",
    aprende: "A usar o Claude Code pra automatizar tarefas e criar arquivos e páginas." },
  { id: "google-intro-genai", nome: "Introduction to Generative AI", emissor: "Google Cloud", ia: true, horas: 1, tempo: "cerca de 45 min", pago: false, nivel: 0, peso: 1, areas: ["todas"],
    link: "https://www.cloudskillsboost.google/course_templates/536", gancho: "Você sai com um selo do Google e o vocabulário que as vagas usam.",
    aprende: "O que é IA generativa, como funciona e onde ela se aplica." },
  { id: "google-ai-essentials", nome: "Google AI Essentials", emissor: "Google", ia: true, horas: 8, tempo: "menos de 10h", pago: true, nivel: 0, peso: 3,
    areas: ["marketing", "publicidade", "social", "copy", "design", "ecommerce", "outro"],
    link: "https://grow.google/ai-essentials/", gancho: "É um dos nomes que recrutador mais reconhece em IA pra quem não é técnico.",
    aprende: "A escrever bons prompts e usar IA com responsabilidade nas tarefas do trabalho." },
  { id: "ms-linkedin-genai", nome: "Career Essentials in Generative AI", emissor: "Microsoft + LinkedIn", ia: true, horas: 5, tempo: "cerca de 5h", pago: false, nivel: 0, peso: 2,
    areas: ["marketing", "crm", "dados", "ecommerce", "trafego"],
    link: "https://www.linkedin.com/learning/paths/career-essentials-in-generative-ai-by-microsoft-and-linkedin", gancho: "O certificado já entra direto no seu perfil do LinkedIn.",
    aprende: "Os conceitos de IA generativa e como usar no trabalho com ética." },
  { id: "openai-academy", nome: "OpenAI Academy", emissor: "OpenAI", ia: true, horas: 3, tempo: "cerca de 3h", pago: false, nivel: 1, peso: 2,
    areas: ["copy", "social", "publicidade", "design", "video_ia"],
    link: "https://academy.openai.com/", gancho: "Trilhas práticas de quem faz o ChatGPT, pra quem já usa e quer método.",
    aprende: "A usar o ChatGPT com método em tarefas de trabalho." },
  { id: "hubspot-ai-marketers", nome: "AI for Marketers", emissor: "HubSpot Academy", ia: true, horas: 2, tempo: "cerca de 2h", pago: false, nivel: 0, peso: 2,
    areas: ["marketing", "social", "copy", "crm", "trafego", "seo", "ecommerce", "publicidade", "outro"],
    link: "https://academy.hubspot.com/courses/ai-for-marketers", gancho: "É IA aplicada direto em tarefa de marketing, com nome conhecido no mercado.",
    aprende: "A usar IA em conteúdo, campanhas e análise de marketing." },
  { id: "salesforce-ai-associate", nome: "Salesforce Certified AI Associate", emissor: "Salesforce", ia: true, horas: 15, tempo: "cerca de 15h + prova", pago: true, nivel: 1, peso: 3,
    areas: ["crm", "dados"],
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
    aprende: "A construir sites responsivos no Webflow, sem depender de dev." }
];
