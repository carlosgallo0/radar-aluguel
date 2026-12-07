// Radar de Aluguel: site estático, sem build. Dados e lista pessoal vêm das funções alugar_* do Supabase, com o código do link.
const SUPABASE = "https://zfjadvhhpaftlgfxwsww.supabase.co";
const CHAVE_PUBLICA = "sb_publishable_d6f3ffz7O6i6GvikYOOUxQ_qws-2MTb"; // pública por definição: as tabelas só abrem pelas funções

const PADRAO = { orcamento: 4500, quartos: 1, vaga: false, mobilia: "tanto", pet: false, tipos: [] };
const TIPOS = [["apartamento", "Apartamento"], ["casa", "Casa"], ["cobertura", "Cobertura"], ["area_privativa", "Área privativa"], ["outro", "Kitnet ou estúdio"]];
const ORCAMENTO_MAX = 15000;
const ACIMA_DO_TIPICO = 0.05; // "boa" aceita até 5% acima dos parecidos
const NOVO_DIAS = 3;
const COR = { achado: "#d9480f", novo: "#1c6dd0", normal: "#0f6b54" };
const NOME_NIVEL = { muito: "Quero muito", pode: "Pode ser", fora: "Fora" };
const STATUS = {
  favorito: "Favoritos", visitar: "Quero visitar", visitado: "Já visitei", descartado: "Descartados",
};
const NOME_FONTE = { quintoandar: "QuintoAndar", netimoveis: "Netimóveis", vivareal: "VivaReal" };
const GARANTIA = {
  sem_fiador: "Sem fiador", fiador: "Fiador", caucao: "Caução", seguro_fianca: "Seguro fiança",
  titulo_capitalizacao: "Título de capitalização", cartao_credito: "Cartão de crédito",
};
const MAX_LUGARES = 5;
const ICONE = {
  estrela: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.7 5.6 6.2.9-4.5 4.3 1.1 6.1-5.5-2.9-5.5 2.9 1.1-6.1L3.100 9.500l6.200-.9z"/></svg>',
  pino: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.100 7-11.500A7 7 0 0 0 5 9.500C5 14.900 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/></svg>',
  fechar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  voltar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  radar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.800-3.800"/></svg>',
  lista: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h10a1 1 0 0 1 1 1v17l-6-4-6 4V4a1 1 0 0 1 1-1z"/></svg>',
  ajustes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>',
  whats: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.300-4.200A8 8 0 1 1 8.300 19z"/></svg>',
};

const e = window.radar = { // window.radar: para inspecionar no console
  codigo: null, nome: "", params: null, marcas: new Map(), dados: null, vistoAnterior: null, gerado: null,
  aba: "radar", filtro: "boas", soNovos: false, ordem: "melhor", selecionados: new Set(), porId: new Map(), editando: false,
  ficha: null, mapa: null, ativo: null, filtrosAbertos: false,
};

// ---------- utilidades ----------
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const brl = (v) => "R$ " + Math.round(v).toLocaleString("pt-BR");
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

function distKm(a, b) {
  const rad = Math.PI / 180;
  const dLat = (a.lat - b.lat) * 111.2;
  const dLon = (a.lon - b.lon) * 111.2 * Math.cos(a.lat * rad);
  return Math.hypot(dLat, dLon);
}

// caminhada: 5 km/h e ruas 30% mais longas que a linha reta
const minutosAPe = (km) => Math.max(1, Math.round((km * 1.3 * 60) / 5));

function diasDesde(data) {
  if (!data) return null;
  return Math.floor((Date.now() - new Date(data + "T12:00:00").getTime()) / 864e5);
}

function dataCurta(data) {
  const [a, m, d] = data.slice(0, 10).split("-");
  return `${d}/${m}${a === String(new Date().getFullYear()) ? "" : "/" + a}`;
}

function avisar(texto, desfazer) {
  const el = document.getElementById("aviso");
  el.innerHTML = `<span>${esc(texto)}</span>${desfazer ? '<button id="desfazer">Desfazer</button>' : ""}`;
  el.classList.add("ativo");
  clearTimeout(avisar.t);
  avisar.t = setTimeout(() => el.classList.remove("ativo"), desfazer ? 5000 : 2600);
  if (desfazer) document.getElementById("desfazer").onclick = () => { el.classList.remove("ativo"); desfazer(); };
}

function ler(chave) {
  try { return JSON.parse(localStorage.getItem(chave)); } catch { return null; }
}

function gravar(chave, valor) {
  try { localStorage.setItem(chave, JSON.stringify(valor)); } catch { /* armazenamento cheio ou bloqueado: segue sem cache */ }
}

