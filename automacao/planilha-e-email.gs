/* ============================================================
   MERLIN · planilha de leads + e-mail com o Mapa de IA
   Cole este arquivo em: Google Planilhas → Extensões → Apps Script.
   Ele faz duas coisas a cada lead que o site envia:
     1) grava uma linha na aba "leads" da planilha;
     2) manda o Mapa de IA por e-mail, pelo Resend, com os links.
   Passo a passo completo: LEIA-ME.md, seção "Leads + e-mail".
   ============================================================ */

// ---- Preencha só estas linhas ----
var RESEND_CHAVE = "COLE_AQUI_A_CHAVE_DO_RESEND";            // começa com "re_". Nunca coloque essa chave no site.
var REMETENTE    = "Merlin <merlin@merlincertificados.com.br>"; // precisa ser do domínio verificado no Resend
var RESPONDER_PARA = "";                                       // seu e-mail, pra receber as respostas. Vazio = sem resposta.
var SITE         = "https://merlincertificados.com.br/";
var LIMITE_POR_DIA = 90;                                       // trava de segurança (plano gratuito do Resend: ~100/dia)
// ----------------------------------

function doPost(e) {
  var dados;
  try { dados = JSON.parse(e.postData.contents); } catch (err) { return resposta("json invalido"); }
  if (!dados || typeof dados !== "object") return resposta("vazio");

  if (dados.tipo === "visita") { gravarVisita(dados); return resposta("ok"); }

  var mapa = dados.mapa; delete dados.mapa;        // o mapa vai no e-mail, não na planilha
  gravar(dados);

  if (dados.tipo === "lead" && mapa && emailValido(dados.email)) {
    try {
      var status = enviarMapa(dados, mapa);
      anotar(dados, status);
    } catch (err) { anotar(dados, "erro: " + err); }
  }
  return resposta("ok");
}

function resposta(t) { return ContentService.createTextOutput(t); }

/* ---------- planilha ---------- */
function abaDe(tipo) {
  var nome = tipo === "evento" ? "eventos" : tipo === "lista_espera" ? "lista_espera" : "leads";
  var p = SpreadsheetApp.getActiveSpreadsheet();
  return p.getSheetByName(nome) || p.insertSheet(nome);
}

function gravar(dados) {
  var trava = LockService.getScriptLock(); trava.waitLock(20000);
  try {
    var aba = abaDe(dados.tipo);
    var cab = aba.getLastColumn() ? aba.getRange(1, 1, 1, aba.getLastColumn()).getValues()[0] : [];
    Object.keys(dados).forEach(function (k) { if (cab.indexOf(k) < 0) cab.push(k); });
    aba.getRange(1, 1, 1, cab.length).setValues([cab]);
    aba.appendRow(cab.map(function (k) { return celula(dados[k]); }));
  } finally { trava.releaseLock(); }
}

// Texto que começa com = + - @ viraria fórmula na planilha. O apóstrofo força texto.
function celula(v) {
  var t = v == null ? "" : String(v).slice(0, 2000);
  return /^[=+\-@]/.test(t) ? "'" + t : t;
}

// Escreve na coluna "email_enviado" da última linha daquele e-mail.
function anotar(dados, status) {
  var trava = LockService.getScriptLock(); trava.waitLock(20000);
  try {
    var aba = abaDe("lead"), cab = aba.getRange(1, 1, 1, aba.getLastColumn()).getValues()[0];
    var col = cab.indexOf("email_enviado") + 1;
    if (!col) { col = cab.length + 1; aba.getRange(1, col).setValue("email_enviado"); }
    var colEmail = cab.indexOf("email") + 1, ultima = aba.getLastRow();
    for (var l = ultima; l > 1 && l > ultima - 30; l--) {
      if (String(aba.getRange(l, colEmail).getValue()).toLowerCase() === String(dados.email).toLowerCase()) { aba.getRange(l, col).setValue(status); return; }
    }
  } finally { trava.releaseLock(); }
}

