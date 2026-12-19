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

/* ===== PAINEL AO VIVO (início) ===== */
// Painel do funil em tempo real. Só abre pra quem é o dono do script e está logado no Google.
// A página fica em automacao/painel.html; o texto abaixo é gerado a partir dela (não edite aqui).
function donoLogado() {
  try { var a = Session.getActiveUser().getEmail(); return !!a && a === Session.getEffectiveUser().getEmail(); } catch (err) { return false; }
}
function doGet() {
  if (!donoLogado()) return resposta("ok");
  return HtmlService.createHtmlOutput(PAINEL_HTML).setTitle("Merlin · funil ao vivo").addMetaTag("viewport", "width=device-width, initial-scale=1");
}
// Números do painel: só contagens e a etapa de cada visita. Nenhum nome, e-mail ou WhatsApp sai daqui.
function dadosPainel() {
  if (!donoLogado()) return null;
  var cache = CacheService.getScriptCache(), pronto = cache.get("painel");
  if (pronto) return pronto;
  var tz = "America/Sao_Paulo", agora = new Date();
  var hoje = Utilities.formatDate(agora, tz, "yyyy-MM-dd"), ontem = Utilities.formatDate(new Date(agora.getTime() - 864e5), tz, "yyyy-MM-dd");
  var p = SpreadsheetApp.getActiveSpreadsheet(), v = p.getSheetByName("visitas");
  var linhas = v && v.getLastRow() > 1 ? v.getRange(2, 1, v.getLastRow() - 1, COL_VISITA.length).getDisplayValues() : [];
  var novo = function () { var c = []; for (var i = 0; i <= N_PERGUNTAS + 3; i++) c.push(0); return { c: c, play: 0, oferta: 0, compra: 0, volta: 0 }; };
  var H = novo(), T = novo(), horas = [], vivo = [], feed = [], ont = { visitas: 0, leads: 0 };
  for (var h = 0; h < 24; h++) horas.push(0);
  var quando = function (s) { var t = Date.parse(String(s).replace(" ", "T") + "-03:00"); return isNaN(t) ? 0 : t; };
  linhas.forEach(function (r) {
    if (/^teste/.test(r[0]) || /localhost|teste-direto/.test(r[13]) || r[9] === "teste") return;
    var ordem = Math.min(N_PERGUNTAS + 3, Math.max(0, Number(r[3]) || 0)), dia = String(r[1]).slice(0, 10);
    var soma = function (b) { for (var k = 0; k <= ordem; k++) b.c[k]++; if (r[6] === "sim") b.play++; if (r[7] === "sim") b.oferta++; if (r[8] === "sim") b.compra++; if (r[14] === "sim") b.volta++; };
    soma(T);
    if (dia === hoje) { soma(H); var hr = Number(String(r[1]).slice(11, 13)); if (hr >= 0 && hr < 24) horas[hr]++; }
    if (dia === ontem) { ont.visitas++; if (ordem >= N_PERGUNTAS + 2) ont.leads++; }
    var t = quando(r[2]), item = { id: String(r[0]).slice(0, 8), ordem: ordem, area: String(r[5]).slice(0, 30), origem: String(r[9]).slice(0, 20),
      play: r[6] === "sim" ? 1 : 0, oferta: r[7] === "sim" ? 1 : 0, compra: r[8] === "sim" ? 1 : 0, volta: r[14] === "sim" ? 1 : 0, hora: String(r[2]).slice(11, 16), t: t };
    if (t && agora.getTime() - t < 180000) vivo.push(item);
    if (String(r[2]).slice(0, 10) === hoje) feed.push(item);
  });
  feed.sort(function (a, b) { return b.t - a.t; });
  H.horas = horas;
  var enviados = 0, l = p.getSheetByName("leads");
  if (l && l.getLastRow() > 1) {
    var cab = l.getRange(1, 1, 1, l.getLastColumn()).getValues()[0], col = cab.indexOf("email_enviado") + 1, marca = "enviado " + Utilities.formatDate(agora, tz, "dd/MM");
    if (col) l.getRange(2, col, l.getLastRow() - 1, 1).getDisplayValues().forEach(function (r) { if (String(r[0]).indexOf(marca) === 0) enviados++; });
  }
  var saida = JSON.stringify({ agora: Utilities.formatDate(agora, tz, "HH:mm:ss"), hoje: H, tudo: T, ontem: ont, vivo: vivo.slice(0, 60), feed: feed.slice(0, 12), emails: { hoje: enviados, limite: LIMITE_POR_DIA } });
  cache.put("painel", saida, 15);
  return saida;
}
var PAINEL_HTML = "<!doctype html>\n<html lang=\"pt-BR\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<meta name=\"robots\" content=\"noindex\">\n<title>Merlin · funil ao vivo</title>\n<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\">\n<link rel=\"preconnect\" href=\"https://fonts.gstatic.com\" crossorigin>\n<link href=\"https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;800;900&display=swap\" rel=\"stylesheet\">\n<style>\n:root { --fundo:#14102a; --roxo:#7c4dff; --creme:#f6efdc; --ouro:#f5c542;\n  --roxo-25:rgba(124,77,255,.25); --roxo-12:rgba(124,77,255,.12); --creme-60:rgba(246,239,220,.62); --creme-12:rgba(246,239,220,.12); }\n* { box-sizing:border-box; margin:0; }\nhtml { background:var(--fundo); }\nbody { font-family:Montserrat,system-ui,sans-serif; font-weight:500; color:var(--creme); min-height:100vh; padding:16px 14px 40px;\n  background:\n    conic-gradient(rgba(124,77,255,.05) 25%, transparent 0 50%, rgba(124,77,255,.05) 0 75%, transparent 0) 0 0/44px 44px, var(--fundo); }\n.wrap { max-width:1060px; margin:0 auto; display:grid; gap:14px; }\nh1,h2 { font-weight:900; letter-spacing:.02em; }\nh2 { font-size:13px; text-transform:uppercase; letter-spacing:.14em; color:var(--ouro); margin-bottom:12px; }\n.num { font-weight:900; font-variant-numeric:tabular-nums; }\n.caixa { background:rgba(20,16,42,.86); border:3px solid var(--roxo); box-shadow:5px 5px 0 var(--roxo-25); padding:16px; position:relative; }\n\n/* topo */\n.wrap > *, .col > * { min-width:0; }\n.topo { display:flex; align-items:center; gap:12px; flex-wrap:wrap; }\n.topo > div:nth-child(2) { flex:1; min-width:0; }\n.topo img { width:44px; height:55px; image-rendering:pixelated; animation:flutua 2.4s steps(4) infinite; }\n.topo h1 { font-size:20px; line-height:1.1; }\n.vivo { display:inline-flex; align-items:center; gap:7px; font-size:11px; font-weight:800; letter-spacing:.14em; color:var(--ouro); text-transform:uppercase; }\n.vivo i { width:9px; height:9px; background:var(--ouro); animation:pisca 1.1s steps(2) infinite; }\n.vivo.demo { color:var(--creme-60); } .vivo.demo i { background:var(--creme-60); }\n.rel { text-align:right; font-size:12px; color:var(--creme-60); }\n.rel b { display:block; font-size:18px; color:var(--creme); font-weight:900; font-variant-numeric:tabular-nums; }\n.modo { display:flex; border:3px solid var(--roxo); flex:1 0 100%; }\n.modo button { flex:1; }\n.modo button { font:inherit; font-weight:800; font-size:12px; letter-spacing:.08em; text-transform:uppercase; color:var(--creme); background:transparent; border:0; padding:9px 14px; cursor:pointer; min-height:40px; }\n.modo button[aria-pressed=\"true\"] { background:var(--roxo); }\n.modo button:focus-visible, a:focus-visible { outline:3px solid var(--ouro); outline-offset:2px; }\n\n/* fala do Merlin */\n.fala { background:var(--creme); color:var(--fundo); border-color:var(--roxo); font-weight:600; font-size:16px; line-height:1.35; min-height:74px; display:flex; align-items:center; }\n.fala::before { content:\"MERLIN\"; position:absolute; top:-13px; left:12px; background:var(--fundo); color:var(--ouro); font-size:10px; font-weight:900; letter-spacing:.16em; padding:3px 8px; border:2px solid var(--roxo); }\n.fala span { display:inline-block; animation:sobe .3s steps(4); }\n\n/* agora */\n.agora { display:grid; grid-template-columns:auto 1fr; gap:14px; align-items:center; }\n.agora .num { font-size:64px; line-height:.9; color:var(--ouro); }\n.agora p { font-size:15px; font-weight:600; }\n.gente { display:flex; flex-wrap:wrap; gap:6px; margin-top:8px; min-height:16px; }\n.px { width:12px; height:12px; background:var(--creme); animation:pula .9s steps(3) infinite; }\n.px:nth-child(3n) { animation-delay:.3s; } .px:nth-child(3n+1) { animation-delay:.55s; } .px.ouro { background:var(--ouro); }\n\n/* cartões de número */\n.kpis { display:grid; grid-template-columns:repeat(2,1fr); gap:10px; }\n.kpi { border:3px solid var(--roxo); padding:12px; background:var(--roxo-12); }\n.kpi .num { font-size:34px; line-height:1; display:block; }\n.kpi span { font-size:12px; color:var(--creme-60); font-weight:600; display:block; margin-top:6px; }\n.kpi small { font-size:11px; color:var(--ouro); font-weight:800; }\n.kpi.ouro { border-color:var(--ouro); } .kpi.ouro .num { color:var(--ouro); }\n\n/* funil */\n#funil { position:relative; display:grid; gap:9px; }\n.etapa { display:grid; grid-template-columns:1fr auto; gap:2px 10px; align-items:end; }\n.etapa .nome { font-size:13px; font-weight:800; display:flex; align-items:center; gap:6px; flex-wrap:wrap; }\n.etapa .nome .px { width:9px; height:9px; }\n.etapa .qt { font-size:22px; text-align:right; line-height:1; }\n.trilho { grid-column:1/-1; height:22px; background:var(--creme-12); position:relative; overflow:hidden; }\n.barra { height:100%; width:0; background:var(--roxo); transition:width .9s cubic-bezier(.2,.8,.2,1); position:relative; min-width:3px;\n  background-image:repeating-linear-gradient(90deg, transparent 0 14px, rgba(246,239,220,.16) 14px 18px); background-size:36px 100%; animation:corre 1.6s linear infinite; }\n.etapa.fim .barra { background-color:var(--ouro); }\n.etapa.acende .trilho { animation:acende .7s steps(3); }\n.etapa .meta { grid-column:1/-1; display:flex; justify-content:space-between; gap:8px; font-size:11px; color:var(--creme-60); font-weight:600; }\n.etapa .meta b { color:var(--ouro); font-weight:800; }\n.gota { position:absolute; width:10px; height:10px; background:var(--ouro); z-index:3; pointer-events:none; }\n\n/* trilha das 17 */\n.trilha { display:grid; grid-template-columns:repeat(9,1fr); gap:5px; }\n.cel { aspect-ratio:1; border:2px solid var(--roxo); position:relative; display:grid; place-items:center; font-size:13px; font-weight:800; color:var(--creme-60); }\n.cel i { position:absolute; inset:0; background:var(--roxo); opacity:0; transition:opacity .6s; }\n.cel b { position:relative; }\n.cel.tem b { color:var(--creme); }\n.cel.viva { border-color:var(--ouro); animation:pisca-borda 1s steps(2) infinite; }\n.legenda { font-size:12px; color:var(--creme-60); margin-top:10px; line-height:1.4; }\n\n/* horas */\n.horas { display:grid; grid-template-columns:repeat(24,1fr); gap:2px; align-items:end; height:92px; }\n.horas div { background:var(--roxo); min-height:2px; transition:height .8s cubic-bezier(.2,.8,.2,1); }\n.horas div.agora-h { background:var(--ouro); }\n.eixo { display:flex; justify-content:space-between; font-size:10px; color:var(--creme-60); margin-top:6px; font-weight:600; }\n\n/* e-mails */\n.medidor { height:14px; background:var(--creme-12); } .medidor i { display:block; height:100%; background:var(--roxo); width:0; transition:width .9s; }\n.medidor.cheio i { background:var(--ouro); }\n\n/* feed */\n#feed { list-style:none; padding:0; display:grid; gap:8px; }\n#feed li { display:grid; grid-template-columns:auto 1fr; gap:10px; font-size:13px; line-height:1.35; border-left:4px solid var(--roxo); padding:4px 0 4px 10px; }\n#feed li.novo { animation:sobe .35s steps(4); border-left-color:var(--ouro); }\n#feed time { font-weight:800; font-variant-numeric:tabular-nums; color:var(--creme-60); }\n#feed b { font-weight:800; } #feed em { font-style:normal; color:var(--ouro); font-weight:800; }\n.vazio { color:var(--creme-60); font-size:13px; }\n\n@media (min-width:860px) {\n  body { padding:26px; }\n  .wrap { grid-template-columns:1.25fr 1fr; align-items:start; }\n  .topo, .fala { grid-column:1/-1; }\n  .modo { flex:0 0 auto; }\n  .col { display:grid; gap:14px; }\n  .kpis { grid-template-columns:repeat(4,1fr); }\n  .topo h1 { font-size:26px; } .etapa .nome { font-size:14px; }\n}\n@media (max-width:859px) { .col { display:contents; } }\n\n@keyframes pisca { 50% { opacity:.15; } }\n@keyframes pisca-borda { 50% { border-color:var(--roxo); } }\n@keyframes pula { 50% { transform:translateY(-4px); } }\n@keyframes flutua { 50% { transform:translateY(-3px); } }\n@keyframes corre { to { background-position:36px 0; } }\n@keyframes sobe { from { transform:translateY(8px); } }\n@keyframes acende { 0%,100% { box-shadow:none; } 50% { box-shadow:0 0 0 3px var(--ouro); } }\n@media (prefers-reduced-motion: reduce) { *, *::before { animation:none !important; transition:none !important; } }\n</style>\n</head>\n<body>\n<main class=\"wrap\">\n  <header class=\"topo\">\n    <img src=\"https://merlincertificados.com.br/assets/merlin.svg\" alt=\"\">\n    <div>\n      <span class=\"vivo\" id=\"selo\"><i></i><span id=\"selo-txt\">Ao vivo</span></span>\n      <h1>Funil do Mapa de IA</h1>\n    </div>\n    <div class=\"rel\"><b id=\"relogio\">--:--</b><span id=\"idade\">carregando</span></div>\n    <div class=\"modo\" role=\"group\" aria-label=\"Período\">\n      <button type=\"button\" data-modo=\"hoje\" aria-pressed=\"true\">Hoje</button>\n      <button type=\"button\" data-modo=\"tudo\" aria-pressed=\"false\">Tudo</button>\n    </div>\n  </header>\n\n  <p class=\"caixa fala\" aria-live=\"polite\"><span id=\"fala\">Buscando os números na planilha.</span></p>\n\n  <div class=\"col\">\n    <section class=\"caixa agora\" aria-label=\"Pessoas no site agora\">\n      <span class=\"num\" id=\"n-agora\">0</span>\n      <div><p id=\"t-agora\">pessoas no site agora</p><div class=\"gente\" id=\"gente\" aria-hidden=\"true\"></div></div>\n    </section>\n\n    <section class=\"kpis\" aria-label=\"Números do período\">\n      <div class=\"kpi\"><b class=\"num\" id=\"k-visitas\">0</b><span>visitas</span><small id=\"k-visitas-o\"></small></div>\n      <div class=\"kpi\"><b class=\"num\" id=\"k-leads\">0</b><span>deixaram o contato</span><small id=\"k-leads-o\"></small></div>\n      <div class=\"kpi\"><b class=\"num\" id=\"k-oferta\">0</b><span>viram a oferta</span><small id=\"k-oferta-o\"></small></div>\n      <div class=\"kpi ouro\"><b class=\"num\" id=\"k-compra\">0</b><span>clicaram em comprar</span><small id=\"k-compra-o\"></small></div>\n    </section>\n\n    <section class=\"caixa\">\n      <h2>Funil, etapa por etapa</h2>\n      <div id=\"funil\"></div>\n    </section>\n  </div>\n\n  <div class=\"col\">\n    <section class=\"caixa\">\n      <h2>Acontecendo agora</h2>\n      <ul id=\"feed\"><li class=\"vazio\">Esperando o primeiro movimento.</li></ul>\n    </section>\n\n    <section class=\"caixa\">\n      <h2>Onde param nas 17 perguntas</h2>\n      <div class=\"trilha\" id=\"trilha\"></div>\n      <p class=\"legenda\" id=\"trilha-leg\">Quanto mais cheio o quadrado, mais gente parou naquela pergunta. Borda dourada: tem alguém nela agora.</p>\n    </section>\n\n    <section class=\"caixa\">\n      <h2>Visitas de hoje, por hora</h2>\n      <div class=\"horas\" id=\"horas\" role=\"img\" aria-label=\"Visitas por hora\"></div>\n      <div class=\"eixo\"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>23h</span></div>\n    </section>\n\n    <section class=\"caixa\">\n      <h2>E-mails do mapa hoje</h2>\n      <div class=\"medidor\" id=\"medidor\"><i></i></div>\n      <p class=\"legenda\"><b class=\"num\" id=\"e-hoje\">0</b> de <span id=\"e-lim\">90</span> enviados. <span id=\"e-txt\"></span></p>\n    </section>\n  </div>\n</main>\n\n<script>\n(function () {\n  \"use strict\";\n  var $ = function (s) { return document.querySelector(s); };\n  var INTERVALO = 20000;\n  var ETAPAS = [\n    { nome: \"Abriu a página\",        v: function (p) { return p.c[0]; } },\n    { nome: \"Começou o quiz\",        v: function (p) { return p.c[1]; } },\n    { nome: \"Respondeu a pergunta 1\", v: function (p) { return p.c[2]; } },\n    { nome: \"Chegou à pergunta 7\",   v: function (p) { return p.c[8]; } },\n    { nome: \"Terminou as 17\",        v: function (p) { return p.c[18]; } },\n    { nome: \"Deixou o contato\",      v: function (p) { return p.c[19]; } },\n    { nome: \"Deu play no vídeo\",     v: function (p) { return p.play; } },\n    { nome: \"Viu a oferta\",          v: function (p) { return p.oferta; } },\n    { nome: \"Clicou em comprar\",     v: function (p) { return p.compra; } }\n  ];\n  var AREAS = { marketing: \"marketing\", publicidade: \"publicidade\", social: \"social media\", copy: \"copy\", trafego: \"tráfego pago\", seo: \"SEO\",\n    crm: \"CRM\", dados: \"dados\", design: \"design\", audiovisual: \"audiovisual\", video_ia: \"vídeo com IA\", web: \"sites\", ecommerce: \"e-commerce\", video_codigo: \"vídeo por código\",\n    outro: \"outra área\" };\n  var modo = \"hoje\", dados = null, ultimo = 0, antes = {}, feedVisto = {}, primeira = true, falas = [], iFala = 0;\n\n  function etapaDe(v) {\n    if (v.compra) return 8; if (v.oferta) return 7; if (v.play) return 6;\n    var o = v.ordem; return o >= 19 ? 5 : o === 18 ? 4 : o >= 8 ? 3 : o >= 2 ? 2 : o;\n  }\n  function verbo(v) {\n    var t = v.compra ? \"clicou em comprar\" : v.oferta ? \"viu a oferta\" : v.play ? \"deu play no vídeo\" :\n      v.ordem >= 19 ? \"deixou o contato\" : v.ordem === 18 ? \"terminou as 17 perguntas\" :\n      v.ordem >= 2 ? \"respondeu a pergunta \" + (v.ordem - 1) : v.ordem === 1 ? \"começou o quiz\" : \"abriu a página\";\n    return (v.volta ? \"voltou pelo e-mail e \" : \"\") + t;\n  }\n  function pct(a, b) { return b > 0 ? Math.round(a / b * 100) + \"%\" : \"0%\"; }\n\n  // número que sobe até o valor novo\n  function contar(el, alvo) {\n    var de = Number(el.dataset.v || 0); el.dataset.v = alvo;\n    if (de === alvo || matchMedia(\"(prefers-reduced-motion: reduce)\").matches) { el.textContent = alvo; return; }\n    var t0 = performance.now(), dur = 700;\n    (function passo(t) { var k = Math.min(1, (t - t0) / dur); el.textContent = Math.round(de + (alvo - de) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(passo); })(t0);\n  }\n\n  function montar() {\n    $(\"#funil\").innerHTML = ETAPAS.map(function (e, i) {\n      return '<div class=\"etapa' + (i === 8 ? \" fim\" : \"\") + '\" data-i=\"' + i + '\"><div class=\"nome\"><span>' + e.nome + '</span><span class=\"vivos\"></span></div>' +\n        '<b class=\"num qt\">0</b><div class=\"trilho\"><div class=\"barra\"></div></div><div class=\"meta\"><span class=\"passa\"></span><span class=\"sai\"></span></div></div>';\n    }).join(\"\");\n    var t = \"\"; for (var i = 1; i <= 17; i++) t += '<div class=\"cel\" data-p=\"' + i + '\"><i></i><b>' + i + \"</b></div>\";\n    $(\"#trilha\").innerHTML = t;\n    var h = \"\"; for (var j = 0; j < 24; j++) h += \"<div></div>\";\n    $(\"#horas\").innerHTML = h;\n  }\n\n  function gota(de, para) {\n    if (matchMedia(\"(prefers-reduced-motion: reduce)\").matches || !Element.prototype.animate) return;\n    var cx = $(\"#funil\"), a = cx.children[Math.max(0, de)], b = cx.children[para];\n    if (!a || !b) return;\n    var r = cx.getBoundingClientRect(), ra = a.querySelector(\".trilho\").getBoundingClientRect(), rb = b.querySelector(\".trilho\").getBoundingClientRect();\n    var g = document.createElement(\"i\"); g.className = \"gota\"; cx.appendChild(g);\n    var x = 14 + Math.random() * Math.max(20, rb.width * .5);\n    g.style.left = x + \"px\"; g.style.top = (ra.top - r.top + 6) + \"px\";\n    g.animate([{ transform: \"translateY(0)\" }, { transform: \"translateY(\" + (rb.top - ra.top) + \"px)\" }],\n      { duration: 500 + 90 * Math.abs(para - de), easing: \"steps(10)\" }).onfinish = function () {\n        g.remove(); b.classList.remove(\"acende\"); void b.offsetWidth; b.classList.add(\"acende\");\n      };\n  }\n\n  function pintar() {\n    if (!dados) return;\n    var p = dados[modo], base = ETAPAS[0].v(p), vivo = dados.vivo || [];\n    // agora\n    contar($(\"#n-agora\"), vivo.length);\n    $(\"#t-agora\").textContent = vivo.length === 1 ? \"pessoa no site agora\" : \"pessoas no site agora\";\n    $(\"#gente\").innerHTML = vivo.slice(0, 40).map(function (v) { return '<i class=\"px' + (etapaDe(v) >= 5 ? \" ouro\" : \"\") + '\"></i>'; }).join(\"\");\n    // cartões\n    contar($(\"#k-visitas\"), base); contar($(\"#k-leads\"), p.c[19]); contar($(\"#k-oferta\"), p.oferta); contar($(\"#k-compra\"), p.compra);\n    $(\"#k-visitas-o\").textContent = modo === \"hoje\" && dados.ontem ? \"ontem: \" + dados.ontem.visitas : \"\";\n    $(\"#k-leads-o\").textContent = pct(p.c[19], base) + \" das visitas\";\n    $(\"#k-oferta-o\").textContent = pct(p.oferta, p.c[19]) + \" dos contatos\";\n    $(\"#k-compra-o\").textContent = pct(p.compra, p.oferta) + \" de quem viu\";\n    // funil\n    var porEtapa = {}; vivo.forEach(function (v) { var e = etapaDe(v); porEtapa[e] = (porEtapa[e] || 0) + 1; });\n    [].forEach.call($(\"#funil\").querySelectorAll(\".etapa\"), function (el, i) {\n      var n = ETAPAS[i].v(p), ant = i ? ETAPAS[i - 1].v(p) : n;\n      contar(el.querySelector(\".qt\"), n);\n      el.querySelector(\".barra\").style.width = (base ? Math.max(1, n / base * 100) : 0) + \"%\";\n      el.querySelector(\".passa\").innerHTML = i ? \"<b>\" + pct(n, ant) + \"</b> da etapa anterior\" : \"ponto de partida\";\n      el.querySelector(\".sai\").textContent = i && ant - n > 0 ? \"−\" + (ant - n) + \" saíram\" : \"\";\n      var q = porEtapa[i] || 0, px = \"\";\n      for (var k = 0; k < Math.min(q, 8); k++) px += '<i class=\"px ouro\"></i>';\n      el.querySelector(\".vivos\").innerHTML = px + (q > 8 ? \" +\" + (q - 8) : \"\");\n    });\n    // trilha: quem parou em cada pergunta (respondeu N e não respondeu N+1)\n    var parou = [], max = 1;\n    for (var n1 = 1; n1 <= 17; n1++) { var d = (n1 === 1 ? p.c[1] : p.c[n1]) - p.c[n1 + 1]; parou.push(Math.max(0, d)); max = Math.max(max, d); }\n    var naPerg = {}; vivo.forEach(function (v) { if (v.ordem >= 1 && v.ordem <= 17 && !v.play) naPerg[v.ordem] = 1; });\n    [].forEach.call($(\"#trilha\").children, function (c, i) {\n      c.querySelector(\"i\").style.opacity = parou[i] ? .2 + .8 * parou[i] / max : 0;\n      c.classList.toggle(\"tem\", parou[i] > 0); c.classList.toggle(\"viva\", !!naPerg[i + 1]);\n      c.title = \"Pergunta \" + (i + 1) + \": \" + parou[i] + \" pararam aqui\";\n    });\n    var pior = parou.indexOf(Math.max.apply(null, parou));\n    $(\"#trilha-leg\").textContent = parou[pior] > 0 ? \"A pergunta \" + (pior + 1) + \" é onde mais gente parou: \" + parou[pior] + \". Borda dourada: tem alguém nela agora.\"\n      : \"Ninguém parou no meio das perguntas ainda. Borda dourada: tem alguém nela agora.\";\n    // horas (sempre de hoje)\n    var hs = dados.hoje.horas || [], mh = Math.max.apply(null, hs.concat([1])), hAgora = Number(String(dados.agora || \"\").slice(0, 2));\n    [].forEach.call($(\"#horas\").children, function (b, i) { b.style.height = (hs[i] ? Math.max(4, hs[i] / mh * 100) : 2) + \"%\"; b.className = i === hAgora ? \"agora-h\" : \"\"; b.title = i + \"h: \" + (hs[i] || 0) + \" visitas\"; });\n    // e-mails\n    var em = dados.emails || { hoje: 0, limite: 90 }, usado = Math.min(100, em.hoje / em.limite * 100);\n    contar($(\"#e-hoje\"), em.hoje); $(\"#e-lim\").textContent = em.limite;\n    $(\"#medidor\").querySelector(\"i\").style.width = usado + \"%\"; $(\"#medidor\").classList.toggle(\"cheio\", usado >= 80);\n    $(\"#e-txt\").textContent = usado >= 100 ? \"Limite batido: os próximos leads ficam sem e-mail hoje.\" : usado >= 80 ? \"Perto do limite do dia.\" : \"Sobram \" + (em.limite - em.hoje) + \".\";\n    montarFalas(p, parou, pior);\n  }\n\n  function movimentos() {\n    var agoraMapa = {};\n    (dados.vivo || []).forEach(function (v) {\n      var e = etapaDe(v); agoraMapa[v.id] = e;\n      if (!primeira && (antes[v.id] === undefined || antes[v.id] < e)) gota(antes[v.id] === undefined ? Math.max(0, e - 1) : antes[v.id], e);\n    });\n    antes = agoraMapa;\n    var feed = dados.feed || [], ul = $(\"#feed\");\n    if (!feed.length) return;\n    ul.innerHTML = feed.slice(0, 10).map(function (v) {\n      var ch = v.id + \":\" + verbo(v), novo = !primeira && !feedVisto[ch]; feedVisto[ch] = 1;\n      var quem = v.area ? \"Alguém de <b>\" + (AREAS[v.area] || \"outra área\") + \"</b>\" : \"Alguém\";\n      return '<li class=\"' + (novo ? \"novo\" : \"\") + '\"><time>' + v.hora + \"</time><span>\" + quem + \" \" +\n        (v.compra || v.oferta || v.ordem >= 19 ? \"<em>\" + verbo(v) + \"</em>\" : verbo(v)) + (v.origem ? \" · veio de \" + v.origem : \"\") + \"</span></li>\";\n    }).join(\"\");\n    primeira = false;\n  }\n\n  function montarFalas(p, parou, pior) {\n    var n = (dados.vivo || []).length, f = [];\n    f.push(n === 0 ? \"Ninguém no site neste momento.\" : n === 1 ? \"Tem 1 pessoa no site agora.\" : \"Tem \" + n + \" pessoas no site agora.\");\n    var maior = 0, onde = 0;\n    for (var i = 1; i < ETAPAS.length; i++) { var q = ETAPAS[i - 1].v(p) - ETAPAS[i].v(p); if (q > maior) { maior = q; onde = i; } }\n    if (maior > 0) f.push((modo === \"hoje\" ? \"Hoje a\" : \"A\") + \" maior saída é entre “\" + ETAPAS[onde - 1].nome + \"” e “\" + ETAPAS[onde].nome + \"”: \" + maior + \" pessoas.\");\n    if (p.c[0] > 0) f.push(\"De cada 100 visitas\" + (modo === \"hoje\" ? \" de hoje\" : \"\") + \", \" + Math.round(p.c[19] / p.c[0] * 100) + \" deixam o contato.\");\n    if (p.oferta > 0) f.push(p.compra + \" de \" + p.oferta + \" pessoas que viram a oferta clicaram em comprar.\");\n    if (p.volta > 0) f.push(p.volta + (p.volta === 1 ? \" pessoa voltou\" : \" pessoas voltaram\") + \" pelo link do e-mail.\");\n    falas = f;\n  }\n  function trocarFala() {\n    if (!falas.length) return;\n    iFala = (iFala + 1) % falas.length;\n    var s = $(\"#fala\"); s.textContent = falas[iFala]; s.style.animation = \"none\"; void s.offsetWidth; s.style.animation = \"\";\n  }\n\n  function receber(d) {\n    if (typeof d === \"string\") { try { d = JSON.parse(d); } catch (e) { d = null; } }\n    if (!d || !d.hoje) { $(\"#idade\").textContent = \"sem acesso aos dados\"; return; }\n    var eraPrimeira = primeira;\n    dados = d; ultimo = Date.now();\n    $(\"#relogio\").textContent = String(d.agora || \"\").slice(0, 5);\n    pintar(); movimentos();\n    if (eraPrimeira) { iFala = -1; trocarFala(); }\n  }\n  function falhou() { $(\"#idade\").textContent = \"sem conexão, tentando de novo\"; }\n\n  var temScript = typeof google !== \"undefined\" && google.script && google.script.run;\n  function buscar() {\n    if (document.hidden) return;\n    if (temScript) google.script.run.withSuccessHandler(receber).withFailureHandler(falhou).dadosPainel();\n    else receber(simular());\n  }\n\n  /* ---- demonstração (quando aberto fora do Google): números inventados, só pra ver a animação ---- */\n  var sim = null;\n  function simular() {\n    var agora = new Date(), hh = agora.getHours();\n    if (!sim) {\n      sim = { vis: [], seq: 0 };\n      for (var i = 0; i < 90; i++) sim.vis.push(novaVis(Math.floor(Math.random() * (hh + 1)), true));\n    }\n    sim.vis.push(novaVis(hh, false)); if (Math.random() < .6) sim.vis.push(novaVis(hh, false));\n    sim.vis.forEach(function (v) { if (v.vivo && Math.random() < .6) avancar(v); });\n    function novaVis(h, velha) {\n      var v = { id: \"d\" + (sim.seq++), ordem: 0, area: Object.keys(AREAS)[Math.floor(Math.random() * 15)], origem: Math.random() < .3 ? \"ig\" : \"\", h: h, vivo: !velha, play: 0, oferta: 0, compra: 0, t: Date.now() };\n      if (velha) { v.vivo = true; for (var k = 0; k < 26 && v.vivo; k++) avancar(v); v.vivo = false; }\n      return v;\n    }\n    function avancar(v) {\n      var chance = v.ordem === 0 ? .52 : v.ordem === 1 ? .76 : v.ordem === 7 ? .86 : v.ordem === 18 ? .87 : .97;\n      if (v.compra) { v.vivo = false; return; }\n      if (v.ordem < 20) { if (Math.random() < chance) { v.ordem += 1; v.t = Date.now(); } else v.vivo = false; }\n      else if (!v.play) { if (Math.random() < .88) v.play = 1; else v.vivo = false; v.t = Date.now(); }\n      else if (!v.oferta) { if (Math.random() < .78) v.oferta = 1; else v.vivo = false; v.t = Date.now(); }\n      else { if (Math.random() < .12) v.compra = 1; v.vivo = false; v.t = Date.now(); }\n    }\n    var c = []; for (var k = 0; k <= 20; k++) c.push(sim.vis.filter(function (v) { return v.ordem >= k; }).length);\n    var horas = []; for (var h = 0; h < 24; h++) horas.push(sim.vis.filter(function (v) { return v.h === h; }).length);\n    var cont = function (campo) { return sim.vis.filter(function (v) { return v[campo]; }).length; };\n    var bloco = { c: c, play: cont(\"play\"), oferta: cont(\"oferta\"), compra: cont(\"compra\"), volta: 3, horas: horas };\n    var hm = function (t) { var d = new Date(t); return (\"0\" + d.getHours()).slice(-2) + \":\" + (\"0\" + d.getMinutes()).slice(-2); };\n    var limpo = function (v) { return { id: v.id, ordem: v.ordem, area: v.area, origem: v.origem, play: v.play, oferta: v.oferta, compra: v.compra, hora: hm(v.t) }; };\n    return { agora: hm(Date.now()) + \":00\", hoje: bloco, tudo: bloco, ontem: { visitas: 74, leads: 19 },\n      vivo: sim.vis.filter(function (v) { return v.vivo; }).map(limpo),\n      feed: sim.vis.slice().sort(function (a, b) { return b.t - a.t; }).slice(0, 10).map(limpo),\n      emails: { hoje: c[19], limite: 90 } };\n  }\n\n  montar();\n  if (!temScript) { $(\"#selo\").classList.add(\"demo\"); $(\"#selo-txt\").textContent = \"Demonstração · números inventados\"; INTERVALO = 4000; }\n  [].forEach.call(document.querySelectorAll(\".modo button\"), function (b) {\n    b.addEventListener(\"click\", function () {\n      modo = b.dataset.modo;\n      [].forEach.call(document.querySelectorAll(\".modo button\"), function (x) { x.setAttribute(\"aria-pressed\", String(x === b)); });\n      pintar(); iFala = -1; trocarFala();\n    });\n  });\n  buscar();\n  setInterval(buscar, INTERVALO);\n  setInterval(trocarFala, 6000);\n  setInterval(function () { if (ultimo) $(\"#idade\").textContent = \"atualizado há \" + Math.round((Date.now() - ultimo) / 1000) + \" s\"; }, 1000);\n  document.addEventListener(\"visibilitychange\", function () { if (!document.hidden && Date.now() - ultimo > 8000) buscar(); });\n})();\n</script>\n</body>\n</html>\n";
/* ===== PAINEL AO VIVO (fim) ===== */