// ---------- servidor ----------
async function rpc(fn, args) {
  const r = await fetch(`${SUPABASE}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: CHAVE_PUBLICA, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  if (!r.ok) throw new Error(`${fn}: ${r.status}`);
  return r.json();
}

// marca que não chegou ao servidor fica guardada no aparelho e vai na próxima chance
async function enviarMarca(m) {
  try {
    await rpc("alugar_marcar", {
      p_codigo: e.codigo, p_imovel: m.imovel, p_status: m.status ?? null, p_nota: m.nota ?? null,
      p_visita_em: m.visita_em ?? null, p_copia: m.copia ?? null,
    });
    return true;
  } catch {
    const fila = ler("alugar_fila") ?? [];
    gravar("alugar_fila", [...fila.filter((x) => x.imovel !== m.imovel), m]);
    avisar("Sem conexão: guardei aqui e envio depois.");
    return false;
  }
}

async function esvaziarFila() {
  const fila = ler("alugar_fila") ?? [];
  gravar("alugar_fila", []);
  for (const m of fila) await enviarMarca(m);
}

async function salvarParams() {
  gravar("alugar_params", e.params);
  try {
    await rpc("alugar_salvar_params", { p_codigo: e.codigo, p_params: e.params });
  } catch {
    avisar("Sem conexão: suas escolhas ficam só neste aparelho por enquanto.");
  }
}

// ---------- regras ----------
function ponto() { return e.params.ponto ?? e.dados.ponto; }
function nivelDe(bairro, p = e.params) { return p.niveis?.[bairro] ?? "fora"; }
function minutos(im) { return im.lat == null ? null : minutosAPe(distKm(im, ponto())); }
// outros lugares da pessoa (casa atual, trabalho, escola…): só mostram a distância, a ordem segue o ponto principal
function lugares() { return (e.params.lugares ?? []).filter((l) => l?.lat != null && l?.lon != null); }
function distanciaTexto(im, lugar) {
  const km = distKm(im, lugar);
  const m = minutosAPe(km);
  return m > 45 ? `${km.toFixed(1).replace(".", ",")} km` : `${m} min a pé`;
}
function outrosLugares(im) {
  if (im.lat == null) return "";
  return lugares().map((l) => `${distanciaTexto(im, l)} de ${l.nome}`).join(" · ");
}
function ehNovo(im) {
  const d = diasDesde(im.novo_em);
  if (d === null) return false;
  if (d <= NOVO_DIAS) return true;
  return Boolean(e.vistoAnterior) && im.novo_em >= e.vistoAnterior.slice(0, 10);
}

function cabe(im, p = e.params) {
  if (nivelDe(im.bairro, p) === "fora") return false;
  if (p.tipos?.length && !p.tipos.includes(im.tipo ?? "apartamento")) return false;
  if (im.custo > p.orcamento) return false;
  if ((im.quartos ?? 0) < p.quartos) return false;
  if (p.vaga && !(im.vagas > 0)) return false;
  if (p.mobilia === "sim" && im.mobiliado !== "sim" && im.mobiliado !== "semi") return false;
  if (p.mobilia === "nao" && (im.mobiliado === "sim" || im.mobiliado === "semi")) return false;
  if (p.pet && im.pet === 0) return false; // sem informação continua: o portal costuma não dizer
  return true;
}

function boa(im, p = e.params) {
  if (!cabe(im, p)) return false;
  return !(im.tipico && im.completo && im.custo > im.tipico * (1 + ACIMA_DO_TIPICO));
}

// "Todos" também respeita os filtros: só não descarta quem está acima do preço dos parecidos.
// "Novo" não é uma das categorias (boas, achados, todos): é um recorte por cima de qualquer uma delas.
function passa(im, p = e.params, filtro = e.filtro, soNovos = e.soNovos) {
  if (e.marcas.get(im.id)?.status === "descartado") return false;
  if (soNovos && !ehNovo(im)) return false;
  if (filtro === "boas") return boa(im, p);
  if (filtro === "achados") return Boolean(im.achado) && cabe(im, p);
  return cabe(im, p);
}

function contar(p = e.params, filtro = e.filtro, soNovos = e.soNovos) {
  let n = 0;
  for (const im of e.dados.imoveis) if (passa(im, p, filtro, soNovos)) n++;
  return n;
}

// o que mais destrava imóveis se for afrouxado, do maior ganho para o menor
function sugestoes(filtro = e.filtro) {
  const p = e.params;
  const base = contar(p, filtro);
  const opcoes = [];
  if (p.orcamento < ORCAMENTO_MAX) {
    const valores = [200, 400, 600, 1000, 1500].map((d) => Math.min(ORCAMENTO_MAX, Math.ceil((p.orcamento + d) / 100) * 100));
    const minimo = Math.max(3, Math.ceil(base * 0.2));
    const v = valores.find((x) => contar({ ...p, orcamento: x }, filtro) - base >= minimo) ?? valores.at(-1);
    opcoes.push({ texto: `Até ${brl(v)}`, mudanca: { orcamento: v } });
  }
  if (p.quartos > 1) opcoes.push({ texto: `Aceitar ${plural(p.quartos - 1, "quarto", "quartos")}`, mudanca: { quartos: p.quartos - 1 } });
  if (p.vaga) opcoes.push({ texto: "Sem exigir vaga", mudanca: { vaga: false } });
  if (p.mobilia !== "tanto") opcoes.push({ texto: "Mobília tanto faz", mudanca: { mobilia: "tanto" } });
  if (p.tipos?.length) opcoes.push({ texto: "Qualquer tipo de imóvel", mudanca: { tipos: [] } });
  return opcoes
    .map((o) => ({ ...o, ganho: contar({ ...p, ...o.mudanca }, filtro) - base }))
    .filter((o) => o.ganho > 0)
    .sort((a, b) => b.ganho - a.ganho);
}

// menor = melhor: minutos a pé com bônus para achado, novo e bairro preferido
function pontos(im) {
  return (minutos(im) ?? 45) + (nivelDe(im.bairro) === "pode" ? 6 : 0) - (im.achado ? 8 : 0) - (ehNovo(im) ? 3 : 0)
    + (im.completo ? 0 : 4);
}

function visiveis() {
  const lista = e.dados.imoveis.filter((im) => passa(im));
  const chave = {
    melhor: pontos, perto: (im) => minutos(im) ?? 999, barato: (im) => im.custo,
    novo: (im) => -(new Date(im.novo_em ?? "2000-01-01").getTime()),
  }[e.ordem];
  return lista.sort((a, b) => chave(a) - chave(b));
}

// ---------- bairro pelas coordenadas ----------
// o portal diz um bairro e a coordenada às vezes cai em outro (local aproximado ou nome comercial do bairro)
function dentroDoAnel(x, y, anel) {
  let dentro = false;
  for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
    const [x1, y1] = anel[i];
    const [x2, y2] = anel[j];
    if ((y1 > y) !== (y2 > y) && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) dentro = !dentro;
  }
  return dentro;
}

function bairroNoMapa(im) {
  if (im.lat == null || !e.bairrosGeo) return null;
  e.cacheBairro ??= new Map();
  if (!e.cacheBairro.has(im.id)) {
    const f = e.bairrosGeo.features.find((b) => b.geometry.coordinates.some((pol) => dentroDoAnel(im.lon, im.lat, pol[0])));
    e.cacheBairro.set(im.id, f?.properties.nome ?? null);
  }
  return e.cacheBairro.get(im.id);
}

// só avisa quando o bairro do anúncio tem contorno e o ponto cai em outro bairro conhecido
function bairroDiverge(im) {
  const noMapa = bairroNoMapa(im);
  if (!noMapa || noMapa === im.bairro) return null;
  if (!e.bairrosGeo.features.some((f) => f.properties.nome === im.bairro)) return null;
  return noMapa;
}

function categoria(im) { return im.achado ? "achado" : "normal"; }

function rotuloTipo(im) {
  const t = { casa: "Casa", cobertura: "Cobertura", area_privativa: "Área privativa", outro: "Kitnet ou estúdio" };
  return t[im.tipo] ?? "Apartamento";
}

function endereco(im) {
  const rua = im.rua ? im.rua + (im.numero ? `, ${im.numero}` : "") : "";
  return [rua, im.bairro].filter(Boolean).join(" · ");
}

function resumoFisico(im) {
  const q = im.quartos != null ? plural(im.quartos, "quarto", "quartos") : null;
  const a = im.area ? `${Math.round(im.area)} m²` : null;
  const v = im.vagas != null ? (im.vagas ? plural(im.vagas, "vaga", "vagas") : "sem vaga") : null;
  return [q, a, v].filter(Boolean).join(" · ");
}

function comoChegar(im) {
  const m = minutos(im);
  if (m === null) return im.bairro;
  return `${im.bairro} · ${distanciaTexto(im, ponto())} de ${ponto().nome ?? "seu ponto"}`;
}

function selos(im) {
  const s = [];
  if (im.achado) s.push(`<span class="selo achado">${brl(im.abaixo)} abaixo de parecidos</span>`);
  else if (im.abaixo >= 100) s.push(`<span class="selo bom">${brl(im.abaixo)} abaixo de parecidos</span>`);
  if (ehNovo(im)) s.push('<span class="selo novo">Novo</span>');
  if (im.baixou_de) s.push('<span class="selo bom">Baixou o preço</span>');
  if (im.mobiliado === "sim") s.push('<span class="selo">Mobiliado</span>');
  if (im.pet === 1) s.push('<span class="selo">Aceita pet</span>');
  if (im.garantia?.split(",").includes("sem_fiador")) s.push('<span class="selo">Sem fiador</span>');
  if (!im.completo) s.push('<span class="selo">Faltam custos</span>');
  return s.join("");
}

// ---------- cartões ----------
function foto(im) {
  const url = im.fotos?.[0] ?? im.foto;
  return url ? `<img class="foto" src="${esc(url)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '<div class="foto"></div>';
}

function cartao(im) {
  const m = e.marcas.get(im.id);
  return `<article class="cartao${e.ativo === im.id ? " ativo" : ""}" id="c-${esc(im.id)}" data-imovel="${esc(im.id)}">
    <button data-acao="abrir" data-id="${esc(im.id)}" aria-label="Abrir ${esc(endereco(im))}">${foto(im)}</button>
    <button class="corpo" data-acao="abrir" data-id="${esc(im.id)}" style="text-align:left">
      <span class="preco">${brl(im.custo)}<small> /mês${im.completo ? "" : " ou mais"}</small></span>
      <span class="linha">${esc(resumoFisico(im))}</span>
      <span class="linha">${esc(comoChegar(im))}</span>
      ${outrosLugares(im) ? `<span class="linha suave">${esc(outrosLugares(im))}</span>` : ""}
      <span class="selos">${selos(im)}</span>
    </button>
    <div class="acoes-cartao">
      ${botaoMarca(im.id, "favorito", "Favorito", ICONE.estrela, m)}
      ${botaoMarca(im.id, "visitar", "Visitar", ICONE.pino, m)}
      <button class="icone-botao" data-acao="descartar" data-id="${esc(im.id)}">${ICONE.fechar}Não quero</button>
    </div>
  </article>`;
}

function botaoMarca(id, status, nome, icone, m) {
  return `<button class="icone-botao ${status}" data-acao="marcar" data-status="${status}" data-id="${esc(id)}"
    aria-pressed="${m?.status === status}">${icone}${nome}</button>`;
}

// ---------- marcas ----------
function copiaDe(im) {
  const { id, bairro, tipo, rua, numero, aluguel, condominio, iptu, custo, completo, area, quartos, vagas, links, lat, lon } = im;
  return { id, bairro, tipo, rua, numero, aluguel, condominio, iptu, custo, completo, area, quartos, vagas, links, lat, lon, foto: im.fotos?.[0] };
}

function imovelDe(id) {
  return e.porId.get(id) ?? e.marcas.get(id)?.copia ?? null;
}

async function mudarMarca(id, mudancas) {
  const atual = e.marcas.get(id) ?? { imovel: id };
  const im = imovelDe(id);
  const nova = { ...atual, ...mudancas, copia: im ? copiaDe({ ...atual.copia, ...im }) : atual.copia, atualizado_em: new Date().toISOString() };
  if (nova.status) e.marcas.set(id, nova);
  else if (nova.nota) { nova.status = "favorito"; e.marcas.set(id, nova); } else e.marcas.delete(id);
  gravar("alugar_marcas", [...e.marcas.values()]);
  await enviarMarca(nova.status ? nova : { imovel: id, status: null });
}

function alternar(id, status) {
  const atual = e.marcas.get(id);
  const era = atual ? { ...atual } : null;
  mudarMarca(id, { status: atual?.status === status ? null : status });
  return era;
}

// ---------- telas ----------
function abas() {
  const n = [...e.marcas.values()].filter((m) => m.status !== "descartado").length;
  const item = (aba, nome, icone) => `<button data-acao="aba" data-aba="${aba}" ${e.aba === aba ? 'aria-current="page"' : ""}>${icone}${nome}</button>`;
  return `<nav class="abas" aria-label="Seções">
    ${item("radar", "Radar", ICONE.radar)}
    ${item("lista", `Minha lista${n ? ` (${n})` : ""}`, ICONE.lista)}
    ${item("ajustes", "Preferências", ICONE.ajustes)}
  </nav>`;
}

function cabecalho() {
  return `<header class="cabecalho"><img src="icone.svg" alt="" width="22" height="22"><span>Radar de Aluguel</span></header>`;
}

function desenhar() {
  const app = document.getElementById("app");
  if (e.aba === "radar") {
    const estavaEm = document.querySelector(".lista")?.scrollTop ?? 0;
    if (!document.querySelector(".radar")) {
      if (e.mapa) { e.mapa.remove(); e.mapa = null; e.dica = null; }
      app.innerHTML = `<div class="tela">${abas()}<main class="conteudo">${cabecalho()}<div class="radar">
        <div class="mapa-caixa"><div id="mapa"></div><div class="legenda">
          <span><i style="background:${COR.achado}"></i>Achado</span><span><i style="background:${COR.normal}"></i>Outros</span><span><i class="anel" style="border-color:${COR.novo}"></i>Novo</span><span class="leg-ocupacao" hidden><i class="listras"></i>Ocupação</span>
        </div></div>
        <section class="lista" aria-label="Imóveis"></section></div></main></div>`;
      iniciarMapa();
    }
    document.querySelector(".abas").outerHTML = abas();
    desenharLista();
    document.querySelector(".lista").scrollTop = estavaEm;
    atualizarMapa();
    return;
  }
  if (e.mapa) { e.mapa.remove(); e.mapa = null; e.dica = null; }
  const corpo = e.aba === "lista" ? telaLista() : telaPreferencias();
  app.innerHTML = `<div class="tela">${abas()}<main class="conteudo">${cabecalho()}${corpo}</main></div>`;
  if (e.aba === "ajustes") atualizarResumoVivo();
}

function desenharLista() {
  const lista = visiveis();
  const seg = (f, nome) => `<button data-acao="filtro" data-filtro="${f}" aria-pressed="${e.filtro === f}">${nome} (${contar(e.params, f)})</button>`;
  const quando = new Date(e.dados.gerado_em);
  const hoje = quando.toDateString() === new Date().toDateString();
  const texto = `Custo por mês com condomínio e IPTU · dados de ${hoje ? "hoje" : quando.toLocaleDateString("pt-BR")}`;
  document.querySelector(".lista").innerHTML = `
    <header class="topo">
      <h1>Oi, ${esc(e.nome.split(" ")[0])}</h1><p>${texto}</p>
      <div class="segmento">${seg("boas", "Boas para você")}${seg("achados", "Achados")}${seg("todos", "Todos")}</div>
      <button class="filtros-botao" data-acao="filtros" aria-expanded="${e.filtrosAbertos}" aria-controls="painel-filtros">
        ${ICONE.ajustes}<span class="resumo"><b>Filtros</b> · ${esc(resumoFiltros())}</span><span aria-hidden="true">${e.filtrosAbertos ? "▴" : "▾"}</span></button>
      <div class="ordem"><span>${plural(lista.length, "imóvel", "imóveis")}</span>
        <button class="so-novos" data-acao="so-novos" aria-pressed="${e.soNovos}">Só novos <small>${contar(e.params, e.filtro, true)}</small></button>
        <label>Ordem: <select data-acao="ordem" aria-label="Ordem da lista">
          ${[["melhor", "Melhor para mim"], ["perto", "Mais perto"], ["barato", "Menor custo"], ["novo", "Mais recentes"]]
            .map(([v, t]) => `<option value="${v}" ${e.ordem === v ? "selected" : ""}>${t}</option>`).join("")}
        </select></label></div>
    </header>
    ${e.filtrosAbertos ? painelFiltros() : ""}
    ${lista.length < 40 ? htmlSugestoes(sugestoes(), lista.length) : ""}
    ${lista.length ? lista.slice(0, 120).map(cartao).join("") : `<p class="vazio">Nada por aqui com esses filtros.<br>
      Afrouxe um filtro acima ou inclua mais bairros em <button data-acao="aba" data-aba="ajustes"><u>Preferências</u></button>.</p>`}
    <p class="rodape">Fontes: QuintoAndar e Netimóveis. Fotos e anúncios são dos portais; confira sempre no anúncio.</p>`;
}

function resumoFiltros(p = e.params) {
  const partes = [`até ${brl(p.orcamento)}`, `${p.quartos}+ ${p.quartos === 1 ? "quarto" : "quartos"}`];
  if (p.vaga) partes.push("com vaga");
  if (p.mobilia === "sim") partes.push("mobiliado");
  if (p.mobilia === "nao") partes.push("sem móveis");
  if (p.pet) partes.push("aceita pet");
  if (p.tipos?.length) partes.push(p.tipos.map((t) => TIPOS.find(([v]) => v === t)?.[1].toLowerCase()).join(" ou "));
  return partes.join(" · ");
}

// cada opção mostra quantos imóveis ficariam na aba atual se ela fosse escolhida
function painelFiltros() {
  const p = e.params;
  const n = (mudanca) => contar({ ...p, ...mudanca });
  const op = (campo, valor, nome) => {
    const k = n({ [campo]: valor });
    return `<button data-acao="op" data-campo="${campo}" data-valor="${valor}" aria-pressed="${String(p[campo]) === String(valor)}"
      ${k ? "" : 'class="zero"'}>${nome} <small>${k}</small></button>`;
  };
  const existentes = new Set(e.dados.imoveis.map((im) => im.tipo ?? "apartamento"));
  const tipos = TIPOS.filter(([t]) => existentes.has(t)).map(([t, nome]) => {
    const k = n({ tipos: [t] });
    return `<button data-acao="tipo" data-tipo="${t}" aria-pressed="${p.tipos.includes(t)}" ${k ? "" : 'class="zero"'}>${nome} <small>${k}</small></button>`;
  }).join("");
  return `<section class="painel-filtros" id="painel-filtros" aria-label="Filtros">
    <div class="campo"><label for="orcamento" class="rotulo">Até quanto por mês, tudo somado?</label>
      <div class="orcamento-linha"><span class="valor-medio" id="valor-orcamento">${brl(p.orcamento)}</span>
        <span class="nota-pe" id="conta-orcamento">${plural(contar(), "imóvel", "imóveis")}</span></div>
      <input id="orcamento" type="range" min="1000" max="${ORCAMENTO_MAX}" step="100" value="${p.orcamento}" data-acao="orcamento"></div>
    <div class="campo"><span class="rotulo">Quartos</span><div class="opcoes">${[1, 2, 3, 4].map((q) => op("quartos", q, `${q}+`)).join("")}</div></div>
    <div class="campo"><span class="rotulo">Vaga de garagem</span><div class="opcoes">${op("vaga", false, "Tanto faz")}${op("vaga", true, "Preciso")}</div></div>
    <div class="campo"><span class="rotulo">Mobília</span><div class="opcoes">${op("mobilia", "tanto", "Tanto faz")}${op("mobilia", "sim", "Mobiliado")}${op("mobilia", "nao", "Sem móveis")}</div></div>
    <div class="campo"><span class="rotulo">Pet</span><div class="opcoes">${op("pet", false, "Não tenho")}${op("pet", true, "Tenho pet")}</div></div>
    <div class="campo"><span class="rotulo">Tipo <span class="nota-pe">· nenhum marcado = todos</span></span><div class="opcoes">${tipos}</div></div>
    <div class="barra-acoes"><button class="botao" data-acao="limpar-filtros">Limpar filtros</button>
      <button class="botao primario" data-acao="filtros">Ver ${plural(contar(), "imóvel", "imóveis")}</button></div>
  </section>`;
}

function htmlSugestoes(lista, atual) {
  if (!lista.length) return "";
  return `<div class="sugestoes"><span>${atual ? "Para ver mais:" : "Experimente:"}</span>
    ${lista.slice(0, 3).map((s) => `<button data-acao="relaxar" data-mudanca="${esc(JSON.stringify(s.mudanca))}">${esc(s.texto)} <b>+${s.ganho}</b></button>`).join("")}</div>`;
}

function telaLista() {
  const marcas = [...e.marcas.values()];
  const ativos = marcas.filter((m) => m.status !== "descartado");
  const n = e.selecionados.size;
  const secao = (s) => {
    const ms = marcas.filter((m) => m.status === s);
    if (!ms.length) return "";
    return `<h2>${STATUS[s]} (${ms.length})</h2>${ms.map(cartaoLista).join("")}`;
  };
  return `<section class="minha-lista">
    <div class="barra-lista"><h1>Minha lista</h1>
      <div class="barra-acoes">
        <button class="botao primario" data-acao="mensagem" ${n ? "" : "disabled"}>${ICONE.whats}Mandar${n ? ` (${n})` : ""}</button>
        <button class="botao" data-acao="baixar" ${marcas.length ? "" : "disabled"}>Baixar planilha</button>
      </div>
      ${ativos.length && !n ? '<p class="nota-pe">Marque os imóveis para mandar no WhatsApp.</p>' : ""}
    </div>
    ${marcas.length ? ["visitar", "favorito", "visitado", "descartado"].map(secao).join("")
      : '<p class="vazio">Ainda vazia. No Radar, toque na estrela para guardar um imóvel aqui.</p>'}
  </section>`;
}

function cartaoLista(m) {
  const im = imovelDe(m.imovel);
  if (!im) return "";
  const noAr = e.porId.has(m.imovel);
  const atual = e.porId.get(m.imovel);
  const mudou = atual && m.copia?.custo && atual.custo !== m.copia.custo;
  const detalhe = [
    noAr ? "" : '<span class="saiu">Saiu do ar</span>',
    mudou ? `<span class="${atual.custo < m.copia.custo ? "" : "saiu"}">Era ${brl(m.copia.custo)}</span>` : "",
    m.visita_em ? `Visita: ${esc(new Date(m.visita_em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }))}` : "",
  ].filter(Boolean).join(" · ");
  return `<article class="cartao" data-imovel="${esc(m.imovel)}">
    <label class="marcar"><input type="checkbox" data-acao="selecionar" data-id="${esc(m.imovel)}" ${e.selecionados.has(m.imovel) ? "checked" : ""}>
      Incluir na mensagem</label>
    <button data-acao="abrir" data-id="${esc(m.imovel)}" aria-label="Abrir ${esc(endereco(im))}">${foto(im)}</button>
    <button class="corpo" data-acao="abrir" data-id="${esc(m.imovel)}" style="text-align:left">
      <span class="preco">${brl(im.custo)}<small> /mês</small></span>
      <span class="linha">${esc(resumoFisico(im))}</span>
      <span class="linha">${esc(comoChegar(im))}</span>
      ${detalhe ? `<span class="linha">${detalhe}</span>` : ""}
    </button>
    ${m.nota ? `<p class="anotacao">${esc(m.nota)}</p>` : ""}
  </article>`;
}

// ---------- ficha ----------
function abrirFicha(id) {
  if (!imovelDe(id)) return;
  // trocar de imóvel com a ficha aberta não empilha histórico: um "voltar" sempre fecha a ficha
  if (e.ficha) history.replaceState({ ficha: id }, ""); else history.pushState({ ficha: id }, "");
  e.ficha = id;
  e.ativo = id;
  document.getElementById("sobre").innerHTML = htmlFicha(id);
  document.querySelector(".ficha")?.scrollTo(0, 0);
}

function fecharFicha() {
  e.ficha = null;
  document.getElementById("sobre").innerHTML = "";
  desenhar();
}

// ao sair do Radar a ficha não pode ficar por cima das outras telas
function tirarFicha() {
  if (!e.ficha) return;
  e.ficha = null;
  document.getElementById("sobre").innerHTML = "";
  if (history.state?.ficha) history.back(); // o popstate encontra e.ficha vazio e não faz nada
}

function irPara(aba) {
  tirarFicha();
  e.aba = aba;
  desenhar();
  document.querySelector(".formulario,.minha-lista")?.scrollTo(0, 0);
}

let salvarTimer;
function salvarDepois() {
  clearTimeout(salvarTimer);
  salvarTimer = setTimeout(salvarParams, 800);
}

function aplicarFiltros() {
  if (e.aba === "radar") desenhar(); else manterRolagem();
  if (e.params.pronto) salvarDepois();
}

function htmlFicha(id) {
  const im = imovelDe(id);
  const m = e.marcas.get(id);
  const noAr = e.porId.has(id);
  const fotos = (im.fotos ?? (im.foto ? [im.foto] : []));
  // custo completo = o portal deu o total: o que falta na soma é condomínio ou IPTU que o imóvel não tem
  const custos = [["Aluguel", im.aluguel], ["Condomínio", im.condominio], ["IPTU", im.iptu]];
  const linhasCusto = custos.map(([n, v]) => `<span>${n}</span><span class="v">${v ? brl(v) + (n === "Condomínio" && im.cond_estimado ? " (estimado)" : "") : im.completo ? "não tem" : "não informado"}</span>`).join("");
  const andar = im.andar_min == null ? null
    : (im.andar_min === im.andar_max ? `${im.andar_min}º` : `${im.andar_min}º a ${im.andar_max}º`) + (im.andar_estimado ? " (pelo prédio)" : "");
  const elevador = im.elevador === 1 ? (im.elevador_estimado ? "Sim (pelo prédio)" : "Sim") : im.elevador === 0 ? "Não" : null;
  const lances = im.tipo === "casa" || im.lances_max == null ? null : im.lances_max === 0 ? "Nenhum"
    : im.lances_min === im.lances_max ? plural(im.lances_max, "lance", "lances") : `Até ${plural(im.lances_max, "lance", "lances")}`;
  const garantia = im.garantia?.split(",").map((g) => GARANTIA[g]).filter(Boolean).join(", ");
  const fatos = [
    ["Quartos", im.quartos], ["Suítes", im.suites || null], ["Banheiros", im.banheiros], ["Vagas", im.vagas],
    ["Área", im.area ? `${Math.round(im.area)} m²` : null], ["Andar", andar],
    ["Andares no prédio", im.andares ?? null], ["Elevador", elevador], ["Escada até a porta", lances],
    ["Mobília", { sim: "Mobiliado", semi: "Semi", nao: "Sem móveis" }[im.mobiliado]],
    ["Pet", im.pet === 1 ? "Aceita" : im.pet === 0 ? "Não aceita" : null], ["Garantia", garantia || null],
  ].filter(([, v]) => v != null && v !== "");
  const perto = im.perto ?? {};
  const nomes = [["mercado", "mercado ou padaria", "mercados ou padarias"], ["farmacia", "farmácia ou saúde", "farmácias e saúde"],
    ["onibus", "ponto de ônibus ou metrô", "pontos de ônibus ou metrô"], ["praca", "praça ou parque", "praças ou parques"],
    ["comer", "lugar para comer", "lugares para comer"], ["academia", "academia", "academias"]];
  const aPe = nomes.filter(([k]) => perto[k]).map(([k, um, varios]) => plural(perto[k], um, varios));
  const rua = [];
  if (im.ladeira != null) rua.push(im.ladeira >= 15 ? `Rua bem inclinada (${String(im.ladeira).replace(".", ",")}%)` : im.ladeira >= 8 ? "Rua com alguma subida" : "Rua plana ou quase plana");
  if (im.ruido != null) rua.push(`Barulho estimado: ${esc(im.ruido_faixa)}`);
  if (im.favela_m != null) rua.push(`Vila ou favela a cerca de ${im.favela_m} m`);
  const mapsUrl = im.lat != null ? `https://www.google.com/maps/search/?api=1&query=${im.lat},${im.lon}` : null;
  const statusBotoes = [["favorito", "Favorito"], ["visitar", "Visitar"], ["visitado", "Visitei"], ["descartado", "Não quero"]]
    .map(([s, t]) => `<button class="icone-botao" data-acao="marcar-ficha" data-status="${s}" data-id="${esc(id)}" aria-pressed="${m?.status === s}">${t}</button>`).join("");
  return `<aside class="ficha" aria-label="Detalhes do imóvel">
    <div class="ficha-topo"><button data-acao="fechar-ficha" aria-label="Voltar">${ICONE.voltar}</button></div>
    ${fotos.length ? `<div class="galeria">${fotos.map((u) => `<img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer">`).join("")}</div>` : '<div class="sem-foto"></div>'}
    <div class="ficha-corpo">
      <h2>${esc(rotuloTipo(im))}${im.rua ? ` na ${esc(im.rua)}` : ""}</h2>
      <p class="nota-pe">${esc(comoChegar(im))}</p>
      ${outrosLugares(im) ? `<p class="nota-pe">${esc(outrosLugares(im))}</p>` : ""}
      ${bairroDiverge(im) ? `<p class="nota-pe aviso-bairro">O anúncio diz ${esc(im.bairro)}, mas a localização informada cai no ${esc(bairroDiverge(im))}. ${im.rua ? "Confira o endereço" : "O endereço exato não foi informado"}.</p>` : ""}
      ${noAr ? "" : '<p class="saiu">Este anúncio saiu do ar. Os valores são os da última vez que ele apareceu.</p>'}
      <div class="selos">${noAr ? selos(im) : ""}</div>
      <section class="bloco"><h3>Quanto sai por mês</h3>
        <p class="total">${brl(im.custo)}${im.completo ? "" : " ou mais"}</p>
        <div class="linhas">${linhasCusto}</div>
        ${im.cond_estimado ? `<p class="nota-pe">O anúncio diz condomínio de ${brl(im.cond_anunciado)}, o que parece erro de digitação. Usamos o típico do bairro para esse tamanho: confirme com o anunciante.</p>` : ""}
        ${im.seguro || im.taxa ? `<p class="nota-pe">No QuintoAndar entram ainda ${[im.seguro && `seguro incêndio de ${brl(im.seguro)}`, im.taxa && `taxa de ${brl(im.taxa)}`].filter(Boolean).join(" e ")} por mês.</p>` : ""}
        ${im.tipico ? `<p class="nota-pe">Parecidos ${im.nivel_comp === "bairro" ? "neste bairro" : "na região"} saem por cerca de ${brl(im.tipico)} (${plural(im.n_parecidos, "imóvel comparado", "imóveis comparados")}).</p>` : ""}
        ${im.baixou_de ? `<p class="nota-pe">O aluguel baixou de ${brl(im.baixou_de)} em ${dataCurta(im.baixou_em)}.</p>` : ""}
        ${im.novo_em ? `<p class="nota-pe">Anunciado em ${dataCurta(im.novo_em)}.${diasDesde(im.novo_em) > 45 ? " Está no ar há um tempo: vale tentar negociar." : ""}${im.proposta ? " Aceita proposta pelo portal." : ""}</p>` : ""}
      </section>
      <section class="bloco"><h3>O imóvel</h3><div class="fatos">${fatos.map(([k, v]) => `<div><b>${esc(v)}</b>${k}</div>`).join("")}</div>
        ${im.comodidades?.length ? `<div class="selos">${im.comodidades.map((c) => `<span class="selo">${esc(c)}</span>`).join("")}</div>` : ""}
      </section>
      ${aPe.length || rua.length ? `<section class="bloco"><h3>Em volta</h3>
        ${aPe.length ? `<p>Até 500 m: ${esc(aPe.join(", "))}.</p>` : ""}
        ${rua.map((t) => `<p class="nota-pe">${esc(t)}</p>`).join("")}</section>` : ""}
      <section class="bloco"><h3>Minha lista</h3>
        <div class="status-botoes">${statusBotoes}</div>
        <label class="nota-pe" for="nota">Minhas notas</label>
        <textarea id="nota" data-acao="nota" data-id="${esc(id)}" placeholder="O que achou, o que perguntar…">${esc(m?.nota ?? "")}</textarea>
        <label class="nota-pe" for="visita">Visita marcada</label>
        <input id="visita" class="campo-texto" type="datetime-local" data-acao="visita" data-id="${esc(id)}" value="${esc(m?.visita_em ?? "")}">
      </section>
      <div class="links">
        ${(im.links ?? []).map(([f, u]) => `<a class="botao primario" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${NOME_FONTE[f] ? `Ver no ${esc(NOME_FONTE[f])}` : "Ver no site da imobiliária"}</a>`).join("")}
        ${mapsUrl ? `<a class="botao" href="${mapsUrl}" target="_blank" rel="noopener noreferrer">Ver no mapa</a>` : ""}
        <button class="botao" data-acao="mensagem-um" data-id="${esc(id)}">${ICONE.whats}Mandar</button>
      </div>
    </div>
  </aside>`;
}

// ---------- mensagens ----------
function custosTexto(im) {
  const partes = [`aluguel ${brl(im.aluguel)}`];
  if (im.condominio) partes.push(`cond. ${brl(im.condominio)}`);
  if (im.iptu) partes.push(`IPTU ${brl(im.iptu)}`);
  return partes.join(" + ");
}

function linkPrincipal(im) { return im.links?.[0]?.[1] ?? ""; }

function abrirAnuncio(id) {
  const url = linkPrincipal(imovelDe(id) ?? {});
  if (url) window.open(url, "_blank", "noopener,noreferrer");
  else avisar("Este imóvel não tem link do anúncio.");
}

// botão direito num imóvel (cartão ou bolinha): guardar na lista sem abrir a ficha
function abrirMenu(id, x, y) {
  fecharMenu();
  const m = e.marcas.get(id);
  const item = (acao, texto, status) => `<button role="menuitem" data-menu="${acao}" ${status ? `data-status="${status}" aria-checked="${m?.status === status}"` : ""}>${texto}</button>`;
  const menu = document.createElement("div");
  menu.className = "menu-contexto";
  menu.setAttribute("role", "menu");
  menu.innerHTML = `${item("marcar", `${ICONE.estrela}${m?.status === "favorito" ? "Tirar dos favoritos" : "Salvar nos favoritos"}`, "favorito")}
    ${item("marcar", `${ICONE.pino}${m?.status === "visitar" ? "Tirar de Quero visitar" : "Quero visitar"}`, "visitar")}
    ${item("marcar", `${ICONE.fechar}${m?.status === "descartado" ? "Voltar para o radar" : "Não quero"}`, "descartado")}
    <hr>${item("anuncio", "Abrir o anúncio")}${item("ficha", "Ver detalhes")}`;
  document.body.append(menu);
  const r = menu.getBoundingClientRect();
  menu.style.left = Math.min(x, innerWidth - r.width - 8) + "px";
  menu.style.top = Math.min(y, innerHeight - r.height - 8) + "px";
  menu.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-menu]");
    if (!b) return;
    fecharMenu();
    if (b.dataset.menu === "anuncio") abrirAnuncio(id);
    if (b.dataset.menu === "ficha") abrirFicha(id);
    if (b.dataset.menu === "marcar") {
      const status = b.dataset.status;
      const era = alternar(id, status);
      if (e.ficha === id) document.getElementById("sobre").innerHTML = htmlFicha(id);
      desenhar();
      const agora = e.marcas.get(id)?.status;
      avisar(agora ? `Guardei em ${STATUS[agora]}.` : "Tirei da lista.", () => { mudarMarca(id, { status: era?.status ?? null }); desenhar(); });
    }
  });
  e.menu = menu;
  menu.querySelector("button")?.focus();
}

