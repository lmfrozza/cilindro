import { LoadController } from "./controller.js";

const controller = LoadController();
const grid = document.getElementById("plans-grid");
const status = document.getElementById("plans-status");

function criarElemento(tag, className, texto) {
    const elemento = document.createElement(tag);
    if (className) elemento.className = className;
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
}

function renderizarPlano(plano, paciente) {
    const card = document.createElement("a");
    card.className = "plan-card";
    card.href = `plano-alimentar.html?paciente=${encodeURIComponent(paciente.id)}`;
    card.setAttribute("aria-label", `Abrir plano ${plano.Objetivo || "sem nome"} do paciente ${paciente.name}`);

    const nomePlano = criarElemento("h3", "plan-card-title", plano.Objetivo || "Plano sem nome");
    const pacienteLabel = criarElemento("span", "plan-card-label", "Paciente");
    const pacienteNome = criarElemento("p", "plan-card-patient", paciente.name || "Paciente sem nome");
    const acao = criarElemento("span", "plan-card-action", "Visualizar plano");

    card.append(nomePlano, pacienteLabel, pacienteNome, acao);
    grid.append(card);
}

async function carregarPlanos() {
    status.textContent = "Carregando planos alimentares...";

    try {
        const pacientes = await controller.getPacients();
        const resultados = await Promise.all(
            pacientes.map(async paciente => ({
                paciente,
                planos: await controller.getPlanos(paciente.id),
            }))
        );

        grid.replaceChildren();

        let total = 0;
        resultados.forEach(({ paciente, planos }) => {
            planos.forEach(plano => {
                renderizarPlano(plano, paciente);
                total += 1;
            });
        });

        if (total === 0) {
            status.textContent = "Nenhum plano alimentar cadastrado.";
        } else {
            status.textContent = `${total} plano(s) alimentar(es) encontrado(s).`;
        }
    } catch (erro) {
        status.textContent = `Não foi possível carregar os planos alimentares: ${erro.message}`;
    }
}

carregarPlanos();
