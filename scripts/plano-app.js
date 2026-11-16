import { LoadController } from "./controller.js";
import { PlanoAlimentar } from "./planoalimentar.js";

const controller = LoadController();
const pacienteId = new URLSearchParams(location.search).get("paciente");

const titulo = document.getElementById("titulo");
const status = document.getElementById("status");
const lista = document.getElementById("planos");
const btnNovo = document.getElementById("btn-novo");
const dlg = document.getElementById("dlg");
const form = document.getElementById("form");
const dlgTitulo = document.getElementById("dlg-titulo");
const btnSalvar = document.getElementById("btn-salvar");
const metasBox = document.getElementById("metas");
const refeicoesBox = document.getElementById("refeicoes");

let editando = null; // PlanoAlimentar em edição, ou null ao criar
const abertos = new Set();

// ---------- helpers de DOM (sempre textContent, nunca innerHTML) ----------

function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...children);
    return node;
}

function button(text, className, onClick) {
    return el("button", { type: "button", textContent: text, className: className || "", onclick: onClick });
}

function formatDate(iso) {
    const d = new Date(iso);
    return isNaN(d) ? "-" : d.toLocaleDateString("pt-BR");
}

// ---------- visualização ----------

function renderPlano(plano) {
    const details = el("details", { className: "plano", open: abertos.has(plano.id) });
    details.addEventListener("toggle", () => {
        if (details.open) abertos.add(plano.id); else abertos.delete(plano.id);
    });
    details.append(el("summary", {
        textContent: `${plano.Objetivo || "Sem objetivo"} · criado em ${formatDate(plano.createdAt)}`,
    }));

    const corpo = el("div", { className: "plano-corpo" });

    corpo.append(el("h3", { textContent: "Metas diárias" }));
    if (plano.MetaDiarias.length) {
        const metas = el("div", { className: "metas" });
        for (const m of plano.MetaDiarias) {
            metas.append(el("span", {
                className: "meta",
                textContent: `${m.nome}: ${m.valor ?? ""} ${m.unidade ?? ""}`.trim(),
            }));
        }
        corpo.append(metas);
    } else {
        corpo.append(el("p", { className: "vazio", textContent: "Nenhuma meta definida." }));
    }

    corpo.append(el("h3", { textContent: "Refeições" }));
    if (plano.refeicoes.length) {
        for (const r of plano.refeicoes) {
            const bloco = el("div", { className: "refeicao" });
            bloco.append(el("h4", { textContent: r.horario ? `${r.nome} (${r.horario})` : r.nome }));
            const ul = el("ul");
            for (const i of r.itens ?? []) {
                ul.append(el("li", { textContent: i.quantidade ? `${i.alimento} - ${i.quantidade}` : i.alimento }));
            }
            bloco.append(ul.children.length ? ul : el("p", { className: "vazio", textContent: "Sem itens." }));
            corpo.append(bloco);
        }
    } else {
        corpo.append(el("p", { className: "vazio", textContent: "Nenhuma refeição cadastrada." }));
    }

    corpo.append(el("div", { className: "acoes" },
        button("Editar", "sec", () => abrirForm(plano)),
        button("Excluir", "perigo", () => excluir(plano))
    ));

    details.append(corpo);
    lista.append(details);
}

async function load() {
    status.textContent = "Carregando...";
    try {
        const planos = await controller.getPlanos(pacienteId);
        lista.replaceChildren();
        planos.forEach(renderPlano);
        status.textContent = planos.length ? "" : "Este paciente ainda não tem plano alimentar.";
    } catch (err) {
        status.textContent = "Erro ao carregar planos: " + err.message;
    }
}

// ---------- formulário (criar / editar) ----------

function metaRow(m = {}) {
    const row = el("div", { className: "linha-form" },
        el("input", { name: "meta-nome", placeholder: "Meta (ex.: Calorias)", value: m.nome ?? "" }),
        el("input", { name: "meta-valor", className: "curto", placeholder: "Valor", value: m.valor ?? "" }),
        el("input", { name: "meta-unidade", className: "curto", placeholder: "Unidade", value: m.unidade ?? "" }),
        button("✕", "perigo mini", () => row.remove())
    );
    return row;
}