function fecharMenu() { e.menu?.remove(); e.menu = null; }
addEventListener("pointerdown", (ev) => { if (e.menu && !e.menu.contains(ev.target)) fecharMenu(); }, true);
addEventListener("keydown", (ev) => { if (ev.key === "Escape") fecharMenu(); });
addEventListener("blur", fecharMenu);

function mensagemCorretor(lista) {
  const blocos = lista.map((im, i) => [`${i + 1}. ${endereco(im)}`, `   ${custosTexto(im)}`, `   ${resumoFisico(im)}`, `   ${linkPrincipal(im)}`].filter((l) => l.trim()).join("\n"));
  return ["Olá! Tenho interesse nestes imóveis para alugar e gostaria de mais informações (e, se possível, agendar uma visita):", "", blocos.join("\n\n"), "", "Agradeço desde já!"].join("\n");
}

function mensagemPessoal(lista) {
  const blocos = lista.map((im, i) => {
    const m = e.marcas.get(im.id);
    return [`${i + 1}. ${endereco(im)}`, `   ${brl(im.custo)} por mês no total (${custosTexto(im)})`, `   ${resumoFisico(im)}`,
      m?.nota ? `   Minha nota: ${m.nota}` : "", `   ${linkPrincipal(im)}`].filter((l) => l.trim()).join("\n");
  });
  return ["Olha os imóveis que separei:", "", blocos.join("\n\n")].join("\n");
}