/* ---------- funil: uma linha por visita, atualizada conforme a pessoa avança ---------- */
var COL_VISITA = ["sid", "inicio", "atualizado", "ordem", "etapa", "area", "play", "oferta", "compra", "utm_source", "utm_medium", "utm_campaign", "utm_content", "pagina", "voltou_email"];
var N_PERGUNTAS = 17;

function etapasDoFunil() {
  var e = ["Abriu a página", "Começou o quiz"];
  for (var i = 1; i <= N_PERGUNTAS; i++) e.push("Respondeu a pergunta " + i);
  e.push("Deixou o contato", "Viu o resultado");
  return e;
}

function gravarVisita(d) {
  if (typeof d.sid !== "string" || !/^[a-z0-9]{10,24}$/.test(d.sid)) return;
  var ordem = Math.floor(Number(d.ordem));
  if (!(ordem >= 0 && ordem <= N_PERGUNTAS + 3)) return;
  var sim = function (v) { return v === "sim" ? "sim" : ""; };
  var agora = Utilities.formatDate(new Date(), "America/Sao_Paulo", "yyyy-MM-dd HH:mm:ss");
  var trava = LockService.getScriptLock(); trava.waitLock(20000);
  try {
    var p = SpreadsheetApp.getActiveSpreadsheet(), aba = p.getSheetByName("visitas");
    if (!aba) { aba = p.insertSheet("visitas"); aba.getRange(1, 1, 1, COL_VISITA.length).setValues([COL_VISITA]); aba.setFrozenRows(1); }
    if (aba.getRange(1, COL_VISITA.length).getValue() !== "voltou_email") aba.getRange(1, COL_VISITA.length).setValue("voltou_email");
    var achou = aba.getLastRow() > 1 ? aba.getRange(2, 1, aba.getLastRow() - 1, 1).createTextFinder(d.sid).matchEntireCell(true).findNext() : null;
    if (achou) {
      var l = achou.getRow(), atual = aba.getRange(l, 1, 1, COL_VISITA.length).getValues()[0];
      var maior = Math.max(Number(atual[3]) || 0, ordem);
      aba.getRange(l, 3, 1, 7).setValues([[agora, maior, etapasDoFunil()[maior], atual[5] || celula(d.area).slice(0, 30),
        atual[6] || sim(d.play), atual[7] || sim(d.oferta), atual[8] || sim(d.compra)]]);
      if (sim(d.volta)) aba.getRange(l, COL_VISITA.length).setValue("sim");
    } else {
      aba.appendRow([d.sid, agora, agora, ordem, etapasDoFunil()[ordem], celula(d.area).slice(0, 30), sim(d.play), sim(d.oferta), sim(d.compra),
        celula(d.utm_source).slice(0, 100), celula(d.utm_medium).slice(0, 100), celula(d.utm_campaign).slice(0, 100), celula(d.utm_content).slice(0, 100), celula(d.pagina).slice(0, 100), sim(d.volta)]);
    }
    if (sim(d.play) || sim(d.oferta) || sim(d.compra) || sim(d.volta)) marcarLead(p, d.sid, sim(d.play), sim(d.oferta), sim(d.compra), sim(d.volta));
  } finally { trava.releaseLock(); }
  // Refaz a aba "funil" no máximo a cada 2 minutos.
  var cache = CacheService.getScriptCache();
  if (!cache.get("funil_ok")) { cache.put("funil_ok", "1", 120); try { atualizarFunil(); } catch (err) {} }
}

