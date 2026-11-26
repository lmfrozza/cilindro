import { LoadController } from "./controller.js";
import { Paciente } from "./paciente.js";

const controller = LoadController();
const tbody = document.getElementById("pacientes-body");
const status = document.getElementById("status");
const dlg = document.getElementById("dlg");
const form = document.getElementById("form");
const dlgTitulo = document.getElementById("dlg-titulo");
const btnSalvar = document.getElementById("btn-salvar");
const arquivoFoto = document.getElementById("arquivo-foto");
const btnEscolherFoto = document.getElementById("btn-escolher-foto");
const erroForm = document.getElementById("erro-form");

btnEscolherFoto.addEventListener("click", () => {
    arquivoFoto.click();
});

arquivoFoto.addEventListener("change", () => {
    const arquivo = arquivoFoto.files[0];

    if (!arquivo) return;

    if (arquivo.size > 1024 * 1024) {
        alert("Escolha uma imagem de até 1 MB.");
        arquivoFoto.value = "";
        return;
    }

    const leitor = new FileReader();

    leitor.onload = () => {
        form.elements.avatar.value = leitor.result;
    };

    leitor.readAsDataURL(arquivo);
});

let editando = null; // Paciente em edição, ou null ao criar
const abertos = new Set(); // ids com detalhes expandidos
let pacientesCarregados = [];

function formatDate(iso) {
    const d = new Date(iso);
    return isNaN(d) ? "-" : d.toLocaleDateString("pt-BR") + " " +
        d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function cell(text) {
    const td = document.createElement("td");
    td.textContent = text || "-";
    return td;
}

function detailItem(label, value) {
    const div = document.createElement("div");
    const strong = document.createElement("strong");
    strong.textContent = label + ": ";
    div.append(strong, document.createTextNode(value || "-"));
    return div;
}

function button(text, className, onClick) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    if (className) b.className = className;
    b.addEventListener("click", onClick);
    return b;
}

function renderPaciente(p) {
    const row = document.createElement("tr");
    row.className = "linha";
    row.tabIndex = 0;
    row.append(cell(p.name), cell(p.city), cell(formatDate(p.createdAt)));

    const detail = document.createElement("tr");
    detail.className = "detalhes";
    const td = document.createElement("td");
    td.colSpan = 3;

    const box = document.createElement("div");
    box.className = "detalhes-box";
    if (p.avatar) {
        const img = document.createElement("img");
        img.src = p.avatar;
        img.alt = `Foto de ${p.name}`;
        box.append(img);
    }
    const info = document.createElement("div");
    const acoes = document.createElement("div");
    acoes.className = "acoes";
    acoes.append(
        button("Criar plano para o paciente", "", () => {
            location.href = `plano-alimentar.html?paciente=${encodeURIComponent(p.id)}`;
        }),
        button("Editar", "sec", () => abrirForm(p)),
        button("Excluir", "perigo", () => excluir(p))
    );
    info.append(
        detailItem("ID", p.id),
        detailItem("Preferência de pagamento", p.preferenciadepagamento),
        detailItem("Observações", p.Obs),
        acoes
    );
    box.append(info);
    td.append(box);
    detail.append(td);

    const setOpen = open => {
        detail.hidden = !open;
        row.classList.toggle("aberta", open);
        if (open) abertos.add(p.id); else abertos.delete(p.id);
    };
    setOpen(abertos.has(p.id));

    const toggle = () => setOpen(detail.hidden);
    row.addEventListener("click", toggle);
    row.addEventListener("keydown", e => {
        if (e.target === row && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            toggle();
        }
    });

    tbody.append(row, detail);
}

function exibirPacientes(lista, mensagem = "") {
    tbody.replaceChildren();

    lista.forEach(renderPaciente);

    if (mensagem) {
        status.textContent = mensagem;
    } else if (lista.length === 0) {
        status.textContent = pacientesCarregados.length === 0
            ? "Nenhum paciente cadastrado."
            : "Nenhum paciente encontrado.";
    } else {
        status.textContent = "";
    }
}

async function load(mensagem = "") {
    status.textContent = "Carregando pacientes...";

    try {
        pacientesCarregados = await controller.getPacients();
        exibirPacientes(pacientesCarregados, mensagem);
    } catch (err) {
        status.textContent = "Erro ao carregar pacientes: " + err.message;
    }
}

function abrirForm(paciente = null) {
    editando = paciente;
    dlgTitulo.textContent = paciente ? "Editar paciente" : "Novo paciente";
    form.reset();
    erroForm.textContent = "";
    form.elements.name.setCustomValidity("");
    form.elements.city.setCustomValidity("");
    if (paciente) {
        for (const campo of ["name", "city", "avatar", "preferenciadepagamento", "Obs"]) {
            form.elements[campo].value = paciente[campo] ?? "";
        }
    }
    dlg.showModal();
}

let excluindo = false;

async function excluir(p) {
    if (excluindo) return;
    if (!confirm(`Excluir o paciente "${p.name}"?`)) return;

    excluindo = true;
    status.textContent = "Excluindo paciente...";

    try {
        await controller.deletePacient(p.id);

        abertos.delete(p.id);

        await load("Paciente excluído com sucesso!");

    } catch (err) {
        status.textContent = "Erro ao excluir paciente: " + err.message;

    } finally {
        excluindo = false;
    }
}

function campoVazio(campo, mensagem) {
    if (campo.value.trim() !== "") return false;

    campo.setCustomValidity(mensagem);
    campo.reportValidity();
    campo.addEventListener("input", () => campo.setCustomValidity(""), { once: true });
    return true;
}

form.addEventListener("submit", async e => {
    e.preventDefault();

    const f = form.elements;

    if (campoVazio(f.name, "Informe o nome do paciente.")) return;
    if (campoVazio(f.city, "Informe o endereço do paciente.")) return;

    const mensagem = editando
        ? "Paciente atualizado com sucesso!"
        : "Paciente cadastrado com sucesso!";

    const dados = new Paciente(
        editando?.createdAt,
        f.name.value.trim(),
        f.avatar.value.trim(),
        f.city.value.trim(),
        editando?.id,
        f.preferenciadepagamento.value.trim(),
        f.Obs.value.trim()
    );

    erroForm.textContent = "";
    btnSalvar.disabled = true;
    btnSalvar.textContent = "Salvando...";

    try {
        if (editando) {
            await controller.updatePacient(dados);
        } else {
            await controller.createPacient(dados);
        }

        dlg.close();

        await load(mensagem);

    } catch (err) {
        erroForm.textContent = "Erro ao salvar paciente: " + err.message;

    } finally {
        btnSalvar.disabled = false;
        btnSalvar.textContent = "Salvar";
    }
});

document.getElementById("btn-novo").addEventListener("click", () => abrirForm());
document.getElementById("btn-cancelar").addEventListener("click", () => dlg.close());


document.getElementById("buscar-paciente").addEventListener("input", e => {
    const termo = e.target.value.trim().toLocaleLowerCase("pt-BR");

    const filtrados = pacientesCarregados.filter(p =>
        (p.name || "").toLocaleLowerCase("pt-BR").includes(termo)
    );

    exibirPacientes(filtrados);
});

load();