function abrirMensagem(ids) {
  const lista = ids.map(imovelDe).filter(Boolean);
  const janela = document.createElement("div");
  janela.className = "janela-fundo";
  janela.innerHTML = `<div class="janela" role="dialog" aria-label="Mandar imóveis"><h2>Mandar ${plural(lista.length, "imóvel", "imóveis")}</h2>
    <div class="opcoes"><button data-t="pessoal" aria-pressed="true">Para alguém de confiança</button><button data-t="corretor" aria-pressed="false">Para o corretor</button></div>
    <textarea aria-label="Texto da mensagem"></textarea>
    <div class="barra-acoes"><a class="botao primario" target="_blank" rel="noopener noreferrer">${ICONE.whats}Abrir WhatsApp</a>
      <button class="botao" data-copiar>Copiar</button><button class="botao" data-fechar>Fechar</button></div></div>`;
  const texto = janela.querySelector("textarea");
  const whats = janela.querySelector("a");
  const atualizar = () => { whats.href = `https://wa.me/?text=${encodeURIComponent(texto.value)}`; };
  const preencher = (t) => { texto.value = t === "corretor" ? mensagemCorretor(lista) : mensagemPessoal(lista); atualizar(); };
  preencher("pessoal");
  texto.addEventListener("input", atualizar);
  janela.addEventListener("click", async (ev) => {
    const b = ev.target.closest("button");
    if (ev.target === janela || b?.hasAttribute("data-fechar")) janela.remove();
    if (b?.dataset.t) {
      janela.querySelectorAll("[data-t]").forEach((x) => x.setAttribute("aria-pressed", x === b));
      preencher(b.dataset.t);
    }
    if (b?.hasAttribute("data-copiar")) {
      try { await navigator.clipboard.writeText(texto.value); avisar("Texto copiado."); } catch { texto.select(); avisar("Selecionei o texto: copie com o menu do aparelho."); }
    }
  });
  document.body.append(janela);
}