// Escreve no lead (aba "leads") se a pessoa deu play, viu a oferta e clicou em comprar. Liga pelo código da visita (sid).
function marcarLead(p, sid, play, oferta, compra, volta) {
  var aba = p.getSheetByName("leads");
  if (!aba || aba.getLastRow() < 2) return;
  var cab = aba.getRange(1, 1, 1, aba.getLastColumn()).getValues()[0], colSid = cab.indexOf("sid") + 1;
  if (!colSid) return;
  var achou = aba.getRange(2, colSid, aba.getLastRow() - 1, 1).createTextFinder(sid).matchEntireCell(true).findNext();
  if (!achou) return;
  [["viu_video", play], ["viu_oferta", oferta], ["clicou_comprar", compra], ["voltou_email", volta]].forEach(function (par) {
    if (!par[1]) return;
    var col = cab.indexOf(par[0]) + 1;
    if (!col) { cab.push(par[0]); col = cab.length; aba.getRange(1, col).setValue(par[0]); }
    aba.getRange(achou.getRow(), col).setValue("sim");
  });
}

// Pode rodar na mão também: escolha "atualizarFunil" e clique em Executar.
function atualizarFunil() {
  var p = SpreadsheetApp.getActiveSpreadsheet(), v = p.getSheetByName("visitas");
  var dados = v && v.getLastRow() > 1 ? v.getRange(2, 4, v.getLastRow() - 1, 6).getValues() : [];   // ordem, etapa, area, play, oferta, compra
  var voltas = v && v.getLastRow() > 1 ? v.getRange(2, COL_VISITA.length, v.getLastRow() - 1, 1).getValues().filter(function (r) { return r[0] === "sim"; }).length : 0;
  var etapas = etapasDoFunil(), chegou = etapas.map(function () { return 0; }), play = 0, oferta = 0, compra = 0;
  dados.forEach(function (r) {
    var o = Math.min(etapas.length - 1, Math.max(0, Number(r[0]) || 0));
    for (var i = 0; i <= o; i++) chegou[i]++;
    if (r[3] === "sim") play++; if (r[4] === "sim") oferta++; if (r[5] === "sim") compra++;
  });
  var nomes = etapas.concat(["Deu play no vídeo", "Viu a oferta", "Clicou em comprar"]), qtd = chegou.concat([play, oferta, compra]);
  var total = qtd[0] || 0, linhas = [["Etapa", "Pessoas", "% de quem abriu", "% da etapa anterior", "Saíram nesta etapa"]];
  nomes.forEach(function (n, i) {
    var ant = i === 0 ? qtd[0] : (i >= etapas.length ? chegou[etapas.length - 1] : qtd[i - 1]);   // play, oferta e compra comparam com "Viu o resultado"
    var prox = i < etapas.length - 1 ? qtd[i + 1] : null;
    linhas.push([n, qtd[i], total ? qtd[i] / total : 0, ant ? qtd[i] / ant : 0, prox == null ? "" : qtd[i] - prox]);
  });
  var f = p.getSheetByName("funil") || p.insertSheet("funil", 0);
  f.clearContents();
  f.getRange(1, 1, linhas.length, 5).setValues(linhas);
  f.getRange(2, 3, linhas.length - 1, 2).setNumberFormat("0%");
  f.getRange(1, 1, 1, 5).setFontWeight("bold"); f.setFrozenRows(1); f.autoResizeColumns(1, 5);
  f.getRange(linhas.length + 3, 1, 1, 2).setValues([["Voltaram pelo link do e-mail", voltas]]);
  f.getRange(linhas.length + 2, 1).setValue("Atualizado em " + Utilities.formatDate(new Date(), "America/Sao_Paulo", "dd/MM/yyyy HH:mm") + ". Cada visita conta uma vez, na etapa mais longe que chegou.");
}

/* ---------- e-mail ---------- */
function emailValido(v) { return typeof v === "string" && v.length < 120 && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(v); }

