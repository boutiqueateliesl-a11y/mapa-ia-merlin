# LP + quiz do Merlin (v1)

Site estático, sem build: HTML + CSS + JS puro. Abre rápido no 4G e publica em qualquer hospedagem.

## Onde mexer

| Quero trocar… | Arquivo |
|---|---|
| Destino dos leads, URL da oferta, checkout, vídeo, pixel/GTM, @ da assinatura | `js/config.js` |
| Perguntas, áreas, falas do Merlin e catálogo de certificados | `js/dados.js` |
| Catálogo de competências (200 skills, plugins e repositórios) | `js/catalogo-competencias.js` |
| Regras que escolhem as cartas (pesos) | `js/logica.js` |
| Cores, tamanhos, animações | `css/estilo.css` |
| Texto da tela inicial | `index.html` |
| Política de privacidade (modelo com [colchetes] pra preencher) | `privacidade.html` |

**Mascote:** salve o arquivo em `assets/merlin-perfil-v1.png`. A página passa a usar ele sozinha
(na tela e na imagem do story). Enquanto não existir, entra o Merlin provisório (`assets/merlin.svg`).

**Foco:** o quiz é para profissionais de marketing e áreas vizinhas (publicidade, social, copy, tráfego, SEO, CRM, dados, design, audiovisual, vídeo com IA, vídeo por código, sites, e-commerce).

**Catálogo de competências:** 200 repositórios do GitHub em 15 categorias. Validação feita em 18/dez/2026 pela API do GitHub:
público, não arquivado, atualizado nos últimos 6 meses e com pelo menos 300 estrelas. Isso não é auditoria de código:
skill e conector de terceiros devem ser lidos antes de instalar. Para adicionar um item, copie uma linha e preencha com o
número real de estrelas. Cada área do quiz aponta para categorias em `AREAS` (`cats` e `catsApoio`) no `js/dados.js`.

**Catálogo de certificados:** 31 certificados (9 de IA e 22 da profissão) em `js/dados.js`. Os links foram conferidos em
18/dez/2026; o da Meta bloqueia checagem automática. Tempo e preço são aproximados: confira no link oficial.
Se você tiver a planilha `certificados-ia-por-profissao.xlsx`, dá para trocar mantendo os mesmos campos.

## Testar no computador

    node servidor-local.cjs

Abra http://localhost:4173. Para ver um resultado de exemplo sem responder: http://localhost:4173/?demo=1
Para ver outra área: `?demo=1&area=seo&ia=2` (ids das áreas em `js/dados.js`).

## Leads + e-mail com o mapa (planilha do Google + Resend)

O site manda cada lead para um script seu. O script grava a linha na planilha e envia o Mapa de IA por e-mail, com os links dos 3 certificados e das 3 habilidades. O script está em `automacao/planilha-e-email.gs`.

**1. Resend (envio pelo domínio)**
1. Crie a conta em resend.com e adicione o domínio `merlincertificados.com.br`.
2. Ele mostra os registros de DNS. Crie cada um na Locaweb (Zona de DNS → Adicionar Entrada) e clique em verificar no Resend.
3. Em **API Keys**, crie uma chave com permissão só de envio. Ela começa com `re_`.

**2. Planilha e script**
1. Crie uma planilha no Google Planilhas. Menu **Extensões → Apps Script**.
2. Apague o que estiver lá e cole o conteúdo de `automacao/planilha-e-email.gs`.
3. No topo, cole a chave do Resend em `RESEND_CHAVE` e, se quiser receber as respostas, seu e-mail em `RESPONDER_PARA`.
4. Teste: escolha a função `testarEnvio` e clique em **Executar**. O Google pede autorização na primeira vez. Deve chegar um e-mail de exemplo na sua conta.
5. **Implantar → Nova implantação → App da Web**. Executar como: **Eu**. Quem pode acessar: **Qualquer pessoa**.
6. Copie a URL que termina em `/exec` e cole em `webhookUrl` no `js/config.js`.