function baixarPlanilha() {
  const cols = ["Situação", "Bairro", "Endereço", "Total por mês", "Aluguel", "Condomínio", "IPTU", "Quartos", "Área", "Vagas", "Visita", "Notas", "Link", "No ar"];
  const linhas = [...e.marcas.values()].map((m) => {
    const im = imovelDe(m.imovel) ?? {};
    return [STATUS[m.status], im.bairro, im.rua, im.custo, im.aluguel, im.condominio, im.iptu, im.quartos, im.area, im.vagas, m.visita_em, m.nota, linkPrincipal(im), e.porId.has(m.imovel) ? "sim" : "não"];
  });
  const csv = [cols, ...linhas].map((l) => l.map((v) => `"${String(v ?? "").replaceAll('"', '""')}"`).join(";")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  a.download = `minha-lista-aluguel-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

// ---------- preferências ----------
function niveisPadrao() {
  const n = {};
  for (const b of e.dados.niveis.quero_muito) n[b] = "muito";
  for (const b of e.dados.niveis.pode_ser) n[b] = "pode";
  return n;
}

function telaPreferencias() {
  const p = e.params;
  const primeira = !p.pronto;
  const op = (campo, valor, nome) => `<button data-acao="op" data-campo="${campo}" data-valor="${valor}" aria-pressed="${String(p[campo]) === String(valor)}">${nome}</button>`;
  const grupos = ["muito", "pode", "fora"].map((nivel) => {
    const bairros = Object.keys(e.dados.bairros).filter((b) => nivelDe(b) === nivel).sort((a, b) => a.localeCompare(b, "pt-BR"));
    const ajuda = { muito: "Sobem na ordem", pode: "Aparecem, um pouco abaixo", fora: "Não aparecem" }[nivel];
    return `<div class="bairro-grupo ${nivel}" data-nivel="${nivel}"><h3>${NOME_NIVEL[nivel]} <span class="nota-pe">· ${ajuda} · ${bairros.length}</span></h3><div class="bairro-lista">
      ${bairros.map((b) => `<button class="bairro ${nivel}" data-acao="bairro" data-bairro="${esc(b)}"><span class="pegador" aria-hidden="true"></span>${esc(b)} <small>${e.dados.bairros[b]}</small></button>`).join("")
        || '<p class="caixa-vazia">Arraste bairros para cá</p>'}</div></div>`;
  }).join("");
  return `<div class="preferencias"><section class="formulario"><div>
    <header><h1>${primeira ? `Oi, ${esc(e.nome.split(" ")[0])}! Vamos achar seu lugar` : "Preferências"}</h1>
      ${primeira ? '<p class="nota-pe">Leva um minuto, e você pode mudar tudo depois.</p>' : ""}</header>
    <div class="campo"><label for="orcamento">Quanto você topa pagar por mês, tudo somado?</label>
      <span class="ajuda">Aluguel, condomínio e IPTU juntos.</span>
      <span class="valor-grande" id="valor-orcamento">${brl(p.orcamento)}</span>
      <input id="orcamento" type="range" min="1000" max="15000" step="100" value="${p.orcamento}" data-acao="orcamento"></div>
    <div class="campo"><span class="rotulo">Quantos quartos, no mínimo?</span><div class="opcoes">${[1, 2, 3, 4].map((q) => op("quartos", q, q === 4 ? "4 ou mais" : q)).join("")}</div></div>
    <div class="campo"><span class="rotulo">Precisa de vaga de garagem?</span><div class="opcoes">${op("vaga", false, "Tanto faz")}${op("vaga", true, "Preciso")}</div></div>
    <div class="campo"><span class="rotulo">Com móveis?</span><div class="opcoes">${op("mobilia", "tanto", "Tanto faz")}${op("mobilia", "sim", "Quero mobiliado")}${op("mobilia", "nao", "Sem móveis")}</div></div>
    <div class="campo"><span class="rotulo">Tem pet?</span><div class="opcoes">${op("pet", false, "Não")}${op("pet", true, "Tenho")}</div></div>
    <div class="campo"><span class="rotulo">Que tipo de imóvel?</span><span class="ajuda">Nenhum marcado: aparecem todos.</span>
      <div class="opcoes">${TIPOS.map(([t, nome]) => `<button data-acao="tipo" data-tipo="${t}" aria-pressed="${p.tipos.includes(t)}">${nome}</button>`).join("")}</div></div>
    <div class="campo"><span class="rotulo">Quer morar perto de onde?</span>
      <span class="ajuda">Quanto mais perto daqui, mais alto o imóvel aparece.</span>
      <div class="opcoes"><button data-acao="ponto" aria-pressed="true">${esc(ponto().nome ?? "Meu ponto")}</button><button data-acao="ponto">Mudar no mapa</button></div></div>
    <div class="campo"><span class="rotulo">Outros lugares importantes</span>
      <span class="ajuda">Casa atual, trabalho, escola… Cada imóvel mostra a distância até eles.</span>
      <div class="opcoes">${lugares().map((l, i) => `<button data-acao="tirar-lugar" data-i="${i}" aria-label="Tirar ${esc(l.nome)}">${esc(l.nome)} ${ICONE.fechar}</button>`).join("")}
        ${lugares().length < MAX_LUGARES ? '<button data-acao="novo-lugar">Adicionar lugar</button>' : ""}</div></div>
    <div class="campo"><span class="rotulo">Quais bairros?</span>
      <span class="ajuda">Arraste cada bairro para a caixa certa (no celular, segure um instante e arraste). Um toque também muda de caixa. O número mostra quantos imóveis ele tem hoje.</span>
      <span class="ajuda">"Quero muito" e "Pode ser" aparecem no radar. Na ordem "Melhor para mim", um imóvel de "Pode ser" conta como se estivesse 6 minutos mais longe a pé; no mapa, os bairros de "Quero muito" ficam destacados.</span>
      <div class="bairros">${grupos}</div></div>
  </div></section>
  <div class="resumo-vivo" id="resumo-vivo"></div></div>`;
}

function atualizarResumoVivo() {
  const el = document.getElementById("resumo-vivo");
  if (!el) return;
  const p = e.params;
  const lista = e.dados.imoveis.filter((im) => cabe(im));
  const achados = lista.filter((im) => im.achado).length;
  const iguais = e.dados.imoveis.filter((im) => nivelDe(im.bairro) === "muito" && im.quartos === p.quartos && im.completo).map((im) => im.custo).sort((a, b) => a - b);
  const mediana = iguais.length >= 5 ? iguais[Math.floor(iguais.length / 2)] : null;
  const dica = sugestoes("todos")[0];
  el.innerHTML = `<div class="dentro"><div class="texto">
      <p><b>${plural(lista.length, "imóvel", "imóveis")} para você hoje</b>${achados ? `, ${plural(achados, "achado", "achados")}` : ""}</p>
      ${dica ? `<p class="suave">${esc(dica.texto)}: <button class="link" data-acao="relaxar" data-mudanca="${esc(JSON.stringify(dica.mudanca))}">+${dica.ganho} imóveis</button></p>` : ""}
      ${mediana ? `<p class="suave">${plural(p.quartos, "quarto", "quartos")} nos bairros de "Quero muito" costuma sair por ${brl(mediana)}.</p>` : ""}
    </div>
    <button class="botao primario" data-acao="concluir">${p.pronto ? "Salvar e ver o radar" : "Ver meu radar"}</button></div>`;
}

// alvo: "principal" (o ponto que ordena o radar) ou "novo" (mais um lugar só para ver a distância)
function abrirPonto(alvo = "principal") {
  const janela = document.createElement("div");
  janela.className = "janela-fundo";
  janela.innerHTML = `<div class="janela" role="dialog" aria-label="Escolher ponto"><h2>Toque no mapa para escolher</h2>
    <div class="mapa-ponto" id="mapa-ponto"></div>
    <label class="nota-pe" for="nome-ponto">Nome deste lugar</label>
    <input id="nome-ponto" class="campo-texto" value="${alvo === "novo" ? "" : esc(ponto().nome ?? "")}" maxlength="30" placeholder="${alvo === "novo" ? "Ex.: Casa atual, Trabalho" : ""}">
    <div class="barra-acoes"><button class="botao primario" data-ok>Usar este ponto</button><button class="botao" data-fechar>Cancelar</button></div></div>`;
  document.body.append(janela);
  let escolhido = { ...ponto() };
  if (window.maplibregl) {
    const m = new maplibregl.Map({ container: "mapa-ponto", style: estiloMapa(), center: [escolhido.lon, escolhido.lat], zoom: 13 });
    const el = document.createElement("div");
    el.className = "ponto-casa";
    const marcador = new maplibregl.Marker({ element: el, draggable: true }).setLngLat([escolhido.lon, escolhido.lat]).addTo(m);
    const mudar = ({ lng, lat }) => { escolhido = { ...escolhido, lat, lon: lng }; marcador.setLngLat([lng, lat]); };
    m.on("click", (ev) => mudar(ev.lngLat));
    marcador.on("dragend", () => mudar(marcador.getLngLat()));
  }
  janela.addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (b?.hasAttribute("data-fechar")) janela.remove();
    if (b?.hasAttribute("data-ok")) {
      const nome = janela.querySelector("#nome-ponto").value.trim();
      const lugar = { lat: escolhido.lat, lon: escolhido.lon, nome: nome || (alvo === "novo" ? "Outro lugar" : "Meu ponto") };
      if (alvo === "novo") e.params.lugares = [...lugares(), lugar];
      else e.params.ponto = lugar;
      janela.remove();
      desenhar();
    }
  });
}

// ---------- mapa ----------
function estiloMapa() {
  const escuro = matchMedia("(prefers-color-scheme: dark)").matches;
  return `https://tiles.openfreemap.org/styles/${escuro ? "dark" : "positron"}`;
}

function iniciarMapa() {
  if (!window.maplibregl) { document.querySelector(".mapa-caixa").style.display = "none"; return; }
  const p = ponto();
  const m = new maplibregl.Map({ container: "mapa", style: estiloMapa(), center: [p.lon, p.lat], zoom: 13.2, attributionControl: { compact: true } });
  e.mapa = m;
  m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
  m.on("load", async () => {
    let bairros = { type: "FeatureCollection", features: [] };
    try { bairros = await (await fetch("bairros.geojson")).json(); } catch { /* sem contornos o mapa segue funcionando */ }
    e.bairrosGeo = bairros;
    m.addSource("bairros", { type: "geojson", data: bairros });
    m.addLayer({ id: "bairros-fundo", type: "fill", source: "bairros", paint: { "fill-color": "#0f6b54", "fill-opacity": 0.07 }, filter: ["in", ["get", "nome"], ["literal", []]] });
    m.addLayer({ id: "bairros-linha", type: "line", source: "bairros", paint: { "line-color": "#0f6b54", "line-width": 1, "line-opacity": 0.45 }, filter: ["in", ["get", "nome"], ["literal", []]] });
    // ocupações (contornos da PBH): cinza alaranjado com listras, só se o arquivo existir no repositório
    try {
      const r = await fetch("ocupacoes.geojson");
      if (r.ok) {
        const ocupacoes = await r.json();
        m.addImage("listras", listras());
        m.addSource("ocupacoes", { type: "geojson", data: ocupacoes });
        m.addLayer({ id: "ocupacoes-fundo", type: "fill", source: "ocupacoes", paint: { "fill-pattern": "listras", "fill-opacity": 0.75 } });
        m.addLayer({ id: "ocupacoes-linha", type: "line", source: "ocupacoes", paint: { "line-color": "#9a8a7a", "line-width": 0.8, "line-opacity": 0.8 } });
        document.querySelector(".leg-ocupacao")?.removeAttribute("hidden");
      }
    } catch { /* sem o arquivo, o mapa segue sem as ocupações */ }
    m.addSource("pontos", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    m.addLayer({
      id: "pontos", type: "circle", source: "pontos",
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 4, 15, 8],
        "circle-color": ["match", ["get", "cat"], "achado", COR.achado, "novo", COR.novo, COR.normal],
        // novo é um anel azul em volta, à parte da cor: um achado pode ser novo também
        "circle-stroke-color": ["case", ["get", "marcado"], "#e0a800", ["get", "novo"], COR.novo, "#ffffff"],
        "circle-stroke-width": ["case", ["get", "marcado"], 2.5, ["get", "novo"], 2.5, 1.2],
      },
    });
    const el = document.createElement("div");
    el.className = "ponto-casa";
    el.title = p.nome ?? "";
    e.marcadorPonto = new maplibregl.Marker({ element: el }).setLngLat([p.lon, p.lat]).addTo(m);
    e.pilulas = bairros.features.map((f) => {
      const d = document.createElement("div");
      d.className = "pilula";
      d.textContent = f.properties.nome;
      return { nome: f.properties.nome, d, marcador: new maplibregl.Marker({ element: d }).setLngLat([f.properties.lon, f.properties.lat]) };
    });
    m.on("mouseenter", "pontos", () => { m.getCanvas().style.cursor = "pointer"; });
    m.on("mouseleave", "pontos", () => { m.getCanvas().style.cursor = ""; e.dica?.remove(); e.dicaId = null; });
    // a dica só existe com mouse: no toque, o clique já abre a ficha
    if (matchMedia("(hover: hover)").matches) m.on("mousemove", "pontos", (ev) => mostrarDica(ev));
    m.on("click", "pontos", (ev) => clicarPontos(ev));
    m.on("dblclick", "pontos", (ev) => { ev.preventDefault(); abrirAnuncio(ev.features[0].properties.id); });
    m.on("contextmenu", "pontos", (ev) => {
      ev.preventDefault();
      e.dica?.remove(); e.dicaId = null;
      const r = m.getContainer().getBoundingClientRect();
      abrirMenu(ev.features[0].properties.id, r.left + ev.point.x, r.top + ev.point.y);
    });
    atualizarMapa();
  });
}

