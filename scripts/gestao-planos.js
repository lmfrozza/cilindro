import { LoadController } from "./controller.js";

const controller = LoadController();
const grid = document.getElementById("patients-grid");
const status = document.getElementById("patients-status");

function criarCard(paciente, planos) {
    const card = document.createElement("article");
    card.className = "patient-plan-card";

    const foto = document.createElement("img");
    foto.className = "patient-plan-avatar";
    foto.alt = `Foto de ${paciente.name || "paciente"}`;
    foto.src = paciente.avatar || "../img/paciente-padrao.svg";
    foto.addEventListener("error", () => {
        foto.src = "../img/paciente-padrao.svg";
    }, { once: true });

    const titulo = document.createElement("h2");
    titulo.textContent = paciente.name || "Paciente sem nome";

    const endereco = document.createElement("p");
    endereco.textContent = paciente.city || "Endereço não informado";

    const quantidade = document.createElement("p");
    quantidade.className = "patient-plan-count";
    quantidade.textContent = `${planos.length} plano(s) alimentar(es)`;

    const botao = document.createElement("a");
    botao.className = "card-action";
    botao.href = `plano-alimentar.html?paciente=${encodeURIComponent(paciente.id)}`;
    botao.textContent = "Visualizar planos";

    card.append(foto, titulo, endereco, quantidade, botao);
    grid.append(card);
}

async function carregarPacientes() {
    status.textContent = "Carregando pacientes com planos alimentares...";
    try {
        const pacientes = await controller.getPacients();
        const resultados = await Promise.all(
            pacientes.map(async paciente => ({
                paciente,
                planos: await controller.getPlanos(paciente.id),
            }))
        );

        const pacientesComPlanos = resultados.filter(resultado => resultado.planos.length > 0);
        grid.replaceChildren();
        pacientesComPlanos.forEach(({ paciente, planos }) => criarCard(paciente, planos));

        status.textContent = pacientesComPlanos.length
            ? `${pacientesComPlanos.length} paciente(s) com planos alimentares.`
            : "Nenhum paciente possui plano alimentar cadastrado.";
    } catch (erro) {
        status.textContent = `Não foi possível carregar os pacientes: ${erro.message}`;
    }
}

carregarPacientes();