function enviarMapa(dados, mapa) {
  var cache = CacheService.getScriptCache(), email = dados.email.toLowerCase();
  // 1 e-mail por endereço a cada 6 horas: evita envio repetido e uso do script pra spam.
  if (cache.get("ja:" + email)) return "repetido (não reenviado)";
  var dia = "dia:" + Utilities.formatDate(new Date(), "America/Sao_Paulo", "yyyyMMdd");
  var enviados = Number(cache.get(dia) || 0);
  if (enviados >= LIMITE_POR_DIA) return "limite do dia atingido";

  var nome = String(dados.nome || "").trim().split(/\s+/)[0].slice(0, 30);
  var corpo = {
    from: REMETENTE, to: [dados.email],
    subject: (nome ? nome + ", seu" : "Seu") + " Mapa de IA chegou",
    html: montarHtml(nome, mapa, linkOferta(dados.sid)), text: montarTexto(nome, mapa, linkOferta(dados.sid))
  };
  if (RESPONDER_PARA) corpo.reply_to = RESPONDER_PARA;

  var r = UrlFetchApp.fetch("https://api.resend.com/emails", {
    method: "post", contentType: "application/json", muteHttpExceptions: true,
    headers: { Authorization: "Bearer " + RESEND_CHAVE }, payload: JSON.stringify(corpo)
  });
  var codigo = r.getResponseCode();
  if (codigo >= 200 && codigo < 300) {
    cache.put("ja:" + email, "1", 21600);
    cache.put(dia, String(enviados + 1), 21600);
    return "enviado " + Utilities.formatDate(new Date(), "America/Sao_Paulo", "dd/MM HH:mm");
  }
  return "falhou " + codigo + ": " + r.getContentText().slice(0, 200);
}