// "aluguel 5.600 + cond. 770 + IPTU 733": sem R$ para caber na linha
function somaCurta(im) {
  const n = (v) => Math.round(v).toLocaleString("pt-BR");
  const partes = [`aluguel ${n(im.aluguel)}`];
  if (im.condominio) partes.push(`cond. ${n(im.condominio)}${im.cond_estimado ? " (estimado)" : ""}`);
  if (im.iptu) partes.push(`IPTU ${n(im.iptu)}`);
  if (im.seguro) partes.push(`seguro ${n(im.seguro)}`);
  if (im.taxa) partes.push(`taxa ${n(im.taxa)}`);
  return partes.join(" + ");
}

function comparacao(im) {
  if (!im.tipico || im.abaixo == null) return "";
  if (Math.abs(im.abaixo) < 50) return '<span class="dica-comp">No preço de parecidos</span>';
  return im.abaixo > 0 ? `<span class="dica-comp bom">${brl(im.abaixo)} abaixo de parecidos</span>`
    : `<span class="dica-comp caro">${brl(-im.abaixo)} acima de parecidos</span>`;
}

function mostrarDica(ev) {
  const ids = [...new Set(ev.features.map((f) => f.properties.id))];
  const im = imovelDe(ids[0]);
  if (!im) return;
  if (e.dicaId !== ids[0]) {
    e.dicaId = ids[0];
    const url = im.fotos?.[0] ?? im.foto;
    const html = `<div class="dica">
      ${url ? `<img src="${esc(url)}" alt="" referrerpolicy="no-referrer">` : ""}
      <div class="dica-texto"><b>${brl(im.custo)}<small> /mês${im.completo ? "" : " ou mais"}</small></b>
        <span class="dica-soma">(${esc(somaCurta(im))})</span>
        ${comparacao(im)}
        <span>${esc(resumoFisico(im))}</span>
        <span class="dica-end">${ICONE.pino}${esc(im.rua ? endereco(im) : im.bairro ?? "")}</span>
        ${bairroDiverge(im) ? `<span class="dica-alerta">No mapa cai no ${esc(bairroDiverge(im))}: local aproximado</span>` : ""}
        ${ids.length > 1 ? `<span class="dica-mais">+${plural(ids.length - 1, "outro", "outros")} no mesmo lugar</span>` : ""}</div></div>`;
    e.dica ??= new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 12, maxWidth: "240px", className: "popup-dica" });
    e.dica.setHTML(html);
  }
  const [lon, lat] = ev.features[0].geometry.coordinates;
  e.dica.setLngLat([lon, lat]).addTo(e.mapa);
}

