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

// ---- WhatsApp por webhook (desligado enquanto WPP_WEBHOOK_URL estiver vazio) ----
// Quando o lead assiste ao vídeo, o script chama essa URL UMA vez, com nome, WhatsApp e a mensagem pronta.
// Quem envia a mensagem é a ferramenta que recebe o webhook (n8n, Make, ManyChat, Z-API, Evolution...).
var WPP_WEBHOOK_URL = "";                                      // cole aqui a URL do webhook. Se ela tiver token, trate como senha.
var WPP_GATILHO     = "oferta";                                // "oferta" = ficou até os 45 s do vídeo · "play" = só deu play
var WPP_CABECALHOS  = {};                                      // se a ferramenta pedir, ex.: { "Client-Token": "..." } ou { "apikey": "..." }
var WPP_MENSAGEM    = "Oi, {nome}! Aqui é o Merlin. Vi que você assistiu ao vídeo do Mapa de IA. Ficou alguma dúvida sobre como funciona?";   // {nome} vira o primeiro nome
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
var N_PERGUNTAS = 15;

// Rode UMA vez (botão Executar) depois de tirar as perguntas 7 e 8 do quiz: converte as visitas antigas,
// gravadas na escala de 17 perguntas, pra escala de 15. Tem trava: a segunda execução não faz nada.
function converterPara15() {
  var prop = PropertiesService.getScriptProperties();
  if (prop.getProperty("escala") === "15") { Logger.log("Já convertido. Nada a fazer."); return "já convertido"; }
  var trava = LockService.getScriptLock(); trava.waitLock(20000);
  try {
    var p = SpreadsheetApp.getActiveSpreadsheet(), aba = p.getSheetByName("visitas"), n = 0;
    if (aba && aba.getLastRow() > 1) {
      var faixa = aba.getRange(2, 4, aba.getLastRow() - 1, 2), v = faixa.getValues(), nomes = etapasDoFunil();
      v.forEach(function (r) {
        var o = Number(r[0]) || 0, novo = o <= 7 ? o : o <= 9 ? 7 : o - 2;   // 8 e 9 (responderam a 7 ou a 8) ficam em "respondeu a 6"
        if (novo !== o || r[1] !== nomes[novo]) n++;
        r[0] = novo; r[1] = nomes[novo];
      });
      faixa.setValues(v);
    }
    prop.setProperty("escala", "15");
    atualizarFunil();
    CacheService.getScriptCache().remove("painel");
    Logger.log("Convertidas " + n + " linhas.");
    return "convertidas " + n;
  } finally { trava.releaseLock(); }
}

function etapasDoFunil() {
  var e = ["Abriu a página", "Começou o quiz"];
  for (var i = 1; i <= N_PERGUNTAS; i++) e.push("Respondeu a pergunta " + i);
  e.push("Deixou o contato", "Viu o resultado");
  return e;
}

function gravarVisita(d) {
  if (typeof d.sid !== "string" || !/^[a-z0-9]{10,24}$/.test(d.sid)) return;
  var ordem = Math.floor(Number(d.ordem));
  // Página antiga ainda aberta ou em cache manda a escala de 17 perguntas (sem o campo np): converte pra de 15.
  if (Number(d.np) !== N_PERGUNTAS && ordem >= 0) ordem = ordem <= 7 ? ordem : ordem <= 9 ? 7 : ordem - 2;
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
    if (sim(d.play) || sim(d.oferta) || sim(d.compra) || sim(d.volta)) var wpp = marcarLead(p, d.sid, sim(d.play), sim(d.oferta), sim(d.compra), sim(d.volta));
  } finally { trava.releaseLock(); }
  if (wpp) dispararWpp(wpp);   // fora da trava, pra não segurar as outras gravações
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
  // WhatsApp: reserva o disparo (uma vez por lead) e devolve os dados; quem chama dispara depois de soltar a trava.
  if (!WPP_WEBHOOK_URL || !(WPP_GATILHO === "play" ? play : oferta)) return null;
  var colW = cab.indexOf("wpp_enviado") + 1;
  if (!colW) { cab.push("wpp_enviado"); colW = cab.length; aba.getRange(1, colW).setValue("wpp_enviado"); }
  var celW = aba.getRange(achou.getRow(), colW);
  if (celW.getValue()) return null;
  var linha = aba.getRange(achou.getRow(), 1, 1, cab.length).getValues()[0], campo = function (n) { var i = cab.indexOf(n); return i < 0 ? "" : String(linha[i] || ""); };
  var fone = campo("whatsapp").replace(/\D/g, "");
  if (fone.length === 10 || fone.length === 11) fone = "55" + fone;
  if (fone.length < 12 || fone.length > 13) { celW.setValue("sem número válido"); return null; }
  celW.setValue("enviando");
  return { celula: celW, sid: sid, nome: campo("nome").replace(/^'/, ""), fone: fone, email: campo("email"), area: campo("area") || campo("areas"),
           viu_video: campo("viu_video") === "sim", viu_oferta: campo("viu_oferta") === "sim", clicou_comprar: campo("clicou_comprar") === "sim" };
}

function dispararWpp(w) {
  var primeiro = String(w.nome).trim().split(/\s+/)[0] || "", msg = WPP_MENSAGEM.replace(/\{nome\}/g, primeiro), status;
  var corpo = { evento: "assistiu_video", nome: w.nome, primeiro_nome: primeiro, whatsapp: w.fone, phone: w.fone, number: w.fone, mensagem: msg, message: msg, text: msg,
                email: w.email, area: w.area, viu_video: w.viu_video, viu_oferta: w.viu_oferta, clicou_comprar: w.clicou_comprar, sid: w.sid, link_video: SITE + "video/?utm_source=whatsapp&utm_medium=webhook&s=" + encodeURIComponent(w.sid) };
  try {
    var r = UrlFetchApp.fetch(WPP_WEBHOOK_URL, { method: "post", contentType: "application/json", headers: WPP_CABECALHOS, payload: JSON.stringify(corpo), muteHttpExceptions: true });
    var c = r.getResponseCode();
    status = c >= 200 && c < 300 ? "enviado " + Utilities.formatDate(new Date(), "America/Sao_Paulo", "dd/MM HH:mm") : "falhou " + c;
  } catch (err) { status = "erro: " + String(err).slice(0, 80); }
  w.celula.setValue(status);
  return status;
}

