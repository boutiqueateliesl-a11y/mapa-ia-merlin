/* ============================================================
   LÓGICA DO RESULTADO — regras simples, sem IA.
   Entrada: respostas do quiz. Saída: 3 certificados + 3 competências
   (+ uma lista de "mais para a sua área").
   Para mudar o resultado, quase sempre basta editar js/dados.js e
   js/catalogo-competencias.js. Os pesos abaixo são os únicos "botões".
   ============================================================ */
(function () {
  var PESOS = {
    cert: { areaExata: 3, areaExtra: 1, areaTodas: 1, areaGeral: 1.5, areaFora: -3, nivelAcima: -2.5, basicoDemais: -1, longoPraPoucoTempo: -2, muitoLongo: -2, pesaComTempo: 1, peso: 0.5, emissorRepetido: -1.5, outroBasico: -2 },
    comp: { catPrincipal: 8, catOutraArea: 6, catApoio: 3, catBase: 1, gosto: 1.5, forca: 1, nivelAcima: -2, estrelas: 0.5, destaque: 3, lista: -1.5, mesmaCat: -1, mesmoDono: -5 }
  };
  var EXTRAS = 9; // quantos itens aparecem em "Mais para a sua área"

  function achar(lista, id) { return lista.filter(function (x) { return x.id === id; })[0]; }

  /* ---------- certificados ---------- */
  // Pergunta 7 (0 a 3) -> nível do catálogo (0 a 2)
  function nivelDe(ia) { return ia <= 0 ? 0 : ia <= 2 ? 1 : 2; }

  // Áreas marcadas na pergunta 1 (a primeira é a principal). "outro" sozinho cai na área genérica.
  function areasDe(r) {
    var l = (r.areas || []).map(function (id) { return achar(window.AREAS, id); }).filter(Boolean);
    return l.length ? l : [window.AREAS[0]];
  }

  function foraDoMarketing(r) { return !!areasDe(r)[0].nicho; }
  // O certificado combina com a pessoa? (área dela, vale pra todas, ou é de base e ela é de outro nicho)
  function certServe(c, r) {
    return (r.areas || []).some(function (a) { return c.areas.indexOf(a) >= 0; }) || c.areas.indexOf("todas") >= 0 || (!!c.geral && foraDoMarketing(r));
  }
  function pontuarCert(c, r) {
    var p = PESOS.cert, s = 0, ia = Number(r.ia || 0);
    var bate = (r.areas || []).filter(function (a) { return c.areas.indexOf(a) >= 0; }).length;
    if (bate) s += p.areaExata + (bate - 1) * p.areaExtra;
    else if (c.areas.indexOf("todas") >= 0) s += p.areaTodas;
    else if (c.geral && foraDoMarketing(r)) s += p.areaGeral;   // certificado de base, pros nichos fora do marketing
    else s += p.areaFora;
    var falta = c.nivel - nivelDe(ia);
    if (falta > 0) s += p.nivelAcima * falta;
    if (ia >= 2 && c.nivel === 0 && c.peso === 1) s += p.basicoDemais;
    if (r.tempo === "ate2" && c.horas > 10) s += p.longoPraPoucoTempo;
    if (r.tempo !== "5mais" && c.horas > 40) s += p.muitoLongo;
    if (r.tempo === "5mais" && c.peso >= 3) s += p.pesaComTempo;
    s += c.peso * p.peso;
    return s;
  }

  function escolherCertificados(r) {
    var jaTem = [];
    (r.jaTem || []).forEach(function (id) { jaTem = jaTem.concat((window.CERT_JA_TEM || {})[id] || []); });
    var lista = window.CERTIFICADOS.filter(function (c) { return (r.pago === "pago" || !c.pago) && jaTem.indexOf(c.id) < 0; });
    // Fora do marketing, só entram certificados que combinam com o nicho (se sobrarem pelo menos 3).
    if (foraDoMarketing(r)) { var doNicho = lista.filter(function (c) { return certServe(c, r); }); if (doNicho.length >= 3) lista = doNicho; }
    lista = lista.map(function (c) { return { c: c, s: pontuarCert(c, r) }; });
    var escolhidos = [];
    function pegar(filtro) {
      var melhor = null;
      lista.forEach(function (x) {
        if (escolhidos.indexOf(x.c) >= 0 || (filtro && !filtro(x.c))) return;
        var repete = escolhidos.some(function (e) { return e.emissor === x.c.emissor; });
        var s = x.s + (repete ? PESOS.cert.emissorRepetido : 0);
        if (x.c.peso === 1 && escolhidos.some(function (e) { return e.peso === 1; })) s += PESOS.cert.outroBasico;
        if (!melhor || s > melhor.s) melhor = { c: x.c, s: s };
      });
      if (melhor) escolhidos.push(melhor.c);
      return !!melhor;
    }
    pegar(function (c) { return c.horas <= 2; });      // 1º: de IA, dá pra terminar hoje
    pegar(function (c) { return !c.ia && certServe(c, r); });   // 2º: um da profissão (da área dela)
    while (escolhidos.length < 3 && pegar()) { /* 3º: o melhor que sobrar */ }
    // Ordem: o mais rápido primeiro, depois os que pesam mais
    var primeiro = escolhidos.slice().sort(function (a, b) { return a.horas - b.horas; })[0];
    var resto = escolhidos.filter(function (c) { return c !== primeiro; })
      .sort(function (a, b) { return b.peso - a.peso || a.horas - b.horas; });
    return [primeiro].concat(resto).filter(Boolean);
  }

  /* ---------- competências ---------- */
  function pontuarComp(c, r, cats, apoio, cats1) {
    var p = PESOS.comp, cat = window.CATEGORIAS[c.cat] || { gostos: [], forcas: [] }, s = 0;
    if (cats1.indexOf(c.cat) >= 0) s += p.catPrincipal;          // categoria da área principal
    else if (cats.indexOf(c.cat) >= 0) s += p.catOutraArea;      // categoria das outras áreas marcadas
    else if (apoio.indexOf(c.cat) >= 0) s += p.catApoio;
    else if (c.cat === "base") s += p.catBase;
    if (cat.gostos.indexOf(r.gosto) >= 0) s += p.gosto;
    (r.forcas || []).forEach(function (f) { if (cat.forcas.indexOf(f) >= 0) s += p.forca; });
    var falta = c.nivel - nivelDe(Number(r.ia || 0));
    if (falta > 0) s += p.nivelAcima * falta;
    if (c.tipo === "L") s += p.lista;
    if (c.destaque && cats1.indexOf(c.cat) >= 0) s += p.destaque;   // só quando é a área principal da pessoa
    s += Math.log(Math.max(c.estrelas, 10)) / Math.LN10 * p.estrelas;
    return s;
  }

  // Devolve o catálogo inteiro em ordem: os 3 primeiros viram cartas, os seguintes viram "mais para a sua área".
  function ordenarCompetencias(r) {
    var p = PESOS.comp, cats = [], apoio = [];
    areasDe(r).forEach(function (a) { cats = cats.concat(a.cats); apoio = apoio.concat(a.catsApoio); });
    var cats1 = areasDe(r)[0].cats;
    var resto = window.COMPETENCIAS.map(function (c) { return { c: c, s: pontuarComp(c, r, cats, apoio, cats1) }; });
    var ordem = [];
    while (resto.length && ordem.length < 3 + EXTRAS) {
      var melhor = null;
      // As 3 cartas se completam, cada uma de uma categoria diferente:
      // 1ª: da área principal. 2ª: de uma área vizinha (outra área marcada ou de apoio). 3ª: a base de Claude.
      var n = ordem.length, usadas = ordem.slice(0, 3).map(function (e) { return e.cat; });
      var permitidas = n === 0 ? cats1 : n === 1 ? cats.concat(apoio) : n === 2 ? ["base"] : null;
      function serve(c) {
        if (n > 2) return true;
        return permitidas.indexOf(c.cat) >= 0 && usadas.indexOf(c.cat) < 0 && !(n === 2 && c.tipo === "L");
      }
      if (permitidas && !resto.some(function (x) { return serve(x.c); })) permitidas = null;
      resto.forEach(function (x) {
        if (permitidas && !serve(x.c)) return;
        var s = x.s, dono = x.c.id.split("/")[0];
        ordem.forEach(function (e) {
          if (e.cat === x.c.cat) s += p.mesmaCat;
          if (e.id.split("/")[0] === dono) s += p.mesmoDono;
        });
        if (!melhor || s > melhor.s) melhor = { x: x, s: s };
      });
      ordem.push(melhor.x.c);
      resto.splice(resto.indexOf(melhor.x), 1);
    }
    return ordem;
  }

  function estrelas(n) {
    if (n >= 10000) return Math.round(n / 1000) + " mil";
    if (n >= 1000) return (Math.round(n / 100) / 10).toString().replace(".", ",") + " mil";
    return String(n);
  }

  // Como cada tipo aparece na carta, sempre ligado ao Claude.
  var TIPO_CLAUDE = { S: "Skill do Claude", P: "Plugin do Claude", M: "Conector do Claude", F: "Ferramenta pra usar com o Claude", L: "Lista curada de skills", B: "Biblioteca pra usar com o Claude" };
  function verComp(c, r) {
    var cat = window.CATEGORIAS[c.cat] || {};
    return {
      nome: c.nome || c.id, repo: c.repo || c.id, tipo: (cat.rotulo || "") + " · " + (window.TIPOS[c.tipo] || ""), resumo: c.resumo, tipoClaude: TIPO_CLAUDE[c.tipo] || "Pra usar com o Claude",
      estrelas: estrelas(c.estrelas) + " estrelas no GitHub", faz: c.faz || cat.faz || "", link: "https://github.com/" + (c.repo || c.id) + (c.pasta ? "/tree/HEAD/" + c.pasta : "")
    };
  }

  /* ---------- mapa ---------- */
  function montarMapa(r, nome) {
    var area = areasDe(r).filter(function (a) { return a.abertura; })[0] || { abertura: "" };
    var forca = achar(window.FORCAS, (r.forcas || [])[0]) || window.FORCAS[0];
    var resultado = (r.resultado || "").trim().replace(/[.!\s]+$/, "");
    var abertura = area.abertura || (r.areaOutro ? "Você trabalha com " + r.areaOutro.trim().toLowerCase() : "Você conhece o seu trabalho");

    var certs = escolherCertificados(r).map(function (c, i) {
      var porque = i === 1 && resultado
        ? "Você já teve resultado em “" + resultado.charAt(0).toLowerCase() + resultado.slice(1) + "”. " + c.gancho
        : "Sua força é " + forca.nome + ". " + c.gancho;
      return {
        nome: c.nome, emissor: c.emissor, tempo: c.tempo, pago: c.pago, link: c.link,
        selo: i === 0 && c.horas <= 2 ? "Termine hoje" : "", porque: porque, gancho: c.gancho, aprende: c.aprende || ""
      };
    });

    var PAPEIS = ["Pra sua área", "Pra ampliar o que você faz", "A base que sustenta as outras duas"];
    var ordem = ordenarCompetencias(r).map(function (c, i) { var v = verComp(c, r); v.papel = PAPEIS[i] || ""; return v; });

    return {
      titulo: (nome ? nome.trim().split(/\s+/)[0] + ", este" : "Este") + " é o seu Mapa de IA",
      frase: abertura + " e " + forca.bem + ". Com estas 6, você mostra que " + forca.comIA + ".",
      certificados: certs, competencias: ordem.slice(0, 3), mais: ordem.slice(3)
    };
  }

  window.Logica = { montarMapa: montarMapa, escolherCertificados: escolherCertificados, ordenarCompetencias: ordenarCompetencias };
})();