// ladrilho de 8x8 com uma listra diagonal: repetido, vira o hachurado das ocupações
function listras() {
  const t = 8;
  const c = document.createElement("canvas");
  c.width = c.height = t;
  const g = c.getContext("2d");
  g.fillStyle = "rgba(160, 150, 140, 0.25)";
  g.fillRect(0, 0, t, t);
  g.strokeStyle = "rgba(150, 125, 100, 0.85)";
  g.lineWidth = 1.5;
  g.beginPath();
  for (const d of [-t, 0, t]) { g.moveTo(d, t); g.lineTo(d + t, 0); }
  g.stroke();
  return g.getImageData(0, 0, t, t);
}

function clicarPontos(ev) {
  e.dica?.remove(); e.dicaId = null;
  const fs = ev.features;
  const ids = [...new Set(fs.map((f) => f.properties.id))];
  if (ids.length === 1) { abrirFicha(ids[0]); return; }
  const d = document.createElement("div"); // mesmo prédio: vários imóveis no mesmo lugar
  d.innerHTML = ids.slice(0, 8).map((id) => {
    const im = imovelDe(id);
    return `<button data-id="${esc(id)}">${brl(im.custo)} · ${esc(resumoFisico(im))}</button>`;
  }).join("");
  const pop = new maplibregl.Popup({ closeButton: true }).setLngLat(ev.lngLat).setDOMContent(d).addTo(e.mapa);
  d.addEventListener("click", (c) => {
    const id = c.target.closest("button")?.dataset.id;
    if (id) { pop.remove(); abrirFicha(id); }
  });
}

function atualizarMapa() {
  const m = e.mapa;
  if (!m?.getSource?.("pontos")) return;
  const features = visiveis().filter((im) => im.lat != null).map((im) => ({
    type: "Feature",
    geometry: { type: "Point", coordinates: [im.lon, im.lat] },
    properties: { id: im.id, cat: categoria(im), novo: ehNovo(im), marcado: e.marcas.has(im.id) },
  }));
  m.getSource("pontos").setData({ type: "FeatureCollection", features });
  const dentro = Object.keys(e.dados.bairros).filter((b) => nivelDe(b) !== "fora");
  const filtro = ["in", ["get", "nome"], ["literal", dentro]];
  m.setFilter("bairros-fundo", filtro);
  m.setFilter("bairros-linha", filtro);
  for (const p of e.pilulas ?? []) {
    const nivel = nivelDe(p.nome);
    p.d.classList.toggle("muito", nivel === "muito"); // só esta classe: o MapLibre usa as dele para posicionar
    if (nivel === "fora") p.marcador.remove(); else p.marcador.addTo(m);
  }
  const pt = ponto();
  e.marcadorPonto?.setLngLat([pt.lon, pt.lat]);
  if (e.marcadorPonto) e.marcadorPonto.getElement().title = pt.nome ?? "";
  for (const mk of e.marcadoresLugares ?? []) mk.remove();
  e.marcadoresLugares = lugares().map((l) => {
    const el = document.createElement("div");
    el.className = "ponto-lugar";
    el.title = l.nome;
    return new maplibregl.Marker({ element: el }).setLngLat([l.lon, l.lat]).addTo(m);
  });
}

// ---------- ações ----------
document.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-acao]");
  if (!b) return;
  const { acao, id } = b.dataset;
  if (acao === "aba") irPara(b.dataset.aba);
  if (acao === "so-novos") { e.soNovos = !e.soNovos; desenhar(); document.querySelector(".lista").scrollTop = 0; }
  if (acao === "filtro") { e.filtro = b.dataset.filtro; desenhar(); document.querySelector(".lista").scrollTop = 0; }
  if (acao === "filtros") {
    e.filtrosAbertos = !e.filtrosAbertos;
    desenhar();
    if (!e.filtrosAbertos) document.querySelector(".lista").scrollTop = 0;
  }
  if (acao === "tipo") {
    const t = b.dataset.tipo;
    e.params.tipos = e.params.tipos.includes(t) ? e.params.tipos.filter((x) => x !== t) : [...e.params.tipos, t];
    aplicarFiltros();
  }
  if (acao === "limpar-filtros") {
    Object.assign(e.params, { quartos: PADRAO.quartos, vaga: false, mobilia: "tanto", tipos: [] });
    aplicarFiltros();
  }
  if (acao === "relaxar") {
    const mudanca = JSON.parse(b.dataset.mudanca);
    const antes = Object.fromEntries(Object.keys(mudanca).map((k) => [k, e.params[k]]));
    Object.assign(e.params, mudanca);
    aplicarFiltros();
    avisar("Filtro ajustado.", () => { Object.assign(e.params, antes); aplicarFiltros(); });
  }
  if (acao === "abrir") {
    // com mouse, o clique espera um instante: se vier o segundo, é duplo clique e abre o anúncio no portal
    // (a ficha cobriria o cartão e o segundo clique cairia nela)
    if (!matchMedia("(hover: hover)").matches) abrirFicha(id);
    else if (ev.detail >= 2) { clearTimeout(e.cliqueTimer); abrirAnuncio(id); }
    else { clearTimeout(e.cliqueTimer); e.cliqueTimer = setTimeout(() => abrirFicha(id), 230); }
  }
  if (acao === "fechar-ficha") history.back();
  if (acao === "marcar") { alternar(id, b.dataset.status); desenharCartao(id, b); }
  if (acao === "marcar-ficha") { alternar(id, b.dataset.status); document.getElementById("sobre").innerHTML = htmlFicha(id); }
  if (acao === "descartar") {
    const era = alternar(id, "descartado");
    desenhar();
    avisar("Tirei do radar.", () => { mudarMarca(id, { status: era?.status ?? null }); desenhar(); });
  }
  if (acao === "mensagem") abrirMensagem([...e.selecionados]);
  if (acao === "mensagem-um") abrirMensagem([id]);
  if (acao === "baixar") baixarPlanilha();
  if (acao === "op") {
    const v = b.dataset.valor;
    e.params[b.dataset.campo] = v === "true" ? true : v === "false" ? false : /^\d+$/.test(v) ? Number(v) : v;
    aplicarFiltros();
  }
  if (acao === "bairro") {
    const proximo = { muito: "pode", pode: "fora", fora: "muito" }[nivelDe(b.dataset.bairro)];
    e.params.niveis = { ...e.params.niveis, [b.dataset.bairro]: proximo };
    manterRolagem();
  }
  if (acao === "ponto") abrirPonto();
  if (acao === "novo-lugar") abrirPonto("novo");
  if (acao === "tirar-lugar") {
    e.params.lugares = lugares().filter((_, i) => i !== Number(b.dataset.i));
    manterRolagem();
  }
  if (acao === "concluir") {
    e.params.pronto = true;
    clearTimeout(salvarTimer);
    salvarParams();
    e.filtro = "boas";
    irPara("radar");
  }
});