function itemRow(i = {}) {
    const row = el("div", { className: "linha-form" },
        el("input", { name: "item-alimento", placeholder: "Alimento", value: i.alimento ?? "" }),
        el("input", { name: "item-quantidade", className: "curto", placeholder: "Quantidade", value: i.quantidade ?? "" }),
        button("✕", "perigo mini", () => row.remove())
    );
    return row;
}

function refeicaoRow(r = {}) {
    const itens = el("div", { className: "itens" });
    (r.itens?.length ? r.itens : [{}]).forEach(i => itens.append(itemRow(i)));

    const bloco = el("div", { className: "refeicao-form" },
        el("div", { className: "linha-form" },
            el("input", { name: "ref-nome", placeholder: "Refeição (ex.: Café da manhã)", value: r.nome ?? "" }),
            el("input", { name: "ref-horario", type: "time", className: "curto", value: r.horario ?? "" }),
            button("✕", "perigo mini", () => bloco.remove())
        ),
        itens,
        button("+ Item", "sec mini", () => itens.append(itemRow()))
    );
    return bloco;
}

function val(root, name) {
    return root.querySelector(`[name="${name}"]`).value.trim();
}

function coletar() {
    const MetaDiarias = [...metasBox.children]
        .map(row => ({ nome: val(row, "meta-nome"), valor: val(row, "meta-valor"), unidade: val(row, "meta-unidade") }))
        .filter(m => m.nome);

    const refeicoes = [...refeicoesBox.children]
        .map(bloco => ({
            nome: val(bloco, "ref-nome"),
            horario: val(bloco, "ref-horario"),
            itens: [...bloco.querySelectorAll(".itens > .linha-form")]
                .map(row => ({ alimento: val(row, "item-alimento"), quantidade: val(row, "item-quantidade") }))
                .filter(i => i.alimento),
        }))
        .filter(r => r.nome);

    return { MetaDiarias, refeicoes };
}

function abrirForm(plano = null) {
    editando = plano;
    dlgTitulo.textContent = plano ? "Editar plano" : "Novo plano";
    form.reset();
    metasBox.replaceChildren();
    refeicoesBox.replaceChildren();
    form.elements.Objetivo.value = plano?.Objetivo ?? "";
    plano?.MetaDiarias.forEach(m => metasBox.append(metaRow(m)));
    plano?.refeicoes.forEach(r => refeicoesBox.append(refeicaoRow(r)));
    dlg.showModal();
}

async function excluir(plano) {
    if (!confirm(`Excluir o plano "${plano.Objetivo}"?`)) return;
    try {
        await controller.deletePlano(pacienteId, plano.id);
        abertos.delete(plano.id);
        await load();
    } catch (err) {
        alert("Erro ao excluir: " + err.message);
    }
}

form.addEventListener("submit", async e => {
    e.preventDefault();
    const { MetaDiarias, refeicoes } = coletar();
    const plano = new PlanoAlimentar(
        editando?.createdAt, form.elements.Objetivo.value.trim(),
        MetaDiarias, refeicoes, editando?.id, pacienteId
    );
    btnSalvar.disabled = true;
    try {
        if (editando) {
            await controller.updatePlano(pacienteId, plano);
        } else {
            await controller.createPlano(pacienteId, plano);
        }
        dlg.close();
        await load();
    } catch (err) {
        alert("Erro ao salvar: " + err.message);
    } finally {
        btnSalvar.disabled = false;
    }
});

document.getElementById("add-meta").addEventListener("click", () => metasBox.append(metaRow()));
document.getElementById("add-refeicao").addEventListener("click", () => refeicoesBox.append(refeicaoRow()));
document.getElementById("btn-cancelar").addEventListener("click", () => dlg.close());
btnNovo.addEventListener("click", () => abrirForm());

// ---------- início ----------

async function init() {
    if (!pacienteId) {
        status.textContent = "Paciente não informado. Volte à lista e escolha um paciente.";
        return;
    }
    btnNovo.hidden = false;
    try {
        const paciente = await controller.getPacient(pacienteId);
        titulo.textContent = `Plano alimentar de ${paciente.name}`;
    } catch {
        titulo.textContent = "Plano alimentar";
    }
    await load();
}

init();