function esc(v) { return String(v == null ? "" : v).slice(0, 300).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
// Só aceita link https, pra ninguém usar o script pra mandar link estranho.
function linkOk(v) { return typeof v === "string" && /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/[^\s"<>]*)?$/i.test(v) && v.length < 300 ? v : ""; }
function itens(lista) { return (Array.isArray(lista) ? lista : []).slice(0, 3); }

// Link que abre direto o vídeo no site e liga o clique ao lead (pelo código da visita).
function linkOferta(sid) {
  return SITE + "?oferta=1&utm_source=email&utm_medium=mapa" + (typeof sid === "string" && /^[a-z0-9]{10,24}$/.test(sid) ? "&s=" + sid : "");
}

function montarHtml(nome, mapa, oferta) {
  var roxo = "#7c4dff", creme = "#f6efdc", ouro = "#f5c542", fundo = "#14102a";
  function botao(link, rotulo) {
    return link ? '<p style="margin:12px 0 0"><a href="' + esc(link) + '" style="display:inline-block;background:' + ouro + ";color:" + fundo + ';font-weight:800;text-decoration:none;padding:10px 16px;border-radius:10px">' + rotulo + " →</a></p>" : "";
  }
  function cartao(titulo, meta, texto, link, rotulo) {
    return '<div style="background:#1f1840;border:2px solid ' + roxo + ';border-radius:14px;padding:16px;margin:0 0 12px">' +
      '<p style="margin:0;font-size:18px;font-weight:800;color:' + creme + '">' + titulo + "</p>" +
      (meta ? '<p style="margin:4px 0 0;font-size:14px;color:' + ouro + '">' + meta + "</p>" : "") +
      (texto ? '<p style="margin:8px 0 0;font-size:15px;line-height:1.45;color:' + creme + '">' + texto + "</p>" : "") +
      botao(link, rotulo) + "</div>";
  }
  var certs = itens(mapa.certificados).map(function (c, i) {
    return cartao("0" + (i + 1) + " · " + esc(c.nome), esc(c.emissor) + " · " + esc(c.tempo) + " · " + (c.pago ? "Pago" : "Grátis"),
      c.aprende ? "<b>O que você aprende:</b> " + esc(c.aprende) : "", linkOk(c.link), "Começar este certificado");
  }).join("");
  var comps = itens(mapa.competencias).map(function (c) {
    return cartao(esc(c.nome), esc(c.papel), c.faz ? "<b>Com o Claude, você consegue:</b> " + esc(c.faz) : "", linkOk(c.link), "Ver como usar");
  }).join("");
  function secao(t) { return '<p style="margin:26px 0 12px;font-size:20px;font-weight:800;color:' + creme + '">' + t + "</p>"; }

  return '<div style="background:' + fundo + ';padding:24px 14px;font-family:Montserrat,Arial,Helvetica,sans-serif">' +
    '<div style="max-width:520px;margin:0 auto">' +
    '<p style="margin:0;font-size:13px;font-weight:800;letter-spacing:.14em;color:' + roxo + '">MERLIN</p>' +
    '<p style="margin:10px 0 0;font-size:26px;line-height:1.15;font-weight:800;color:' + creme + '">' + (nome ? esc(nome) + ", este" : "Este") + " é o seu Mapa de IA</p>" +
    '<p style="margin:10px 0 0;font-size:16px;line-height:1.45;color:' + creme + '">Guarde este e-mail: os links dos seus 3 certificados e das 3 habilidades com o Claude estão aqui.</p>' +
    secao("Seus 3 certificados") + certs +
    secao("Bônus: 3 habilidades com o Claude") + comps +
    '<p style="margin:26px 0 0;font-size:15px;line-height:1.45;color:' + creme + '">Comece pelo 01: é o mais rápido de terminar.</p>' +
    '<div style="background:' + creme + ';border-radius:14px;padding:18px;margin:26px 0 0">' +
    '<p style="margin:0;font-size:20px;line-height:1.2;font-weight:800;color:' + fundo + '">Agora coloque isso nas suas candidaturas</p>' +
    '<p style="margin:8px 0 0;font-size:15px;line-height:1.45;color:' + fundo + '">Certificado só ajuda se aparecer no currículo certo, pra vaga certa. Veja em 1 minuto como o Claude prepara o seu currículo e as suas candidaturas.</p>' +
    (linkOk(oferta) ? '<p style="margin:14px 0 0"><a href="' + esc(oferta) + '" style="display:inline-block;background:' + roxo + ';color:#ffffff;font-weight:800;text-decoration:none;padding:12px 18px;border-radius:10px">Ver o vídeo de 1 minuto →</a></p>' : "") +
    "</div>" +
    '<p style="margin:28px 0 0;font-size:12px;line-height:1.5;color:#a79fc9">Você recebeu este e-mail porque pediu o seu Mapa de IA em ' + esc(SITE.replace(/^https:\/\/|\/$/g, "")) + ". Se não foi você, é só ignorar.</p>" +
    "</div></div>";
}

function montarTexto(nome, mapa, oferta) {
  var l = [(nome ? nome + ", este" : "Este") + " é o seu Mapa de IA", "", "SEUS 3 CERTIFICADOS"];
  itens(mapa.certificados).forEach(function (c, i) { l.push("0" + (i + 1) + " · " + c.nome + " (" + c.emissor + ", " + c.tempo + ", " + (c.pago ? "pago" : "grátis") + ")"); if (linkOk(c.link)) l.push(c.link); l.push(""); });
  l.push("BÔNUS: 3 HABILIDADES COM O CLAUDE");
  itens(mapa.competencias).forEach(function (c) { l.push(c.nome); if (linkOk(c.link)) l.push(c.link); l.push(""); });
  l.push("Comece pelo 01: é o mais rápido de terminar.", "", "AGORA COLOQUE ISSO NAS SUAS CANDIDATURAS", "Veja em 1 minuto como o Claude prepara o seu currículo e as suas candidaturas:", linkOk(oferta) || SITE);
  return l.join("\n");
}

/* ---------- teste: escolha "testarEnvio" no menu de funções e clique em Executar ---------- */
function testarEnvio() {
  var para = Session.getActiveUser().getEmail();
  var status = enviarMapa({ nome: "Teste", email: para }, {
    certificados: [{ nome: "Certificado de exemplo", emissor: "Anthropic", tempo: "1 hora", pago: false, aprende: "Texto de exemplo.", link: "https://www.anthropic.com/" }],
    competencias: [{ nome: "Habilidade de exemplo", papel: "Pra sua área", faz: "Texto de exemplo.", link: "https://github.com/anthropics/skills" }]
  });
  Logger.log("Para " + para + ": " + status);
}
