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

## Salvar leads numa planilha do Google (5 minutos)

1. Crie uma planilha no Google Planilhas. Menu **Extensões → Apps Script**.
2. Apague o que estiver lá e cole:

```js
function doPost(e) {
  var dados = JSON.parse(e.postData.contents);
  var aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(dados.tipo === "evento" ? "eventos" : "leads")
    || SpreadsheetApp.getActiveSpreadsheet().insertSheet(dados.tipo === "evento" ? "eventos" : "leads");
  var cab = aba.getLastColumn() ? aba.getRange(1, 1, 1, aba.getLastColumn()).getValues()[0] : [];
  Object.keys(dados).forEach(function (k) { if (cab.indexOf(k) < 0) cab.push(k); });
  aba.getRange(1, 1, 1, cab.length).setValues([cab]);
  aba.appendRow(cab.map(function (k) { return dados[k] == null ? "" : String(dados[k]); }));
  return ContentService.createTextOutput("ok");
}
```

3. **Implantar → Nova implantação → App da Web**. Executar como: **Eu**. Quem pode acessar: **Qualquer pessoa**.
4. Copie a URL que termina em `/exec` e cole em `webhookUrl` no `js/config.js`.

Cada lead vira uma linha com: data, nome, WhatsApp, e-mail, as respostas das 17 perguntas (uma coluna por pergunta, incluindo as 5 notas de 0 a 10), os 3 certificados, as 3 competências e os campos UTM.
Para usar Make, Zapier ou n8n, é só colar a URL do webhook deles no mesmo campo (o envio é um POST com JSON).

Importante: a página **salva** o lead; ela não dispara WhatsApp nem e-mail. O envio do mapa
("Pra onde eu mando seu Mapa?") precisa de uma automação sua em cima da planilha/webhook.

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