// Pra testar o webhook: escolha "testarWpp" e clique em Executar. Manda um lead de exemplo com um número fictício.
function testarWpp() {
  if (!WPP_WEBHOOK_URL) { Logger.log("WPP_WEBHOOK_URL está vazio."); return; }
  Logger.log(dispararWpp({ celula: { setValue: function () {} }, sid: "teste0000000001", nome: "Teste Webhook", fone: "5511900000000", email: "", area: "social", viu_video: true, viu_oferta: true, clicou_comprar: false }));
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
var PAINEL_HTML = "<!doctype html>\n<html lang=\"pt-BR\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<meta name=\"robots\" content=\"noindex\">\n<title>Merlin · funil ao vivo</title>\n<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\">\n<link rel=\"preconnect\" href=\"https://fonts.gstatic.com\" crossorigin>\n<link href=\"https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;800;900&display=swap\" rel=\"stylesheet\">\n<style>\n:root { --fundo:#14102a; --roxo:#7c4dff; --creme:#f6efdc; --ouro:#f5c542;\n  --roxo-25:rgba(124,77,255,.25); --roxo-12:rgba(124,77,255,.14); --creme-60:rgba(246,239,220,.64); --creme-12:rgba(246,239,220,.12); }\n* { box-sizing:border-box; margin:0; }\nhtml { background:var(--fundo); }\nbody { font-family:Montserrat,system-ui,sans-serif; font-weight:500; color:var(--creme); min-height:100vh; padding:14px 12px 40px; overflow-x:hidden; position:relative; }\nbody::before, body::after { content:\"\"; position:fixed; inset:-200px 0 0 0; z-index:-1; pointer-events:none;\n  background-image:radial-gradient(var(--creme) 1px, transparent 1.5px), radial-gradient(var(--roxo) 1.5px, transparent 2px);\n  background-size:120px 140px, 190px 170px; background-position:10px 20px, 70px 90px; opacity:.5; animation:estrelas 14s linear infinite; }\nbody::after { background-size:260px 230px, 330px 310px; opacity:.9; animation-duration:7s;\n  background-image:radial-gradient(var(--ouro) 1.5px, transparent 2px), radial-gradient(var(--creme) 2px, transparent 2.5px); }\n.num { font-weight:900; font-variant-numeric:tabular-nums; }\n.tela { max-width:1080px; margin:0 auto; display:grid; gap:18px; }\n.nave { width:100%; max-width:520px; margin:0 auto; }\n.bico { display:grid; justify-items:center; }\n.bico i { display:block; height:12px; background:var(--roxo); }\n.bico i:nth-child(1) { width:18%; background:var(--ouro); } .bico i:nth-child(2) { width:40%; } .bico i:nth-child(3) { width:66%; } .bico i:nth-child(4) { width:86%; }\n.casco { border:4px solid var(--roxo); background:rgba(20,16,42,.93); box-shadow:6px 6px 0 var(--roxo-25); padding:10px; display:grid; grid-template-columns:1fr 1fr; gap:14px 10px; }\n.sala { border:3px solid var(--roxo); background:var(--roxo-12); padding:10px 10px 8px; position:relative; min-width:0; }\n.larga { grid-column:1/-1; }\n.sala.porta::before { content:\"\"; position:absolute; top:-17px; left:50%; margin-left:-13px; width:26px; height:14px; background:var(--fundo); border:3px solid var(--ouro); border-top:0; border-bottom:0; }\n.sala.acende { animation:acende .8s steps(4); }\n.placa { font-size:10px; font-weight:900; letter-spacing:.14em; text-transform:uppercase; color:var(--ouro); display:flex; justify-content:space-between; gap:8px; }\n.placa span { color:var(--creme-60); letter-spacing:.06em; text-align:right; }\n.conta { display:flex; align-items:baseline; gap:8px; margin-top:4px; flex-wrap:wrap; }\n.conta .num { font-size:30px; line-height:1; }\n.conta p { font-size:12px; font-weight:600; color:var(--creme-60); }\n.taxa { font-size:11px; font-weight:600; color:var(--creme-60); margin-top:3px; display:flex; justify-content:space-between; gap:6px; flex-wrap:wrap; }\n.taxa b { color:var(--ouro); font-weight:800; }\n.nivel { height:6px; background:var(--creme-12); margin-top:6px; } .nivel i { display:block; height:100%; width:0; background:var(--roxo); transition:width .9s cubic-bezier(.2,.8,.2,1); }\n.cofre { border-color:var(--ouro); } .cofre .conta .num { color:var(--ouro); } .cofre .nivel i { background:var(--ouro); }\n.piso { position:relative; height:36px; margin-top:8px; border-bottom:3px solid var(--roxo);\n  background:repeating-linear-gradient(90deg, transparent 0 22px, var(--creme-12) 22px 24px); }\n.trip { position:absolute; bottom:0; width:18px; height:23px; z-index:2; }\n.trip svg { display:block; width:18px; height:23px; animation:passo .8s steps(2) infinite; }\n.trip:nth-child(2n) svg { animation-duration:1.1s; } .trip:nth-child(3n) svg { animation-delay:.3s; }\n.trip .corpo { fill:var(--creme); } .trip.ouro .corpo { fill:var(--ouro); } .trip .visor { fill:var(--roxo); }\n.mais { position:absolute; right:2px; top:0; font-size:11px; font-weight:800; color:var(--ouro); }\n.ponte { display:grid; gap:10px; }\n.comando { display:grid; grid-template-columns:auto 1fr; gap:14px; align-items:end; }\n.comando img { width:52px; height:65px; image-rendering:pixelated; animation:flutua 2.4s steps(4) infinite; }\n.fala { background:var(--creme); color:var(--fundo); border:3px solid var(--roxo); padding:10px 12px; font-weight:600; font-size:14px; line-height:1.35; min-height:62px; display:flex; align-items:center; position:relative; }\n.fala::before { content:\"\"; position:absolute; left:-9px; bottom:14px; width:10px; height:10px; background:var(--creme); border-left:3px solid var(--roxo); border-bottom:3px solid var(--roxo); transform:rotate(45deg); }\n.fala span { display:inline-block; animation:sobe .3s steps(4); }\n.barra-topo { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }\n.vivo { display:inline-flex; align-items:center; gap:7px; font-size:10px; font-weight:900; letter-spacing:.14em; color:var(--ouro); text-transform:uppercase; }\n.vivo i { width:9px; height:9px; background:var(--ouro); animation:pisca 1.1s steps(2) infinite; }\n.vivo.demo { color:var(--creme-60); } .vivo.demo i { background:var(--creme-60); }\n.rel { margin-left:auto; font-size:11px; color:var(--creme-60); text-align:right; } .rel b { color:var(--creme); font-weight:900; font-size:15px; font-variant-numeric:tabular-nums; margin-right:6px; }\n.modo { display:flex; border:3px solid var(--roxo); flex:1 0 100%; }\n.modo button { flex:1; font:inherit; font-weight:800; font-size:12px; letter-spacing:.08em; text-transform:uppercase; color:var(--creme); background:transparent; border:0; padding:8px 12px; cursor:pointer; min-height:40px; }\n.modo button[aria-pressed=\"true\"] { background:var(--roxo); }\n.modo button:focus-visible { outline:3px solid var(--ouro); outline-offset:2px; }\n.monitores { display:grid; grid-template-columns:auto 1fr; gap:10px; align-items:center; border:3px solid var(--roxo); background:var(--fundo); padding:8px 10px; }\n.monitores .num { font-size:46px; line-height:.9; color:var(--ouro); }\n.monitores p { font-size:13px; font-weight:600; }\n.monitores small { display:block; font-size:11px; color:var(--creme-60); font-weight:600; margin-top:2px; line-height:1.35; }\n.corredor { display:grid; grid-template-columns:repeat(8,1fr); gap:4px; margin-top:8px; }\n.lad { position:relative; height:42px; border:2px solid var(--roxo); display:grid; place-items:start center; font-size:10px; font-weight:800; color:var(--creme-60); padding-top:1px; }\n.lad .trip { left:50%; margin-left:-9px; }\n.nota { font-size:11px; color:var(--creme-60); margin-top:7px; line-height:1.4; font-weight:600; }\n.tanque { height:12px; background:var(--creme-12); margin-top:8px; } .tanque i { display:block; height:100%; width:0; background:var(--roxo); transition:width .9s; } .tanque.cheio i { background:var(--ouro); }\n.fogo { display:flex; justify-content:space-around; padding:0 12%; height:46px; align-items:flex-start; }\n.fogo i { width:22px; background:var(--ouro); height:100%; animation:chama .35s steps(3) infinite alternate; transform-origin:top; }\n.fogo i:nth-child(2) { animation-duration:.28s; } .fogo i:nth-child(3) { animation-duration:.42s; }\n.fogo i::after { content:\"\"; display:block; width:10px; height:60%; margin:0 auto; background:var(--creme); }\n.lado { display:grid; gap:14px; align-content:start; width:100%; max-width:520px; margin:0 auto; }\n.caixa { background:rgba(20,16,42,.93); border:3px solid var(--roxo); box-shadow:5px 5px 0 var(--roxo-25); padding:14px; min-width:0; }\n.caixa h2 { font-size:12px; font-weight:900; text-transform:uppercase; letter-spacing:.14em; color:var(--ouro); margin-bottom:10px; }\n#feed { list-style:none; padding:0; display:grid; gap:8px; }\n#feed li { display:grid; grid-template-columns:auto 1fr; gap:10px; font-size:13px; line-height:1.35; border-left:4px solid var(--roxo); padding:3px 0 3px 10px; }\n#feed li.novo { animation:sobe .35s steps(4); border-left-color:var(--ouro); }\n#feed time { font-weight:800; font-variant-numeric:tabular-nums; color:var(--creme-60); }\n#feed b { font-weight:800; } #feed em { font-style:normal; color:var(--ouro); font-weight:800; }\n.vazio { color:var(--creme-60); font-size:13px; }\n#funil { display:grid; gap:9px; }\n.etapa { display:grid; grid-template-columns:1fr auto; gap:2px 10px; align-items:end; }\n.etapa .nome { font-size:13px; font-weight:800; }\n.etapa .qt { font-size:22px; text-align:right; line-height:1; }\n.trilho { grid-column:1/-1; height:22px; background:var(--creme-12); overflow:hidden; }\n.barra { height:100%; width:0; background:var(--roxo); transition:width .9s cubic-bezier(.2,.8,.2,1); min-width:3px;\n  background-image:repeating-linear-gradient(90deg, transparent 0 14px, rgba(246,239,220,.16) 14px 18px); background-size:36px 100%; animation:corre 1.6s linear infinite; }\n.etapa.fim .barra { background-color:var(--ouro); }\n.etapa .meta { grid-column:1/-1; display:flex; justify-content:space-between; gap:8px; font-size:11px; color:var(--creme-60); font-weight:600; }\n.etapa .meta b { color:var(--ouro); font-weight:800; }\n.trilha { display:grid; grid-template-columns:repeat(8,1fr); gap:5px; }\n.cel { aspect-ratio:1; border:2px solid var(--roxo); position:relative; display:grid; place-items:center; font-size:13px; font-weight:800; color:var(--creme-60); }\n.cel i { position:absolute; inset:0; background:var(--roxo); opacity:0; transition:opacity .6s; }\n.cel b { position:relative; } .cel.tem b { color:var(--creme); }\n.cel.viva { border-color:var(--ouro); animation:pisca-borda 1s steps(2) infinite; }\n.legenda { font-size:12px; color:var(--creme-60); margin-top:10px; line-height:1.4; }\n.horas { display:grid; grid-template-columns:repeat(24,1fr); gap:2px; align-items:end; height:84px; }\n.horas div { background:var(--roxo); min-height:2px; transition:height .8s cubic-bezier(.2,.8,.2,1); } .horas div.agora-h { background:var(--ouro); }\n.eixo { display:flex; justify-content:space-between; font-size:10px; color:var(--creme-60); margin-top:6px; font-weight:600; }\n@media (min-width:900px) { body { padding:24px; } .tela { grid-template-columns:520px 1fr; align-items:start; } .lado { max-width:none; } .modo { flex:0 0 auto; } }\n@keyframes estrelas { to { transform:translateY(200px); } }\n@keyframes pisca { 50% { opacity:.15; } }\n@keyframes pisca-borda { 50% { border-color:var(--roxo); } }\n@keyframes passo { 50% { transform:translateY(-2px); } }\n@keyframes flutua { 50% { transform:translateY(-3px); } }\n@keyframes sobe { from { transform:translateY(8px); } }\n@keyframes corre { to { background-position:36px 0; } }\n@keyframes chama { to { transform:scaleY(.55); } }\n@keyframes acende { 0%,100% { box-shadow:none; } 50% { box-shadow:0 0 0 4px var(--ouro); } }\n@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation:none !important; transition:none !important; } }\n</style>\n</head>\n<body>\n<main class=\"tela\">\n  <div class=\"nave\">\n    <div class=\"bico\" aria-hidden=\"true\"><i></i><i></i><i></i><i></i></div>\n    <div class=\"casco\">\n      <section class=\"sala larga ponte\" aria-label=\"Ponte de comando\">\n        <div class=\"barra-topo\">\n          <span class=\"vivo\" id=\"selo\"><i></i><span id=\"selo-txt\">Ponte de comando · ao vivo</span></span>\n          <span class=\"rel\"><b id=\"relogio\">--:--</b><span id=\"idade\">carregando</span></span>\n          <div class=\"modo\" role=\"group\" aria-label=\"Período\">\n            <button type=\"button\" data-modo=\"hoje\" aria-pressed=\"true\">Hoje</button>\n            <button type=\"button\" data-modo=\"tudo\" aria-pressed=\"false\">Tudo</button>\n          </div>\n        </div>\n        <div class=\"comando\">\n          <img src=\"https://merlincertificados.com.br/assets/merlin.svg\" alt=\"Merlin\">\n          <p class=\"fala\" aria-live=\"polite\"><span id=\"fala\">Buscando os números na planilha.</span></p>\n        </div>\n        <div class=\"monitores\">\n          <b class=\"num\" id=\"n-agora\">0</b>\n          <div><p id=\"t-agora\">pessoas a bordo agora</p><small id=\"resumo\"></small></div>\n        </div>\n      </section>\n      <section class=\"sala larga porta\" data-sala=\"0\">\n        <div class=\"placa\">Doca de embarque <span>página inicial</span></div>\n        <div class=\"conta\"><b class=\"num\">0</b><p>abriram a página</p></div>\n        <div class=\"taxa\"><span class=\"passa\"></span><span class=\"sai\"></span></div>\n        <div class=\"nivel\"><i></i></div>\n        <div class=\"piso\"></div>\n      </section>\n      <section class=\"sala larga porta\" data-sala=\"1\">\n        <div class=\"placa\">Corredor das 15 perguntas <span>quiz</span></div>\n        <div class=\"conta\"><b class=\"num\">0</b><p>começaram o quiz</p></div>\n        <div class=\"taxa\"><span class=\"passa\"></span><span class=\"sai\"></span></div>\n        <div class=\"nivel\"><i></i></div>\n        <div class=\"corredor\" id=\"corredor\"></div>\n        <p class=\"nota\" id=\"corredor-nota\"></p>\n      </section>\n      <section class=\"sala larga porta\" data-sala=\"2\">\n        <div class=\"placa\">Cabine do contato <span>nome, WhatsApp, e-mail</span></div>\n        <div class=\"conta\"><b class=\"num\">0</b><p>deixaram o contato</p></div>\n        <div class=\"taxa\"><span class=\"passa\"></span><span class=\"sai\"></span></div>\n        <div class=\"nivel\"><i></i></div>\n        <div class=\"piso\"></div>\n      </section>\n      <section class=\"sala porta\" data-sala=\"3\">\n        <div class=\"placa\">Cinema <span>vídeo</span></div>\n        <div class=\"conta\"><b class=\"num\">0</b><p>deram play</p></div>\n        <div class=\"taxa\"><span class=\"passa\"></span><span class=\"sai\"></span></div>\n        <div class=\"nivel\"><i></i></div>\n        <div class=\"piso\"></div>\n      </section>\n      <section class=\"sala porta\" data-sala=\"4\">\n        <div class=\"placa\">Sala da oferta <span>45 s</span></div>\n        <div class=\"conta\"><b class=\"num\">0</b><p>viram a oferta</p></div>\n        <div class=\"taxa\"><span class=\"passa\"></span><span class=\"sai\"></span></div>\n        <div class=\"nivel\"><i></i></div>\n        <div class=\"piso\"></div>\n      </section>\n      <section class=\"sala larga porta cofre\" data-sala=\"5\">\n        <div class=\"placa\">Cofre <span>botão de compra</span></div>\n        <div class=\"conta\"><b class=\"num\">0</b><p>clicaram em comprar</p></div>\n        <div class=\"taxa\"><span class=\"passa\"></span><span class=\"sai\"></span></div>\n        <div class=\"nivel\"><i></i></div>\n        <div class=\"piso\"></div>\n      </section>\n      <section class=\"sala larga\" aria-label=\"E-mails do mapa hoje\">\n        <div class=\"placa\">Motores <span>e-mails do mapa hoje</span></div>\n        <div class=\"tanque\" id=\"tanque\"><i></i></div>\n        <p class=\"nota\"><b class=\"num\" id=\"e-hoje\">0</b> de <span id=\"e-lim\">90</span> enviados. <span id=\"e-txt\"></span></p>\n      </section>\n    </div>\n    <div class=\"fogo\" aria-hidden=\"true\"><i></i><i></i><i></i></div>\n  </div>\n\n  <div class=\"lado\">\n    <section class=\"caixa\"><h2>Diário de bordo</h2><ul id=\"feed\"><li class=\"vazio\">Esperando o primeiro movimento.</li></ul></section>\n    <section class=\"caixa\"><h2>Funil, etapa por etapa</h2><div id=\"funil\"></div></section>\n    <section class=\"caixa\"><h2>Onde param nas 15 perguntas</h2><div class=\"trilha\" id=\"trilha\"></div><p class=\"legenda\" id=\"trilha-leg\"></p></section>\n    <section class=\"caixa\"><h2>Visitas de hoje, por hora</h2><div class=\"horas\" id=\"horas\" role=\"img\" aria-label=\"Visitas por hora\"></div>\n      <div class=\"eixo\"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>23h</span></div></section>\n  </div>\n</main>\n\n<script>\n(function () {\n  \"use strict\";\n  var $ = function (s) { return document.querySelector(s); };\n  var INTERVALO = 20000, MAX_TRIP = 36, NP = 15;   // NP = número de perguntas do quiz\n  var SALAS = [\n    { nome: \"Doca de embarque\",  v: function (p) { return p.c[0]; } },\n    { nome: \"Corredor das perguntas\", v: function (p) { return p.c[1]; } },\n    { nome: \"Cabine do contato\", v: function (p) { return p.c[NP + 2]; } },\n    { nome: \"Cinema\",            v: function (p) { return p.play; } },\n    { nome: \"Sala da oferta\",    v: function (p) { return p.oferta; } },\n    { nome: \"Cofre\",             v: function (p) { return p.compra; } }\n  ];\n  var ETAPAS = [\n    { nome: \"Abriu a página\",        v: function (p) { return p.c[0]; } },\n    { nome: \"Começou o quiz\",        v: function (p) { return p.c[1]; } },\n    { nome: \"Respondeu a pergunta 1\", v: function (p) { return p.c[2]; } },\n    { nome: \"Respondeu a pergunta 8\", v: function (p) { return p.c[9]; } },\n    { nome: \"Terminou as 15\",        v: function (p) { return p.c[NP + 1]; } },\n    { nome: \"Deixou o contato\",      v: function (p) { return p.c[NP + 2]; } },\n    { nome: \"Deu play no vídeo\",     v: function (p) { return p.play; } },\n    { nome: \"Viu a oferta\",          v: function (p) { return p.oferta; } },\n    { nome: \"Clicou em comprar\",     v: function (p) { return p.compra; } }\n  ];\n  var AREAS = { marketing: \"marketing\", publicidade: \"publicidade\", social: \"social media\", copy: \"copy\", trafego: \"tráfego pago\", seo: \"SEO\",\n    crm: \"CRM\", dados: \"dados\", design: \"design\", audiovisual: \"audiovisual\", video_ia: \"vídeo com IA\", web: \"sites\", ecommerce: \"e-commerce\", video_codigo: \"vídeo por código\",\n    outro: \"marketing\", vendas: \"vendas\", tecnologia: \"tecnologia\", admfin: \"adm. e finanças\", rh: \"RH\", educacao: \"educação\", saude: \"saúde\", direito: \"direito\", engenharia: \"engenharia\", geral: \"outra área\" };\n  var BONECO = '<svg viewBox=\"0 0 7 9\" shape-rendering=\"crispEdges\" aria-hidden=\"true\"><path class=\"corpo\" d=\"M2 0h3v1h1v3h-1v1h1v2h-1v2h-1v-2h-1v2h-1v-2h-1v-2h1v-1h-1v-3h1z\"/><path class=\"visor\" d=\"M2 1h3v2h-3z\"/></svg>';\n  var modo = \"hoje\", dados = null, ultimo = 0, feedVisto = {}, primeira = true, falas = [], iFala = 0, trip = {};\n  var semMov = matchMedia(\"(prefers-reduced-motion: reduce)\").matches || !Element.prototype.animate;\n\n  function salaDe(v) { return v.compra ? 5 : v.oferta ? 4 : v.ordem >= NP + 2 ? 3 : v.ordem === NP + 1 ? 2 : v.ordem >= 1 ? 1 : 0; }\n  function verbo(v) {\n    var t = v.compra ? \"clicou em comprar\" : v.oferta ? \"viu a oferta\" : v.play ? \"deu play no vídeo\" :\n      v.ordem >= NP + 2 ? \"deixou o contato\" : v.ordem === NP + 1 ? \"terminou as 15 perguntas\" :\n      v.ordem >= 2 ? \"respondeu a pergunta \" + (v.ordem - 1) : v.ordem === 1 ? \"começou o quiz\" : \"abriu a página\";\n    return (v.volta ? \"voltou pelo e-mail e \" : \"\") + t;\n  }\n  function pct(a, b) { return b > 0 ? Math.round(a / b * 100) + \"%\" : \"0%\"; }\n  function contar(el, alvo) {\n    var de = Number(el.dataset.v || 0); el.dataset.v = alvo;\n    if (de === alvo || semMov) { el.textContent = alvo; return; }\n    var t0 = performance.now(), dur = 700;\n    (function passo(t) { var k = Math.min(1, (t - t0) / dur); el.textContent = Math.round(de + (alvo - de) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(passo); })(t0);\n  }\n  function salaEl(i) { return $('.sala[data-sala=\"' + i + '\"]'); }\n\n  function montar() {\n    var t = \"\", c = \"\"; for (var i = 1; i <= NP; i++) { t += '<div class=\"lad\"><b>' + i + \"</b></div>\"; c += '<div class=\"cel\"><i></i><b>' + i + \"</b></div>\"; }\n    $(\"#corredor\").innerHTML = t; $(\"#trilha\").innerHTML = c;\n    var h = \"\"; for (var j = 0; j < 24; j++) h += \"<div></div>\";\n    $(\"#horas\").innerHTML = h;\n    $(\"#funil\").innerHTML = ETAPAS.map(function (e, n) {\n      return '<div class=\"etapa' + (n === 8 ? \" fim\" : \"\") + '\"><div class=\"nome\">' + e.nome + '</div><b class=\"num qt\">0</b>' +\n        '<div class=\"trilho\"><div class=\"barra\"></div></div><div class=\"meta\"><span class=\"passa\"></span><span class=\"sai\"></span></div></div>';\n    }).join(\"\");\n  }\n\n  function destino(v) { var s = salaDe(v); return s === 1 ? $(\"#corredor\").children[Math.min(NP, v.ordem) - 1] : salaEl(s).querySelector(\".piso\"); }\n  function pousar(el, dest) {\n    dest.appendChild(el);\n    if (dest.classList.contains(\"piso\")) { el.style.left = (4 + Math.random() * 84) + \"%\"; el.style.marginLeft = \"\"; }\n    else { el.style.left = \"50%\"; el.style.marginLeft = (-9 + Math.round(Math.random() * 10 - 5)) + \"px\"; }\n  }\n  function acender(el) { var s = el.closest(\".sala\"); if (!s) return; s.classList.remove(\"acende\"); void s.offsetWidth; s.classList.add(\"acende\"); }\n  function tripular(vivo) {\n    var vistos = {};\n    vivo.slice(0, MAX_TRIP).forEach(function (v) {\n      vistos[v.id] = 1;\n      var dest = destino(v), t = trip[v.id];\n      if (!t) {\n        var el = document.createElement(\"i\"); el.className = \"trip\"; el.innerHTML = BONECO; pousar(el, dest); trip[v.id] = { el: el };\n        if (!primeira && !semMov) { el.animate([{ transform: \"translate(-60px,-14px)\" }, { transform: \"none\" }], { duration: 700, easing: \"steps(8)\" }); acender(dest); }\n      } else if (t.el.parentNode !== dest) {\n        var a = t.el.getBoundingClientRect(); pousar(t.el, dest); var b = t.el.getBoundingClientRect();\n        if (!semMov) t.el.animate([{ transform: \"translate(\" + (a.left - b.left) + \"px,\" + (a.top - b.top) + \"px)\" }, { transform: \"none\" }],\n          { duration: Math.min(1600, 500 + Math.abs(a.top - b.top) * 3 + Math.abs(a.left - b.left) * 2), easing: \"steps(14)\" });\n        acender(dest);\n      }\n      trip[v.id].el.classList.toggle(\"ouro\", v.ordem >= NP + 2);\n    });\n    Object.keys(trip).forEach(function (id) {\n      if (vistos[id]) return;\n      var el = trip[id].el; delete trip[id];\n      if (semMov) { el.remove(); return; }\n      el.animate([{ transform: \"none\" }, { transform: \"translateY(-12px)\" }], { duration: 500, easing: \"steps(5)\" });\n      setTimeout(function () { el.remove(); }, 480);\n    });\n    var extra = vivo.length - MAX_TRIP, m = $(\"#mais\");\n    if (m) m.remove();\n    if (extra > 0) { m = document.createElement(\"span\"); m.id = \"mais\"; m.className = \"mais\"; m.textContent = \"+\" + extra; salaEl(0).querySelector(\".piso\").appendChild(m); }\n  }\n\n  function pintar() {\n    if (!dados) return;\n    var p = dados[modo], base = p.c[0], vivo = dados.vivo || [];\n    contar($(\"#n-agora\"), vivo.length);\n    $(\"#t-agora\").textContent = vivo.length === 1 ? \"pessoa a bordo agora\" : \"pessoas a bordo agora\";\n    $(\"#resumo\").textContent = (modo === \"hoje\" ? \"Hoje: \" : \"No total: \") + base + \" visitas · \" + p.c[NP + 2] + \" contatos · \" + p.compra + (p.compra === 1 ? \" clique em comprar\" : \" cliques em comprar\") +\n      (modo === \"hoje\" && dados.ontem ? \" · ontem: \" + dados.ontem.visitas + \" visitas\" : \"\");\n    SALAS.forEach(function (s, i) {\n      var el = salaEl(i), n = s.v(p), ant = i ? SALAS[i - 1].v(p) : n;\n      contar(el.querySelector(\".conta .num\"), n);\n      el.querySelector(\".nivel i\").style.width = (base ? Math.max(n ? 2 : 0, n / base * 100) : 0) + \"%\";\n      el.querySelector(\".passa\").innerHTML = i ? \"<b>\" + pct(n, ant) + \"</b> da sala anterior\" : \"ponto de partida\";\n      el.querySelector(\".sai\").textContent = i && ant - n > 0 ? \"−\" + (ant - n) + \" ficaram pra trás\" : \"\";\n    });\n    [].forEach.call($(\"#funil\").children, function (el, i) {\n      var n = ETAPAS[i].v(p), ant = i ? ETAPAS[i - 1].v(p) : n;\n      contar(el.querySelector(\".qt\"), n);\n      el.querySelector(\".barra\").style.width = (base ? Math.max(1, n / base * 100) : 0) + \"%\";\n      el.querySelector(\".passa\").innerHTML = i ? \"<b>\" + pct(n, ant) + \"</b> da etapa anterior\" : \"ponto de partida\";\n      el.querySelector(\".sai\").textContent = i && ant - n > 0 ? \"−\" + (ant - n) + \" saíram\" : \"\";\n    });\n    var parou = [], max = 1;\n    for (var n1 = 1; n1 <= NP; n1++) { var d = Math.max(0, p.c[n1] - p.c[n1 + 1]); parou.push(d); max = Math.max(max, d); }\n    var naPerg = {}; vivo.forEach(function (v) { if (v.ordem >= 1 && v.ordem <= NP) naPerg[v.ordem] = 1; });\n    [].forEach.call($(\"#trilha\").children, function (c, i) {\n      c.querySelector(\"i\").style.opacity = parou[i] ? .2 + .8 * parou[i] / max : 0;\n      c.classList.toggle(\"tem\", parou[i] > 0); c.classList.toggle(\"viva\", !!naPerg[i + 1]);\n      c.title = \"Pergunta \" + (i + 1) + \": \" + parou[i] + \" pararam aqui\";\n    });\n    var pior = parou.indexOf(Math.max.apply(null, parou));\n    $(\"#trilha-leg\").textContent = parou[pior] > 0 ? \"A pergunta \" + (pior + 1) + \" é onde mais gente parou: \" + parou[pior] + \". Borda dourada: tem alguém nela agora.\"\n      : \"Ninguém parou no meio das perguntas ainda. Borda dourada: tem alguém nela agora.\";\n    $(\"#corredor-nota\").textContent = p.c[NP + 1] + \" terminaram as 15. Cada boneco fica na pergunta em que a pessoa está agora.\";\n    var hs = dados.hoje.horas || [], mh = Math.max.apply(null, hs.concat([1])), hAgora = Number(String(dados.agora || \"\").slice(0, 2));\n    [].forEach.call($(\"#horas\").children, function (b, i) { b.style.height = (hs[i] ? Math.max(4, hs[i] / mh * 100) : 2) + \"%\"; b.className = i === hAgora ? \"agora-h\" : \"\"; b.title = i + \"h: \" + (hs[i] || 0) + \" visitas\"; });\n    var em = dados.emails || { hoje: 0, limite: 90 }, usado = Math.min(100, em.hoje / em.limite * 100);\n    contar($(\"#e-hoje\"), em.hoje); $(\"#e-lim\").textContent = em.limite;\n    $(\"#tanque\").querySelector(\"i\").style.width = usado + \"%\"; $(\"#tanque\").classList.toggle(\"cheio\", usado >= 80);\n    $(\"#e-txt\").textContent = usado >= 100 ? \"Limite batido: os próximos leads ficam sem e-mail hoje.\" : usado >= 80 ? \"Perto do limite do dia.\" : \"Sobram \" + (em.limite - em.hoje) + \".\";\n    montarFalas(p, vivo);\n  }\n\n  function diario() {\n    var feed = dados.feed || [], ul = $(\"#feed\");\n    if (!feed.length) return;\n    ul.innerHTML = feed.slice(0, 8).map(function (v) {\n      var ch = v.id + \":\" + verbo(v), novo = !primeira && !feedVisto[ch]; feedVisto[ch] = 1;\n      var quem = v.area ? \"Alguém de <b>\" + (AREAS[v.area] || \"outra área\") + \"</b>\" : \"Alguém\";\n      return '<li class=\"' + (novo ? \"novo\" : \"\") + '\"><time>' + v.hora + \"</time><span>\" + quem + \" \" +\n        (v.compra || v.oferta || v.ordem >= NP + 2 ? \"<em>\" + verbo(v) + \"</em>\" : verbo(v)) + (v.origem ? \" · veio de \" + v.origem : \"\") + \"</span></li>\";\n    }).join(\"\");\n  }\n\n  function montarFalas(p, vivo) {\n    var n = vivo.length, f = [];\n    f.push(n === 0 ? \"Nave vazia neste momento. Ninguém no site.\" : n === 1 ? \"Tem 1 pessoa a bordo agora.\" : \"Tem \" + n + \" pessoas a bordo agora.\");\n    var porSala = {}; vivo.forEach(function (v) { var s = salaDe(v); porSala[s] = (porSala[s] || 0) + 1; });\n    var cheia = Object.keys(porSala).sort(function (a, b) { return porSala[b] - porSala[a]; })[0];\n    if (n > 1 && cheia !== undefined) f.push(\"A sala mais cheia agora é “\" + SALAS[cheia].nome + \"”, com \" + porSala[cheia] + \".\");\n    var maior = 0, onde = 0;\n    for (var i = 1; i < SALAS.length; i++) { var q = SALAS[i - 1].v(p) - SALAS[i].v(p); if (q > maior) { maior = q; onde = i; } }\n    if (maior > 0) f.push((modo === \"hoje\" ? \"Hoje a\" : \"A\") + \" porta que mais segura gente é a de “\" + SALAS[onde].nome + \"”: \" + maior + \" não passaram.\");\n    if (p.c[0] > 0) f.push(\"De cada 100 visitas\" + (modo === \"hoje\" ? \" de hoje\" : \"\") + \", \" + Math.round(p.c[NP + 2] / p.c[0] * 100) + \" deixam o contato.\");\n    if (p.oferta > 0) f.push(p.compra + \" de \" + p.oferta + \" pessoas que viram a oferta clicaram em comprar.\");\n    if (p.volta > 0) f.push(p.volta + (p.volta === 1 ? \" pessoa voltou\" : \" pessoas voltaram\") + \" pelo link do e-mail.\");\n    falas = f;\n  }\n  function trocarFala() {\n    if (!falas.length) return;\n    iFala = (iFala + 1) % falas.length;\n    var s = $(\"#fala\"); s.textContent = falas[iFala]; s.style.animation = \"none\"; void s.offsetWidth; s.style.animation = \"\";\n  }\n\n  function receber(d) {\n    if (typeof d === \"string\") { try { d = JSON.parse(d); } catch (e) { d = null; } }\n    if (!d || !d.hoje) { $(\"#idade\").textContent = \"sem acesso aos dados\"; return; }\n    var era = primeira;\n    dados = d; ultimo = Date.now();\n    $(\"#relogio\").textContent = String(d.agora || \"\").slice(0, 5);\n    pintar(); tripular(d.vivo || []); diario();\n    primeira = false;\n    if (era) { iFala = -1; trocarFala(); }\n  }\n  function falhou() { $(\"#idade\").textContent = \"sem conexão, tentando de novo\"; }\n\n  var temScript = typeof google !== \"undefined\" && google.script && google.script.run;\n  function buscar() {\n    if (document.hidden) return;\n    if (temScript) google.script.run.withSuccessHandler(receber).withFailureHandler(falhou).dadosPainel();\n    else receber(simular());\n  }\n\n  var sim = null;\n  function simular() {\n    var agora = new Date(), hh = agora.getHours();\n    if (!sim) { sim = { vis: [], seq: 0 }; for (var i = 0; i < 90; i++) sim.vis.push(novaVis(Math.floor(Math.random() * (hh + 1)), true)); }\n    sim.vis.push(novaVis(hh, false)); if (Math.random() < .6) sim.vis.push(novaVis(hh, false));\n    sim.vis.forEach(function (v) { if (v.vivo && Math.random() < .6) avancar(v); });\n    function novaVis(h, velha) {\n      var v = { id: \"d\" + (sim.seq++), ordem: 0, area: Object.keys(AREAS)[Math.floor(Math.random() * 15)], origem: Math.random() < .3 ? \"ig\" : \"\", h: h, vivo: !velha, play: 0, oferta: 0, compra: 0, t: Date.now() };\n      if (velha) { v.vivo = true; for (var k = 0; k < 26 && v.vivo; k++) avancar(v); v.vivo = false; }\n      return v;\n    }\n    function avancar(v) {\n      var chance = v.ordem === 0 ? .6 : v.ordem === 1 ? .8 : v.ordem === NP + 1 ? .88 : .97;\n      if (v.compra) { v.vivo = false; return; }\n      v.t = Date.now();\n      if (v.ordem < NP + 3) { if (Math.random() < chance) v.ordem += 1; else v.vivo = false; }\n      else if (!v.play) { if (Math.random() < .88) v.play = 1; else v.vivo = false; }\n      else if (!v.oferta) { if (Math.random() < .78) v.oferta = 1; else v.vivo = false; }\n      else { if (Math.random() < .12) v.compra = 1; v.vivo = false; }\n    }\n    var c = []; for (var k = 0; k <= NP + 3; k++) c.push(sim.vis.filter(function (v) { return v.ordem >= k; }).length);\n    var horas = []; for (var h = 0; h < 24; h++) horas.push(sim.vis.filter(function (v) { return v.h === h; }).length);\n    var cont = function (campo) { return sim.vis.filter(function (v) { return v[campo]; }).length; };\n    var bloco = { c: c, play: cont(\"play\"), oferta: cont(\"oferta\"), compra: cont(\"compra\"), volta: 3, horas: horas };\n    var hm = function (t) { var d = new Date(t); return (\"0\" + d.getHours()).slice(-2) + \":\" + (\"0\" + d.getMinutes()).slice(-2); };\n    var limpo = function (v) { return { id: v.id, ordem: v.ordem, area: v.area, origem: v.origem, play: v.play, oferta: v.oferta, compra: v.compra, hora: hm(v.t) }; };\n    return { agora: hm(Date.now()) + \":00\", hoje: bloco, tudo: bloco, ontem: { visitas: 74, leads: 19 },\n      vivo: sim.vis.filter(function (v) { return v.vivo; }).map(limpo),\n      feed: sim.vis.slice().sort(function (a, b) { return b.t - a.t; }).slice(0, 10).map(limpo),\n      emails: { hoje: c[NP + 2], limite: 90 } };\n  }\n\n  montar();\n  if (!temScript) { $(\"#selo\").classList.add(\"demo\"); $(\"#selo-txt\").textContent = \"Demonstração · números inventados\"; INTERVALO = 4000; }\n  [].forEach.call(document.querySelectorAll(\".modo button\"), function (b) {\n    b.addEventListener(\"click\", function () {\n      modo = b.dataset.modo;\n      [].forEach.call(document.querySelectorAll(\".modo button\"), function (x) { x.setAttribute(\"aria-pressed\", String(x === b)); });\n      pintar(); iFala = -1; trocarFala();\n    });\n  });\n  buscar();\n  setInterval(buscar, INTERVALO);\n  setInterval(trocarFala, 6000);\n  setInterval(function () { if (ultimo) $(\"#idade\").textContent = \"há \" + Math.round((Date.now() - ultimo) / 1000) + \" s\"; }, 1000);\n  document.addEventListener(\"visibilitychange\", function () { if (!document.hidden && Date.now() - ultimo > 8000) buscar(); });\n})();\n</script>\n</body>\n</html>\n";
/* ===== PAINEL AO VIVO (fim) ===== */