function manterRolagem() {
  const y = document.querySelector(".formulario")?.scrollTop ?? 0;
  desenhar();
  const f = document.querySelector(".formulario");
  if (f) f.scrollTop = y;
}

function desenharCartao(id, botao) {
  botao.closest(".acoes-cartao").querySelectorAll("[data-status]").forEach((x) => {
    x.setAttribute("aria-pressed", e.marcas.get(id)?.status === x.dataset.status);
  });
  document.querySelector('.abas [data-aba="lista"]').outerHTML = abas().match(/<button data-acao="aba" data-aba="lista"[\s\S]*?<\/button>/)[0];
  atualizarMapa();
}

document.addEventListener("input", (ev) => {
  const t = ev.target;
  if (t.dataset.acao === "orcamento") {
    e.params.orcamento = Number(t.value);
    document.getElementById("valor-orcamento").textContent = brl(t.value);
    const conta = document.getElementById("conta-orcamento");
    if (conta) conta.textContent = plural(contar(), "imóvel", "imóveis");
    atualizarResumoVivo();
  }
});

document.addEventListener("change", (ev) => {
  const t = ev.target;
  const { acao, id } = t.dataset;
  if (acao === "ordem") { e.ordem = t.value; desenhar(); document.querySelector(".lista").scrollTop = 0; }
  if (acao === "orcamento" && e.aba === "radar") aplicarFiltros();
  if (acao === "orcamento" && e.aba === "ajustes" && e.params.pronto) salvarDepois();
  if (acao === "nota") { mudarMarca(id, { nota: t.value.trim() || null, status: e.marcas.get(id)?.status ?? (t.value.trim() ? "favorito" : null) }); }
  if (acao === "visita") { mudarMarca(id, { visita_em: t.value || null, status: t.value ? "visitar" : e.marcas.get(id)?.status ?? null }); document.getElementById("sobre").innerHTML = htmlFicha(id); }
  if (acao === "selecionar") {
    if (t.checked) e.selecionados.add(id); else e.selecionados.delete(id);
    const y = document.querySelector(".minha-lista").scrollTop;
    desenhar();
    document.querySelector(".minha-lista").scrollTop = y;
  }
});

// ---------- arrastar bairros entre as caixas ----------
// mouse: arrasta ao mover; toque: segura um instante e arrasta (assim a rolagem normal continua funcionando)
const arraste = { botao: null, fantasma: null, ativo: false, timer: null, x: 0, y: 0, alvo: null, pulaClique: false };

function caixaEm(x, y) {
  arraste.fantasma && (arraste.fantasma.style.display = "none");
  const el = document.elementFromPoint(x, y)?.closest(".bairro-grupo");
  arraste.fantasma && (arraste.fantasma.style.display = "");
  return el;
}

function comecarArraste() {
  const b = arraste.botao;
  arraste.ativo = true;
  const r = b.getBoundingClientRect();
  const f = b.cloneNode(true);
  f.classList.add("fantasma");
  f.style.width = r.width + "px";
  document.body.append(f);
  arraste.fantasma = f;
  arraste.dx = arraste.x - r.left;
  arraste.dy = arraste.y - r.top;
  b.classList.add("arrastando");
  document.body.classList.add("com-arraste");
  navigator.vibrate?.(15);
  moverArraste(arraste.x, arraste.y);
}

function moverArraste(x, y) {
  arraste.fantasma.style.transform = `translate(${x - arraste.dx}px, ${y - arraste.dy}px)`;
  const caixa = caixaEm(x, y);
  if (caixa !== arraste.alvo) {
    arraste.alvo?.classList.remove("sobre");
    caixa?.classList.add("sobre");
    arraste.alvo = caixa;
  }
  const form = document.querySelector(".formulario");
  if (form) {
    const r = form.getBoundingClientRect();
    if (y < r.top + 50) form.scrollTop -= 14;
    else if (y > r.bottom - 50) form.scrollTop += 14;
  }
}

function terminarArraste(soltou) {
  clearTimeout(arraste.timer);
  const { botao, ativo, alvo, fantasma } = arraste;
  fantasma?.remove();
  alvo?.classList.remove("sobre");
  botao?.classList.remove("arrastando");
  document.body.classList.remove("com-arraste");
  Object.assign(arraste, { botao: null, fantasma: null, ativo: false, alvo: null });
  if (!ativo) return;
  arraste.pulaClique = true; // o clique que vem depois de soltar não pode mudar o bairro de novo
  if (!soltou || !alvo) return;
  const bairro = botao.dataset.bairro;
  const nivel = alvo.dataset.nivel;
  if (nivelDe(bairro) === nivel) return;
  e.params.niveis = { ...e.params.niveis, [bairro]: nivel };
  manterRolagem();
}

document.addEventListener("pointerdown", (ev) => {
  const b = ev.target.closest(".bairro[data-bairro]");
  arraste.pulaClique = false;
  if (!b || ev.button > 0) return;
  Object.assign(arraste, { botao: b, x: ev.clientX, y: ev.clientY, inicioX: ev.clientX, inicioY: ev.clientY, toque: ev.pointerType !== "mouse" });
  if (arraste.toque) arraste.timer = setTimeout(() => { if (arraste.botao) comecarArraste(); }, 280);
});

document.addEventListener("pointermove", (ev) => {
  if (!arraste.botao) return;
  arraste.x = ev.clientX; arraste.y = ev.clientY;
  if (arraste.ativo) { moverArraste(ev.clientX, ev.clientY); return; }
  const andou = Math.hypot(ev.clientX - arraste.inicioX, ev.clientY - arraste.inicioY);
  if (arraste.toque) { if (andou > 8) terminarArraste(false); } // rolou a tela antes da hora: não é arraste
  else if (andou > 5) comecarArraste();
});

document.addEventListener("pointerup", () => terminarArraste(true));
document.addEventListener("pointercancel", () => { if (!arraste.ativo) terminarArraste(false); });
// com o arraste em curso, o dedo não rola a página
document.addEventListener("touchmove", (ev) => {
  if (!arraste.ativo) return;
  ev.preventDefault();
  const t = ev.touches[0];
  moverArraste(t.clientX, t.clientY);
}, { passive: false });
document.addEventListener("touchend", () => { if (arraste.ativo) terminarArraste(true); });
document.addEventListener("contextmenu", (ev) => { if (arraste.botao) ev.preventDefault(); });
document.addEventListener("click", (ev) => {
  if (arraste.pulaClique) { ev.stopPropagation(); ev.preventDefault(); arraste.pulaClique = false; }
}, true);

document.addEventListener("contextmenu", (ev) => {
  const c = ev.target.closest(".cartao[data-imovel]");
  if (!c || arraste.botao) return;
  ev.preventDefault();
  abrirMenu(c.dataset.imovel, ev.clientX, ev.clientY);
});

addEventListener("popstate", () => { if (e.ficha) fecharFicha(); });
addEventListener("online", esvaziarFila);

// ---------- início ----------
function erro(texto) {
  document.getElementById("app").innerHTML = `<p class="vazio">${esc(texto)}</p>`;
}

async function dadosDoDia(gerado) {
  const guardado = ler("alugar_dados");
  if (guardado?.quando === gerado && guardado.dados) return guardado.dados;
  const dados = await rpc("alugar_carregar", { p_codigo: e.codigo });
  gravar("alugar_dados", { quando: gerado, dados });
  return dados;
}

async function iniciar() {
  const url = new URLSearchParams(location.search).get("k");
  e.codigo = url ?? ler("alugar_codigo");
  if (!e.codigo) { erro("Este endereço precisa do seu link pessoal. Peça o link a quem te convidou."); return; }
  let perfil;
  try {
    perfil = await rpc("alugar_entrar", { p_codigo: e.codigo });
  } catch {
    erro("Não consegui abrir agora. Veja sua internet e tente de novo.");
    return;
  }
  if (!perfil) { erro("Este link não é válido. Peça um novo a quem te convidou."); return; }
  gravar("alugar_codigo", e.codigo);
  e.nome = perfil.nome;
  e.vistoAnterior = perfil.visto_anterior;
  e.dados = await dadosDoDia(perfil.gerado_em);
  if (!e.dados) { erro("Os dados ainda não foram publicados. Tente mais tarde."); return; }
  e.porId = new Map(e.dados.imoveis.map((im) => [im.id, im]));
  e.marcas = new Map(perfil.marcas.map((m) => [m.imovel, m]));
  e.params = { ...PADRAO, ...perfil.params };
  if (!e.params.niveis) e.params.niveis = niveisPadrao();
  if (!e.params.pronto) e.aba = "ajustes";
  await esvaziarFila();
  desenhar();
}

iniciar();
