/* ============================================================
   APP — fluxo do quiz, captura, resultado, eventos e imagem.
   Para trocar textos de perguntas/cartas: js/dados.js.
   Para trocar destino de leads, oferta e pixel: js/config.js.
   ============================================================ */
(function () {
  "use strict";
  var C = window.CONFIG, P = window.PERGUNTAS;
  var palco = document.getElementById("palco");
  var btVoltar = document.getElementById("voltar");
  var inv = document.getElementById("inventario");
  var aviso = document.getElementById("aviso");
  var semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var estado = { tela: "inicio", i: 0, r: {}, lead: {}, mapa: null, travado: false };
  var mascoteSrc = "assets/merlin.svg";
  var slotsAntes = 0;

  /* ---------- utilidades ---------- */
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(s, raiz) { return (raiz || document).querySelector(s); }
  function $$(s, raiz) { return Array.prototype.slice.call((raiz || document).querySelectorAll(s)); }
  function avisar(texto) {
    aviso.textContent = texto; aviso.classList.add("visivel");
    clearTimeout(avisar.t); avisar.t = setTimeout(function () { aviso.classList.remove("visivel"); }, 2600);
  }

  /* ---------- mascote: usa o PNG do config se existir ---------- */
  (function () {
    if (!C.mascote) return;
    var img = new Image();
    img.onload = function () { mascoteSrc = C.mascote; $$("[data-mascote]").forEach(function (el) { el.src = mascoteSrc; }); };
    img.src = C.mascote;
  })();

  /* ---------- UTM: lê da URL, guarda na sessão e leva até o lead e a oferta ---------- */
  var CAMPOS_UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid"];
  var utm = (function () {
    var salvo = {};
    try { salvo = JSON.parse(sessionStorage.getItem("merlin_utm") || "{}"); } catch (e) {}
    var q = new URLSearchParams(location.search);
    CAMPOS_UTM.forEach(function (k) { if (q.get(k)) salvo[k] = q.get(k).slice(0, 200); });
    try { sessionStorage.setItem("merlin_utm", JSON.stringify(salvo)); } catch (e) {}
    return salvo;
  })();

  /* ---------- rastreamento ---------- */
  window.dataLayer = window.dataLayer || [];
  if (C.gtmId) {
    window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    var g = document.createElement("script"); g.async = true;
    g.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(C.gtmId);
    document.head.appendChild(g);
  }
  if (C.metaPixelId) {
    /* eslint-disable */
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    /* eslint-enable */
    window.fbq("init", C.metaPixelId); window.fbq("track", "PageView");
  }
  /* ---------- funil: uma linha por visita na planilha, com a etapa mais longe que a pessoa chegou ---------- */
  var ETAPAS = ["Abriu a página", "Começou o quiz"];
  for (var en = 1; en <= P.length; en++) ETAPAS.push("Respondeu a pergunta " + en);
  ETAPAS.push("Deixou o contato", "Viu o resultado");
  var ORDEM_LEAD = P.length + 2, ORDEM_RESULTADO = P.length + 3;
  var visita = (function () {
    var v = null;
    try { v = JSON.parse(sessionStorage.getItem("merlin_visita") || "null"); } catch (e) {}
    if (!v || !/^[a-z0-9]{10,24}$/.test(v.sid || "")) {
      v = { sid: (Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 20), ordem: 0, play: "", oferta: "", compra: "", area: "" };
    }
    return v;
  })();
  // Link do e-mail do mapa: ?oferta=1&s=<código da visita>. Reaproveita a mesma linha da planilha.
  var qsEmail = new URLSearchParams(location.search), viaEmail = !!qsEmail.get("oferta");
  if (viaEmail) {
    var sidEmail = qsEmail.get("s") || "";
    if (/^[a-z0-9]{10,24}$/.test(sidEmail)) { visita.sid = sidEmail; visita.ordem = Math.max(visita.ordem, ORDEM_RESULTADO); }
    visita.volta = "sim";
  }
  // Página só do vídeo (video/index.html): headline, fala do Merlin e VSL. Com ?s=<código>, liga o play e a compra ao lead.
  var soVideo = window.MERLIN_PAGINA === "video";
  if (soVideo) {
    var sidVideo = qsEmail.get("s") || "";
    if (/^[a-z0-9]{10,24}$/.test(sidVideo)) { visita.sid = sidVideo; visita.ordem = Math.max(visita.ordem, ORDEM_RESULTADO); }
  }
  var visitaSuja = false, visitaUltimoEnvio = 0;
  var funilLigado = !!C.webhookUrl && C.funil !== false && !new URLSearchParams(location.search).get("demo");
  function enviarVisita() {
    if (!funilLigado || !visitaSuja) return;
    visitaSuja = false; visitaUltimoEnvio = Date.now();
    postar(C.webhookUrl, Object.assign({ tipo: "visita", sid: visita.sid, ordem: visita.ordem, etapa: ETAPAS[visita.ordem] || "",
      area: visita.area, play: visita.play, oferta: visita.oferta, compra: visita.compra, volta: visita.volta || "", np: P.length, pagina: location.origin + location.pathname }, utm));
  }
  function marcarVisita(nome, dados) {
    var ordem = -1, agora = false;
    if (nome === "pagina_aberta") { ordem = 0; agora = true; }
    else if (nome === "voltou_email") { agora = true; }
    else if (nome === "quiz_inicio") { ordem = 1; agora = true; }
    else if (nome === "quiz_pergunta") ordem = 1 + Number(dados && dados.numero || 0);
    else if (nome === "lead_capturado") { ordem = ORDEM_LEAD; agora = true; }
    else if (nome === "resultado_visto") { ordem = ORDEM_RESULTADO; agora = true; }
    else if (nome === "video_play") { if (visita.play) return; visita.play = "sim"; agora = true; }
    else if (nome === "oferta_revelada") { if (visita.oferta) return; visita.oferta = "sim"; agora = true; }
    else if (nome === "entrou_lista" || nome === "clique_checkout") { if (visita.compra) return; visita.compra = "sim"; agora = true; }
    else return;
    if (ordem >= 0) { if (ordem <= visita.ordem && nome !== "pagina_aberta") return; if (ordem > visita.ordem) visita.ordem = ordem; }
    if (!visita.area && estado && estado.r && estado.r.areas && estado.r.areas.length) visita.area = String(estado.r.areas[0]).slice(0, 30);
    visitaSuja = true;
    try { sessionStorage.setItem("merlin_visita", JSON.stringify(visita)); } catch (e) {}
    // Marcos vão na hora; perguntas vão no máximo a cada 15 s, e o resto sai quando a pessoa deixa a página.
    if (agora || Date.now() - visitaUltimoEnvio > 15000) enviarVisita();
  }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") enviarVisita(); });
  window.addEventListener("pagehide", enviarVisita);

  function evento(nome, dados) {
    marcarVisita(nome, dados);
    var d = Object.assign({}, dados || {}, utm);
    window.dataLayer.push(Object.assign({ event: nome }, d));
    if (typeof window.gtag === "function") window.gtag("event", nome, d);
    if (typeof window.fbq === "function") {
      if (nome === "lead_capturado") window.fbq("track", "Lead");
      else window.fbq("trackCustom", nome, dados || {});
    }
    if (C.eventosUrl) postar(C.eventosUrl, Object.assign({ tipo: "evento", evento: nome, data: new Date().toISOString() }, d));
  }
  function postar(url, corpo) {
    // text/plain + no-cors: funciona com Google Apps Script, Make, Zapier e n8n sem configurar CORS.
    try {
      fetch(url, { method: "POST", mode: "no-cors", keepalive: true, headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(corpo) })
        .catch(function () {});
    } catch (e) {}
  }

  /* ---------- peças de tela ---------- */
  function merlin(fala) {
    return '<div class="merlin"><div class="mascote"><img src="' + esc(mascoteSrc) + '" data-mascote alt="" width="64" height="80"></div>' +
      '<p class="balao" id="fala" aria-live="polite">' + esc(fala) + "</p></div>";
  }
  function falar(texto) {
    var b = $("#fala"); if (!b) return;
    b.textContent = texto; b.classList.remove("troca"); void b.offsetWidth; b.classList.add("troca");
    var m = $(".mascote"); if (m) { m.classList.remove("pula"); void m.offsetWidth; m.classList.add("pula"); }
  }
  function mostrar(html, classe, voltando) {
    palco.innerHTML = '<section class="tela ' + (classe || "") + (voltando ? " volta" : "") + '">' + html + "</section>";
    window.scrollTo(0, 0);
    var h = $("h1", palco); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    estado.travado = false;
  }
  function inventario(n, visivel) {
    inv.hidden = !visivel;
    $("#inv-num").textContent = n + "/6";
    $("[role=progressbar]", inv).setAttribute("aria-valuenow", n);
    $$(".slots i", inv).forEach(function (s, k) {
      s.classList.toggle("cheio", k < n);
      s.classList.toggle("novo", k < n && k >= slotsAntes);
    });
    slotsAntes = n;
  }

  /* ---------- perguntas ---------- */
  function campoVisivel(q) {
    if (!q.campo) return false;
    if (!q.campo.mostrarSe) return true;
    var v = estado.r[q.grupos[0].chave];
    return Array.isArray(v) ? v.indexOf(q.campo.mostrarSe) >= 0 : v === q.campo.mostrarSe;
  }
  // Grupo que só aparece depois de uma resposta (ex.: especialidades, só pra quem marcou marketing).
  function grupoVisivel(g) { return !g.mostrarSe || estado.r[g.mostrarSe.chave] === g.mostrarSe.valor; }
  // Opção que só vale pra alguns nichos (campo "nichos" na opção).
  function opcoesDe(g) { return g.opcoes.filter(function (o) { return !o.nichos || o.nichos.indexOf(estado.r.nicho) >= 0; }); }
  function precisaBotao(q) {
    return campoVisivel(q) || (q.grupos || []).some(function (g) { return g.tipo === "multi" && grupoVisivel(g); });
  }
  function completa(q) {
    var ok = (q.grupos || []).every(function (g) {
      if (!grupoVisivel(g) || g.opcional) return true;
      var v = estado.r[g.chave];
      return g.tipo === "multi" ? v && v.length > 0 : !!v;
    });
    if (campoVisivel(q) && !q.campo.opcional) ok = ok && !!(estado.r[q.campo.chave] || "").trim();
    return ok;
  }

  function telaPergunta(voltando) {
    estado.tela = "pergunta";
    var q = P[estado.i], r = estado.r, html = "";
    html += merlin(q.fala);
    html += '<p class="passo">Pergunta ' + (estado.i + 1) + " de " + P.length + "</p>";
    html += '<h1 class="pergunta">' + esc(q.titulo) + "</h1>";
    if (q.ajuda) html += '<p class="ajuda" id="ajuda">' + esc(q.ajuda) + "</p>";

    (q.grupos || []).forEach(function (g) {
      var ops = opcoesDe(g);
      html += '<div class="grupo" data-grupo="' + esc(g.chave) + '"' + (grupoVisivel(g) ? "" : " hidden") + ">";
      if (g.rotulo) html += '<h2 class="grupo-rotulo">' + esc(g.rotulo) + "</h2>";
      if (g.ajuda) html += '<p class="ajuda">' + esc(g.ajuda) + "</p>";
      var curtas = !g.escala && ops.length >= 6 && ops.every(function (o) { return o.rotulo.length <= 30; });
      html += '<div class="opcoes' + (g.escala ? " escala" : curtas ? " duas" : "") + '" role="group" aria-label="' + esc(g.rotulo || q.titulo) + '">';
      ops.forEach(function (o) {
        var marcada = g.tipo === "multi" ? (r[g.chave] || []).indexOf(o.id) >= 0 : r[g.chave] === o.id;
        html += '<button type="button" class="opcao" data-g="' + esc(g.chave) + '" data-id="' + esc(o.id) + '" aria-pressed="' + marcada + '">' + esc(o.rotulo) + (o.descricao ? '<span class="op-desc">' + esc(o.descricao) + "</span>" : "") + "</button>";
      });
      html += "</div>";
      if (g.extremos) html += '<p class="extremos"><span>' + esc(g.extremos[0]) + "</span><span>" + esc(g.extremos[1]) + "</span></p>";
      html += "</div>";
    });

    if (q.campo) {
      var c = q.campo;
      html += '<div class="campo" id="bloco-campo"' + (campoVisivel(q) ? "" : " hidden") + ">" +
        '<label for="campo">' + esc(c.rotulo) + "</label>" +
        '<input type="text" id="campo" maxlength="80" autocomplete="off" enterkeyhint="done" placeholder="' + esc(c.placeholder || "") + '" value="' + esc(r[c.chave] || "") + '">';
      var sug = (c.sugestoesPorArea && c.sugestoesPorArea[(r.areas || [])[0]]) || c.sugestoes;
      if (sug) {
        html += '<div class="sugestoes" role="group" aria-label="Sugestões">';
        sug.forEach(function (s) { html += '<button type="button" class="chip" aria-pressed="' + (r[c.chave] === s) + '">' + esc(s) + "</button>"; });
        html += "</div>";
      }
      html += "</div>";
    }
    html += '<div class="acoes" id="acoes"' + (precisaBotao(q) ? "" : " hidden") + '><button type="button" class="botao" id="continuar">Continuar</button></div>';

    mostrar(html, "", voltando);
    btVoltar.hidden = false;
    inventario(Math.min(5, Math.floor(estado.i * 6 / P.length)), true);
    sincronizar(q);
  }

  function sincronizar(q) {
    var r = estado.r;
    (q.grupos || []).forEach(function (g) {
      var bg = palco.querySelector('.grupo[data-grupo="' + g.chave + '"]'); if (bg) bg.hidden = !grupoVisivel(g);
      var cheio = g.tipo === "multi" && (r[g.chave] || []).length >= (g.max || 99);
      $$('.opcao[data-g="' + g.chave + '"]').forEach(function (b) {
        var marcada = g.tipo === "multi" ? (r[g.chave] || []).indexOf(b.dataset.id) >= 0 : r[g.chave] === b.dataset.id;
        b.setAttribute("aria-pressed", marcada);
        if (g.tipo === "multi") b.setAttribute("aria-disabled", cheio && !marcada);
      });
    });
    var bloco = $("#bloco-campo"); if (bloco) bloco.hidden = !campoVisivel(q);
    $("#acoes").hidden = !precisaBotao(q);
    $("#continuar").disabled = !completa(q);
    if (q.campo) $$(".chip").forEach(function (ch) { ch.setAttribute("aria-pressed", r[q.campo.chave] === ch.textContent); });
  }

  function responder(q) {
    if (estado.travado || !completa(q)) return;
    estado.travado = true;
    (q.grupos || []).forEach(function (g) {
      if (g.padrao && grupoVisivel(g) && !(estado.r[g.chave] || []).length) estado.r[g.chave] = g.padrao.slice();
    });
    var reacao = q.reacaoPadrao || "Anotado.";
    (q.grupos || []).forEach(function (g) {
      g.opcoes.forEach(function (o) { if (o.reacao && estado.r[g.chave] === o.id) reacao = o.reacao; });
    });
    var g0 = (q.grupos || [])[0];
    if (g0 && g0.escala) {
      var nota = Number(estado.r[g0.chave]);
      if (nota <= 4 && q.reacaoBaixa) reacao = q.reacaoBaixa;
      if (nota >= 8 && q.reacaoAlta) reacao = q.reacaoAlta;
    }
    falar(reacao);
    evento("quiz_pergunta", { numero: estado.i + 1, pergunta: q.id });
    var n = Math.min(5, Math.floor((estado.i + 1) * 6 / P.length));
    inventario(n, true);
    setTimeout(function () {
      if (estado.i < P.length - 1) { estado.i++; telaPergunta(); }
      else telaLead();
    }, semMovimento ? 500 : 850);
  }

  palco.addEventListener("click", function (e) {
    var alvo = e.target.closest("button, a"); if (!alvo) return;
    var q = P[estado.i];

    if (alvo.id === "comecar" || alvo.dataset.comecar) { evento("quiz_inicio"); estado.i = 0; telaPergunta(); return; }

    if (estado.tela === "pergunta") {
      if (estado.travado) return;
      if (alvo.classList.contains("opcao")) {
        var g = q.grupos.filter(function (x) { return x.chave === alvo.dataset.g; })[0], id = alvo.dataset.id;
        if (g.tipo === "multi") {
          var lista = (estado.r[g.chave] || []).slice(), k = lista.indexOf(id);
          var op = g.opcoes.filter(function (o) { return o.id === id; })[0];
          if (k >= 0) lista.splice(k, 1);
          else if (op.exclusiva) lista = [id];
          else {
            lista = lista.filter(function (x) { return !g.opcoes.some(function (o) { return o.id === x && o.exclusiva; }); });
            if (lista.length < (g.max || 99)) lista.push(id);
            else { falar("São só " + g.max + ". Desmarque uma pra trocar."); return; }
          }
          estado.r[g.chave] = lista;
        } else {
          estado.r[g.chave] = id;
          var esc0 = g.opcoes.filter(function (o) { return o.id === id; })[0];
          if (esc0 && esc0.define) Object.keys(esc0.define).forEach(function (k) { estado.r[k] = Array.isArray(esc0.define[k]) ? esc0.define[k].slice() : esc0.define[k]; });
        }
        sincronizar(q);
        var revelado = q.grupos.filter(function (x) { return x.mostrarSe && x.mostrarSe.chave === g.chave && x.mostrarSe.valor === id; })[0];
        if (revelado) { var br = palco.querySelector('.grupo[data-grupo="' + revelado.chave + '"]'); if (br && br.scrollIntoView) br.scrollIntoView({ behavior: semMovimento ? "auto" : "smooth", block: "center" }); }
        if (q.campo && q.campo.mostrarSe === id && campoVisivel(q)) { var cp = $("#campo"); if (cp) cp.focus(); }
        if (!precisaBotao(q)) responder(q);
        return;
      }
      if (alvo.classList.contains("chip")) {
        estado.r[q.campo.chave] = alvo.textContent; $("#campo").value = alvo.textContent; sincronizar(q); return;
      }
      if (alvo.id === "continuar") { responder(q); return; }
    }

    if (alvo.id === "baixar") { baixar(); return; }
    if (alvo.id === "compartilhar") { compartilhar(); return; }
    if (alvo.dataset.lista) { entrarNaLista(alvo); return; }
    if (alvo.dataset.mapa) { e.preventDefault(); var topo = document.getElementById("mapa"); if (topo) topo.scrollIntoView({ behavior: semMovimento ? "auto" : "smooth" }); return; }
    if (alvo.dataset.oferta) { e.preventDefault(); irParaOferta(); return; }
    if (alvo.dataset.checkout) { evento("clique_checkout"); return; }
    if (alvo.dataset.carta) { evento("clique_carta", { item: alvo.dataset.carta }); }
  });

  palco.addEventListener("input", function (e) {
    if (estado.tela === "pergunta" && e.target.id === "campo") {
      var q = P[estado.i]; estado.r[q.campo.chave] = e.target.value; sincronizar(q);
    }
    if (e.target.id === "whatsapp") e.target.value = mascaraFone(e.target.value);
  });
  palco.addEventListener("keydown", function (e) {
    if (estado.tela === "pergunta" && e.key === "Enter" && e.target.id === "campo") { e.preventDefault(); responder(P[estado.i]); }
  });

  btVoltar.addEventListener("click", function () {
    if (estado.travado) return;
    if (estado.tela === "lead") { estado.i = P.length - 1; telaPergunta(true); }
    else if (estado.tela === "pergunta" && estado.i > 0) { estado.i--; telaPergunta(true); }
    else location.reload();
  });

  /* ---------- captura ---------- */
  function mascaraFone(v) {
    var d = v.replace(/\D/g, "").slice(0, 11);
    if (d.length <= 2) return d.length ? "(" + d : "";
    if (d.length <= 6) return "(" + d.slice(0, 2) + ") " + d.slice(2);
    if (d.length <= 10) return "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);
    return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
  }

  function telaLead() {
    estado.tela = "lead";
    var l = estado.lead;
    mostrar(
      merlin("Seu mapa está quase pronto.") +
      '<h1 class="pergunta">Pra onde eu mando seu Mapa?</h1>' +
      '<p class="ajuda">Você vê o resultado na tela logo em seguida.</p>' +
      '<form id="form-lead" novalidate>' +
      '<div class="campo"><label for="nome">Seu nome</label><input type="text" id="nome" name="nome" autocomplete="given-name" maxlength="60" value="' + esc(l.nome || "") + '"><p class="erro" id="erro-nome" hidden>Digite seu nome.</p></div>' +
      '<div class="campo"><label for="whatsapp">WhatsApp com DDD</label><input type="tel" id="whatsapp" name="whatsapp" inputmode="numeric" autocomplete="tel-national" placeholder="(11) 91234-5678" value="' + esc(l.whatsapp || "") + '"><p class="erro" id="erro-whatsapp" hidden>Confira o número com DDD.</p></div>' +
      '<div class="campo"><label for="email">E-mail</label><input type="email" id="email" name="email" inputmode="email" autocomplete="email" maxlength="120" value="' + esc(l.email || "") + '"><p class="erro" id="erro-email" hidden>Confira o e-mail.</p></div>' +
      '<label class="consent"><input type="checkbox" id="consent"><span>Concordo em receber meu Mapa de IA e mensagens do Merlin por WhatsApp e e-mail. Posso sair quando quiser. <a href="privacidade.html" target="_blank" rel="noopener">Política de privacidade</a></span></label>' +
      '<p class="erro" id="erro-consent" hidden>Marque a caixa pra eu poder te mandar o mapa.</p>' +
      '<div class="acoes"><button type="submit" class="botao">Ver meu Mapa de IA</button></div>' +
      "</form>");
    btVoltar.hidden = false;
    inventario(5, true);
    $("#form-lead").addEventListener("submit", enviarLead);
  }

  function enviarLead(e) {
    e.preventDefault();
    var nome = $("#nome").value.trim(), fone = $("#whatsapp").value, email = $("#email").value.trim();
    var erros = {
      nome: nome.length < 2,
      whatsapp: fone.replace(/\D/g, "").length < 10,
      email: !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email),
      consent: !$("#consent").checked
    };
    var primeiro = null;
    Object.keys(erros).forEach(function (k) {
      var campo = $("#" + k), msg = $("#erro-" + k);
      msg.hidden = !erros[k];
      campo.setAttribute("aria-invalid", erros[k]);
      if (erros[k]) campo.setAttribute("aria-describedby", "erro-" + k); else campo.removeAttribute("aria-describedby");
      if (erros[k] && !primeiro) primeiro = campo;
    });
    if (primeiro) { primeiro.focus(); falar("Falta um detalhe aqui."); return; }

    estado.lead = { nome: nome, whatsapp: fone, email: email };
    estado.mapa = window.Logica.montarMapa(estado.r, nome);
    var registro = montarRegistro();
    try { localStorage.removeItem("merlin_ultimo_lead"); } catch (err) {} // apaga a cópia que versões antigas deixavam no navegador
    if (C.webhookUrl) postar(C.webhookUrl, registro);
    else console.info("[Merlin] webhookUrl vazio em js/config.js. Lead não enviado:", registro);
    evento("lead_capturado", { area: (estado.r.areas || []).join(",") });
    telaMontando();
  }

  // Uma linha "plana", pronta pra virar linha de planilha: uma coluna por chave de pergunta.
  function montarRegistro() {
    var r = estado.r, m = estado.mapa;
    var reg = { tipo: "lead", data: new Date().toISOString(), nome: estado.lead.nome, whatsapp: estado.lead.whatsapp, email: estado.lead.email, consentimento: "sim" };
    P.forEach(function (q) {
      (q.grupos || []).forEach(function (g) {
        var v = r[g.chave], lista = Array.isArray(v) ? v : v == null ? [] : [v];
        reg[g.chave] = lista.map(function (id) {
          var o = g.opcoes.filter(function (x) { return x.id === id; })[0];
          return o ? o.rotulo : id;
        }).join(", ");
      });
      if (q.campo) reg[q.campo.chave] = r[q.campo.chave] || "";
    });
    reg.certificados = m.certificados.map(function (c) { return c.nome; }).join(" | ");
    reg.competencias = m.competencias.map(function (c) { return c.nome + " (" + c.repo + ")"; }).join(" | ");
    reg.pagina = location.origin + location.pathname;
    reg.sid = visita.sid;   // liga o lead à linha dele na aba "visitas" (vídeo, oferta, compra)
    // O mapa completo, com os links, pro script montar o e-mail (não vira coluna na planilha).
    reg.mapa = {
      titulo: m.titulo,
      certificados: m.certificados.map(function (c) { return { nome: c.nome, emissor: c.emissor, tempo: c.tempo, pago: !!c.pago, aprende: c.aprende, link: c.link }; }),
      competencias: m.competencias.map(function (c) { return { nome: c.nome, papel: c.papel, faz: c.faz, link: c.link }; })
    };
    return Object.assign(reg, utm);
  }

  /* ---------- montando + resultado ---------- */
  function telaMontando() {
    estado.tela = "montando";
    btVoltar.hidden = true;
    mostrar('<div class="baralho" aria-hidden="true"><i></i><i></i><i></i></div><h1 role="status">Montando seu mapa…</h1><p>Cruzando suas respostas com o catálogo.</p>', "montando");
    inventario(5, true);
    setTimeout(telaResultado, semMovimento ? 1200 : 2600);
  }

  function doisDigitos(n) { return (n < 10 ? "0" : "") + n; }
  // Cartas do mapa: sem link pra fora da página, pra pessoa seguir até a oferta.
  function cartaCert(c, n) {
    return '<article class="carta" style="--n:' + n + '"><div class="carta-topo"><span class="num">' + doisDigitos(n + 1) + "</span>" +
      (c.selo ? '<span class="selo">' + esc(c.selo) + "</span>" : "") + "</div>" +
      "<h3>" + esc(c.nome) + "</h3>" +
      '<p class="meta">' + esc(c.emissor) + " · " + esc(c.tempo) + " · " + (c.pago ? "Pago" : "Grátis") + "</p>" +
      '<p class="texto"><b>Por que conta:</b> ' + esc(c.gancho || c.porque) + "</p>" +
      (c.aprende ? '<p class="texto"><b>O que você aprende:</b> ' + esc(c.aprende) + "</p>" : "") + "</article>";
  }
  function cartaComp(c, n) {
    var faz = c.faz ? c.faz.charAt(0).toLowerCase() + c.faz.slice(1) : "";
    return '<article class="carta claude" style="--n:' + (n + 3) + '"><div class="carta-topo"><span class="tag-claude">' + esc(c.tipoClaude) + "</span></div>" +
      (c.papel ? '<p class="papel">' + esc(c.papel) + "</p>" : "") +
      "<h3>" + esc(c.nome) + "</h3>" +
      '<p class="repo">' + esc(c.repo) + "</p>" +
      '<p class="meta"><span aria-hidden="true">★ </span>' + esc(c.estrelas) + "</p>" +
      '<p class="texto"><b>O que é:</b> ' + esc(c.resumo) + "</p>" +
      (faz ? '<p class="texto"><b>Com o Claude, você consegue:</b> ' + esc(faz) + "</p>" : "") + "</article>";
  }

  // Diagnóstico: devolve pra pessoa o que ela mesma respondeu (notas de 0 a 10 e candidaturas).
  var CANDIDATURAS = { "0": "Nenhuma vaga", "1a5": "1 a 5 vagas", "6a20": "6 a 20 vagas", "20mais": "Mais de 20 vagas" };
  function diagnostico() {
    var r = estado.r, itens = [];
    function tem(v) { return v != null && v !== ""; }
    var x = r.nota_ia_pesa, y = r.nota_curriculo_mostra;
    if (tem(x)) itens.push([esc(x) + " de 10", "é o peso que você acha que a IA vai ter na sua próxima contratação."]);
    if (tem(y)) itens.push([esc(y) + " de 10", "é quanto o seu currículo e o seu LinkedIn mostram disso hoje."]);
    if (CANDIDATURAS[r.candidaturas]) itens.push([CANDIDATURAS[r.candidaturas], "foi em quantas você se candidatou nos últimos 30 dias."]);
    if (!itens.length) return "";
    var fecho = "";
    if (tem(x) && tem(y)) fecho = Number(x) > Number(y)
      ? "A diferença entre " + esc(x) + " e " + esc(y) + " é o que separa você das entrevistas."
      : "Você já mostra o que sabe. Agora é mostrar o certificado certo pra cada vaga.";
    return '<h2 class="secao">O que você me contou</h2><ul class="diag">' + itens.map(function (i) {
      return "<li><b>" + i[0] + "</b><span>" + i[1] + "</span></li>";
    }).join("") + "</ul>" + (fecho ? '<p class="fecho">' + fecho + "</p>" : "");
  }

  function blocoMais(m) {
    if (!m.mais || !m.mais.length) return "";
    return '<details class="mais" id="mais"><summary>Mais ' + m.mais.length + " para a sua área</summary><ul>" + m.mais.map(function (c) {
      return '<li><a data-carta="' + esc(c.nome) + '" href="' + esc(c.link) + '" target="_blank" rel="noopener">' + esc(c.nome) + "</a><small>" + esc(c.tipo) + " · ★ " + esc(c.estrelas.replace(" no GitHub", "")) + "</small>" + esc(c.resumo) + "</li>";
    }).join("") + "</ul></details>";
  }

  function telaResultado() {
    estado.tela = "resultado";
    var m = estado.mapa;
    var video = C.videoOfertaUrl
      ? '<iframe src="' + esc(C.videoOfertaUrl) + '" title="Vídeo da oferta" loading="lazy" allow="accelerometer; gyroscope; autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>'
      : "Espaço do vídeo (mini VSL)";
    // Botão de compra. Sem checkoutUrl em js/config.js, o clique só registra o interesse.
    var checkout = C.checkoutUrl
      ? '<a class="botao" data-checkout="1" href="' + esc(comUtm(C.checkoutUrl)) + '">Quero entrar agora · ' + esc(C.precoOferta) + "</a>" +
        '<p class="micro">Dá pra começar ainda hoje.</p>'
      : '<button type="button" class="botao" data-lista="1">Quero entrar agora · ' + esc(C.precoOferta) + "</button>" +
        '<p class="micro" id="lista-aviso" role="status">Dá pra começar ainda hoje.</p>';
    // Oferta e garantia: ficam escondidas até a metade do vídeo (ofertaAposSegundos em js/config.js).
    var espera = C.videoOfertaUrl && C.ofertaAposSegundos > 0 && !viaEmail;
    // Com o envio por e-mail ligado, o mapa vai só no e-mail e a tela mostra direto o vídeo.
    var direto = viaEmail || soVideo || (!!(C.copiaEnviadaPor && C.webhookUrl) && C.mapaNaTela !== true);
    var revela = '<div class="revela" id="revela"' + (espera ? " hidden" : "") + ">" +
      '<div class="card-oferta"><p class="card-rotulo">O que você recebe</p>' +
      "<h3>Método Merlin: candidaturas com o Claude</h3>" +
      '<ul class="itens">' +
      '<li><span class="item-num">1</span><div><b>Skill 1 · Currículo</b>Currículo e LinkedIn com as palavras-chave que o robô de seleção procura, pro recrutador ver você como a pessoa ideal pra vaga.</div></li>' +
      '<li><span class="item-num">2</span><div><b>Skill 2 · Candidaturas</b>Encontra as melhores vagas e se candidata a várias ao mesmo tempo, tudo no automático. Cada uma com currículo e mensagem personalizados pra vaga e pra empresa. Você só aprova.</div></li>' +
      '<li><span class="item-num">▶</span><div><b>Videoaula passo a passo</b>Mostrando cada clique. Você só responde o que o Claude perguntar.</div></li>' +
      '<li class="item-bonus"><span class="item-num">+</span><div><span class="mini-bonus">Bônus</span><b>Guia + videoaula de skills, plugins e repositórios</b>O que são, pra que servem e como usar cada um pra melhorar suas habilidades e competências na sua área.</div></li>' +
      "</ul>" + checkout + "</div>" +
      '<div class="card-garantia"><span class="garantia-selo" aria-hidden="true">7<small>dias</small></span>' +
      "<div><h3>Garantia de 7 dias</h3><p>Use, teste e, se não gostar ou não tiver resultado, é só pedir o reembolso em até 7 dias. Devolvemos o seu dinheiro.</p></div></div>" +
      (direto ? "" : '<p class="micro"><a href="#mapa" data-mapa="1">Ver meu mapa de novo <span aria-hidden="true">↑</span></a></p>') + "</div>";
    var primeiro = (estado.lead.nome || "").trim().split(/\s+/)[0];
    var fala = soVideo ? "Gravei um vídeo de 1 minuto pra você. Dá o play e assiste até o fim: eu mostro como o Claude consegue a vaga." : viaEmail ? "Seu mapa já está no seu e\u2011mail. Agora veja como colocar esses certificados em cada candidatura." : "Pronto" + (primeiro ? ", " + primeiro : "") + (direto
      ? ". Seu mapa está pronto, e uma cópia foi enviada pro seu " + String(C.copiaEnviadaPor).replace(/-/g, "\u2011") + "."
      : ". Seu mapa está aqui embaixo.");
    var mapaHtml = direto ? "" :
      '<h1 class="res-titulo" id="mapa">' + esc(m.titulo) + "</h1>" +
      '<h2 class="secao">Seus 3 certificados</h2><p class="secao-sub">Os que mais pesam pro seu perfil. O resto pode esperar.</p>' +
      '<div class="cartas">' + m.certificados.map(cartaCert).join("") + "</div>" +
      '<p class="bonus">Bônus</p><h2 class="bonus-titulo">E mais: 3 habilidades com o Claude pra enriquecer as competências do seu currículo e do seu LinkedIn</h2>' +
      '<p class="secao-sub">Skills, plugins e repositórios que colocam o Claude pra trabalhar na sua área. É o que mostra que você usa IA de verdade, além do certificado.</p>' +
      '<div class="cartas">' + m.competencias.map(cartaComp).join("") + "</div>" +
      merlin("O certificado e as suas habilidades com IA têm que estar do jeito certo pra cada vaga. É aqui que a maioria trava.").replace(' id="fala" aria-live="polite"', "").replace('class="merlin"', 'class="merlin meio"');

    // Ordem da tela: fala do Merlin -> (mapa, só sem envio por e-mail) -> oferta.
    mostrar(
      merlin(fala) + mapaHtml +
      '<section class="oferta" id="oferta" aria-labelledby="oferta-titulo">' +
      '<p class="selo-video">' + (soVideo ? "Vídeo de 1 minuto" : "Liberado pra quem terminou o quiz") + "</p>" +
      (direto ? '<h1 id="oferta-titulo">' : '<h2 id="oferta-titulo">') + "O Claude consegue a vaga de emprego pra você." + (direto ? "</h1>" : "</h2>") +
      '<div class="video' + (C.videoOfertaUrl ? " tem" : "") + (C.videoVertical ? " vertical" : "") + '">' + video + "</div>" +
      revela + "</section>", "resultado");
    btVoltar.hidden = true;
    inventario(6, !direto);   // na tela direta (mapa só no e-mail) a barrinha some
    if (espera) esperarVideo();
    if (viaEmail) { evento("voltou_email", {}); evento("oferta_revelada", {}); esperarVideo(); return; }
    evento("resultado_visto", { area: (estado.r.areas || []).join(","), certificados: m.certificados.length, competencias: m.competencias.length });
  }

  // Mostra a oferta quando o vídeo chega em C.ofertaAposSegundos.
  // 1) O player do Panda avisa o tempo por mensagem (panda_timeupdate).
  // 2) Reserva: se o aviso não vier, conta o tempo a partir do primeiro toque no player.
  var videoOuvindo = false, videoRelogio = null;
  function mostrarOferta() {
    var r = document.getElementById("revela"); if (!r || !r.hidden) return;
    r.hidden = false; r.classList.add("entrou");
    try { sessionStorage.setItem("merlin_oferta_vista", "1"); } catch (e) {}
    evento("oferta_revelada", {});
  }
  function esperarVideo() {
    try { if (sessionStorage.getItem("merlin_oferta_vista")) { mostrarOferta(); return; } } catch (e) {}
    if (videoOuvindo) return; videoOuvindo = true;
    window.addEventListener("message", function (e) {
      if (!/pandavideo\.com/.test(e.origin || "")) return;
      var d = e.data; if (typeof d === "string") { try { d = JSON.parse(d); } catch (err) { return; } }
      if (!d) return;
      if (/^panda_/.test(d.message || "")) { estado.videoTempo = true; if (videoRelogio) { clearTimeout(videoRelogio); videoRelogio = null; } }
      if (d.message === "panda_play" && !estado.videoPlay) { estado.videoPlay = true; evento("video_play", {}); }
      if (d.message === "panda_timeupdate") {
        estado.videoTempo = true; if (videoRelogio) { clearTimeout(videoRelogio); videoRelogio = null; }
        if (Number(d.currentTime) >= C.ofertaAposSegundos) mostrarOferta();
      }
      if (d.message === "panda_ended") mostrarOferta();
    });
    window.addEventListener("blur", function () {
      var a = document.activeElement;
      if (!a || a.tagName !== "IFRAME" || estado.videoTempo || videoRelogio) return;
      videoRelogio = setTimeout(mostrarOferta, C.ofertaAposSegundos * 1000);
    });
  }

  // Lista de espera da oferta: marca o interesse de quem já deixou o contato no quiz.
  function entrarNaLista(botao) {
    evento("entrou_lista", { area: (estado.r.areas || []).join(",") });
    var reg = Object.assign({ tipo: "lista_espera", data: new Date().toISOString(), nome: estado.lead.nome, whatsapp: estado.lead.whatsapp, email: estado.lead.email, pagina: location.origin + location.pathname }, utm);
    if (C.webhookUrl) postar(C.webhookUrl, reg);
    else console.info("[Merlin] webhookUrl vazio em js/config.js. Lista de espera não enviada:", reg);
    botao.disabled = true; botao.textContent = "Interesse registrado ✓";
    var aviso = document.getElementById("lista-aviso"); if (aviso) aviso.textContent = "Anotado. O pagamento ainda não está ligado; avisamos você quando abrir.";
  }

  function comUtm(url) {
    if (!url || url.charAt(0) === "#") return url;
    try {
      var u = new URL(url, location.href);
      Object.keys(utm).forEach(function (k) { if (!u.searchParams.has(k)) u.searchParams.set(k, utm[k]); });
      return u.toString();
    } catch (e) { return url; }
  }
  function irParaOferta() {
    evento("clique_oferta", { area: (estado.r.areas || []).join(",") });
    if (C.ofertaUrl.charAt(0) === "#") {
      var alvo = document.getElementById(C.ofertaUrl.slice(1));
      if (alvo) { alvo.scrollIntoView({ behavior: semMovimento ? "auto" : "smooth" }); var h = $("h1, h2", alvo); h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    } else setTimeout(function () { location.href = comUtm(C.ofertaUrl); }, 150);
  }

  /* ---------- imagem do mapa (story 1080x1920) ---------- */
  var COR = { fundo: "#14102a", roxo: "#7c4dff", creme: "#f6efdc", ouro: "#f5c542" };
  function quebrar(ctx, texto, largura, maxLinhas) {
    var palavras = texto.split(/\s+/), linhas = [], atual = "";
    palavras.forEach(function (p) {
      var teste = atual ? atual + " " + p : p;
      if (ctx.measureText(teste).width <= largura) atual = teste;
      else { if (atual) linhas.push(atual); atual = p; }
    });
    if (atual) linhas.push(atual);
    if (linhas.length > maxLinhas) {
      linhas = linhas.slice(0, maxLinhas);
      var ult = linhas[maxLinhas - 1];
      while (ult.length > 1 && ctx.measureText(ult + "…").width > largura) ult = ult.slice(0, -1);
      linhas[maxLinhas - 1] = ult.replace(/[\s,.]+$/, "") + "…";
    }
    return linhas;
  }
  function caixa(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function carregarImagem(src) {
    return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; });
  }

  function gerarImagem() {
    var m = estado.mapa, L = 1080, A = 1920, M = 72;
    var fontes = document.fonts && document.fonts.load
      ? Promise.all([document.fonts.load("900 40px Montserrat"), document.fonts.load("600 40px Montserrat")]).catch(function () {})
      : Promise.resolve();
    return Promise.all([fontes, carregarImagem(mascoteSrc)]).then(function (res) {
      var mascote = res[1], cv = document.createElement("canvas"); cv.width = L; cv.height = A;
      var ctx = cv.getContext("2d"), F = "Montserrat, Arial, sans-serif";
      ctx.fillStyle = COR.fundo; ctx.fillRect(0, 0, L, A);
      ctx.fillStyle = "rgba(124,77,255,.07)";
      for (var yy = 0; yy < A; yy += 90) for (var xx = (yy / 90) % 2 ? 90 : 0; xx < L; xx += 180) ctx.fillRect(xx, yy, 90, 90);
      ctx.textBaseline = "alphabetic";

      var y = 150;
      ctx.fillStyle = COR.ouro; ctx.font = "900 34px " + F; ctx.fillText("M A P A   D E   I A", M, y);
      y += 86; ctx.fillStyle = COR.creme; ctx.font = "900 66px " + F;
      quebrar(ctx, m.titulo, L - 2 * M, 2).forEach(function (l) { ctx.fillText(l, M, y); y += 76; });
      y += 4; ctx.fillStyle = "rgba(246,239,220,.85)"; ctx.font = "600 32px " + F;
      quebrar(ctx, m.frase, L - 2 * M, 3).forEach(function (l) { ctx.fillText(l, M, y); y += 44; });

      function secao(titulo, itens, base) {
        y += 34; ctx.fillStyle = COR.ouro; ctx.font = "900 30px " + F; ctx.fillText(titulo, M, y); y += 26;
        itens.forEach(function (it, k) {
          var h = 156;
          caixa(ctx, M, y, L - 2 * M, h, 24); ctx.fillStyle = "rgba(124,77,255,.26)"; ctx.fill();
          ctx.lineWidth = 4; ctx.strokeStyle = COR.roxo; ctx.stroke();
          caixa(ctx, M + 24, y + 28, 64, 64, 14); ctx.fillStyle = COR.ouro; ctx.fill();
          ctx.fillStyle = COR.fundo; ctx.font = "900 38px " + F; ctx.textAlign = "center"; ctx.fillText(String(base + k + 1), M + 56, y + 74); ctx.textAlign = "left";
          ctx.fillStyle = COR.creme; ctx.font = "900 36px " + F;
          ctx.fillText(quebrar(ctx, it.t, L - 2 * M - 140, 1)[0], M + 112, y + 68);
          ctx.fillStyle = COR.ouro; ctx.font = "600 28px " + F;
          ctx.fillText(quebrar(ctx, it.s, L - 2 * M - 140, 1)[0], M + 112, y + 114);
          y += h + 16;
        });
      }
      secao("3 CERTIFICADOS", m.certificados.map(function (c) { return { t: c.nome, s: c.emissor + " · " + c.tempo + " · " + (c.pago ? "Pago" : "Grátis") }; }), 0);
      secao("3 COMPETÊNCIAS COM CLAUDE", m.competencias.map(function (c) { return { t: c.nome, s: "★ " + c.estrelas }; }), 3);

      var by = A - 190;
      if (mascote) {
        ctx.imageSmoothingEnabled = false;
        var mh = 130, mw = mh * (mascote.naturalWidth || 4) / (mascote.naturalHeight || 5);
        ctx.drawImage(mascote, M, by, mw, mh);
        ctx.imageSmoothingEnabled = true;
      }
      ctx.fillStyle = COR.creme; ctx.font = "900 36px " + F; ctx.fillText("Monte o seu Mapa de IA", M + 150, by + 62);
      ctx.fillStyle = COR.ouro; ctx.font = "600 30px " + F; ctx.fillText(C.assinatura || "", M + 150, by + 108);

      return new Promise(function (ok) { cv.toBlob(ok, "image/png"); });
    });
  }

  function baixar() {
    evento("baixar_mapa");
    gerarImagem().then(function (blob) {
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "meu-mapa-de-ia.png";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      avisar("Imagem salva.");
    });
  }
  function compartilhar() {
    evento("compartilhar_mapa");
    var url = C.urlCompartilhar || location.origin + location.pathname;
    var texto = "Montei meu Mapa de IA com o Merlin: 3 certificados + 3 competências com Claude. Monte o seu:";
    function copiar() {
      if (navigator.clipboard) navigator.clipboard.writeText(texto + " " + url).then(function () { avisar("Link copiado."); }, function () { avisar(url); });
      else avisar(url);
    }
    if (!navigator.share) { copiar(); return; }
    gerarImagem().then(function (blob) {
      var arquivo = new File([blob], "meu-mapa-de-ia.png", { type: "image/png" });
      var dados = { text: texto, url: url };
      if (navigator.canShare && navigator.canShare({ files: [arquivo] })) dados.files = [arquivo];
      return navigator.share(dados);
    }).catch(function (err) { if (!err || err.name !== "AbortError") copiar(); });
  }

  // Conta a visita depois de 1,5 s na página (descarta quem abre e fecha na hora).
  setTimeout(function () { marcarVisita("pagina_aberta"); }, 1500);

  /* ---------- link do e-mail: index.html?oferta=1 abre direto o vídeo e a oferta ---------- */
  if ((viaEmail || soVideo) && !qsEmail.get("demo")) {
    estado.r = { areas: [visita.area || "marketing"] };
    estado.lead = { nome: "", whatsapp: "", email: "" };
    estado.mapa = window.Logica.montarMapa(estado.r, "");
    telaResultado();
  }

  /* ---------- modo demonstração: index.html?demo=1 pula direto pro resultado ---------- */
  if (new URLSearchParams(location.search).get("demo")) {
    var q0 = new URLSearchParams(location.search);
    estado.r = { areas: [q0.get("area") || "trafego"], nota_curriculo_mostra: "4", candidaturas: "1a5", nota_ia_pesa: "9", situacao: ["recolocacao"], empresa: "media", cargo: "Analista de mídia", forcas: ["numeros", "vendas"], resultado: "Baixei o custo por lead", gosto: "analisar", ia: q0.get("ia") || "1", tempo: "2a5", pago: "pago" };
    estado.lead = { nome: "Camila", whatsapp: "", email: "" };
    estado.mapa = window.Logica.montarMapa(estado.r, "Camila");
    telaResultado();
  }
})();