Depois de mudar o script, é preciso **Implantar → Gerenciar implantações → editar → Nova versão**, senão a versão antiga continua no ar.

**O que fica na planilha**
- Aba `leads`: data, nome, WhatsApp, e-mail, as respostas das 17 perguntas, os 3 certificados, as 3 habilidades, UTMs e a coluna `email_enviado` (enviado, repetido, falhou).
- Aba `lista_espera`: quem clicou no botão de compra enquanto não há checkout.

**Travas do script**
- Um e-mail por endereço a cada 6 horas e no máximo `LIMITE_POR_DIA` envios por dia.
- Só aceita links `https` e escapa todo texto, porque a URL do script é pública.
- A chave do Resend fica só no script. Nunca a coloque no site nem no repositório.

A frase do Merlin "uma cópia já foi pro seu e-mail" só aparece quando `webhookUrl` está preenchido. O nome do canal fica em `copiaEnviadaPor`.

## Eventos de conversão

Todo evento vai para `window.dataLayer` (GTM), para `gtag` e `fbq` se existirem, e para `eventosUrl` se preenchido.
Todos levam os campos UTM (`utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`, `fbclid`, `gclid`).

| Evento | Quando |
|---|---|
| `quiz_inicio` | clique em "Montar meu Mapa de IA" |
| `quiz_pergunta` (`numero`, `pergunta`) | cada pergunta respondida |
| `lead_capturado` | formulário enviado (no Meta vira `Lead`) |
| `resultado_visto` | cartas na tela |
| `clique_oferta` | botão da ponte |
| `baixar_mapa`, `compartilhar_mapa`, `clique_carta`, `clique_checkout` | extras |

Preencha `gtmId` e/ou `metaPixelId` no `js/config.js` para carregar as tags. As UTMs também são
repassadas na URL da oferta e do checkout.

## Publicar

Qualquer hospedagem de site estático serve. Suba a pasta inteira (menos `prints/`, `.claude/`,
`servidor-local.cjs` e `gerar-merlin.cjs`, que são só de apoio).

- **Netlify (mais simples):** entre em app.netlify.com/drop e arraste a pasta. Depois ligue seu domínio.
- **Vercel / Cloudflare Pages / GitHub Pages:** crie um projeto apontando pra pasta, sem comando de build.
- **Hospedagem comum (Hostinger etc.):** envie os arquivos para `public_html` pelo gerenciador de arquivos.

No link do direct use UTM, por exemplo:
`https://seudominio.com/?utm_source=instagram&utm_medium=direct&utm_campaign=reel-certificados`

## Antes de publicar

- [ ] Colocar o mascote oficial em `assets/`.
- [ ] Conferir tempo e preço dos certificados nos links oficiais.
- [ ] Preencher `webhookUrl` e fazer um lead de teste.
- [ ] Preencher a política de privacidade (trechos entre colchetes).
- [ ] Trocar `ofertaUrl`, `checkoutUrl`, `videoOfertaUrl` e `assinatura`.

## Painel do funil ao vivo

O mesmo script da planilha serve um painel animado com o funil em tempo real (visitas, etapas, quem está no site agora, e-mails do dia).

- A página fica em `automacao/painel.html`. Aberta pelo site, ela roda em modo demonstração, com números inventados.
- Os números reais só aparecem pela implantação privada do Apps Script ("Painel ao vivo (privado)", acesso "Somente eu"): é preciso estar logado na conta Google dona da planilha.
- O painel só recebe contagens e a etapa de cada visita. Nome, e-mail e WhatsApp não saem da planilha.
- Ele busca dados a cada 20 segundos e só enquanto a aba está aberta e visível.
- Se mudar `automacao/painel.html`, rode o gerador que embute a página no `.gs`, cole o `.gs` no Apps Script e publique uma nova versão da implantação do painel.
