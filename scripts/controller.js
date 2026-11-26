import { Paciente } from "./paciente.js";
import { PlanoAlimentar } from "./planoalimentar.js";


function mensagemDeErro(status) {
    if (status === 404) return "Registro não encontrado (erro 404).";
    if (status === 429) return "Muitas requisições em pouco tempo (erro 429). Aguarde um instante.";
    if (status >= 500) return `O servidor está indisponível (erro ${status}). Tente novamente em instantes.`;
    return `Erro na API: ${status}`;
}

class ClientController {
    constructor(mockkey, apipath) {
        this.url = `https://${mockkey}.mockapi.io${apipath}/paciente`;
    }

    async #request(path = "", options = {}) {
        let response;

        try {
            response = await fetch(`${this.url}${path}`, {
                headers: { "Content-Type": "application/json" },
                ...options,
            });
        } catch {
            throw new Error("Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.");
        }

        if (!response.ok) {
            const erro = new Error(mensagemDeErro(response.status));
            erro.status = response.status;
            throw erro;
        }
        return await response.json();
    }

    // READ (lista)
    async getPacients() {
        const data = await this.#request();
        return data.map(Paciente.fromJson);
    }

    // READ (um)
    async getPacient(id) {
        return Paciente.fromJson(await this.#request(`/${id}`));
    }

    // CREATE
    async createPacient(paciente) {
        const data = await this.#request("", {
            method: "POST",
            body: JSON.stringify(paciente.toPayload()),
        });
        return Paciente.fromJson(data);
    }

    // UPDATE
    async updatePacient(paciente) {
        const data = await this.#request(`/${paciente.id}`, {
            method: "PUT",
            body: JSON.stringify(paciente.toPayload()),
        });
        return Paciente.fromJson(data);
    }

    // DELETE
    async deletePacient(id) {
        return Paciente.fromJson(await this.#request(`/${id}`, { method: "DELETE" }));
    }

    // ---- Plano alimentar (sub-recurso do paciente) ----

    async getPlanos(pacienteId) {
        try {
            const data = await this.#request(`/${pacienteId}/planoalimentar`);
            return data.map(PlanoAlimentar.fromJson);
        } catch (err) {
            if (err.status === 404) return [];
            throw err;
        }
    }

    async createPlano(pacienteId, plano) {
        const data = await this.#request(`/${pacienteId}/planoalimentar`, {
            method: "POST",
            body: JSON.stringify(plano.toPayload()),
        });
        return PlanoAlimentar.fromJson(data);
    }

    async updatePlano(pacienteId, plano) {
        const data = await this.#request(`/${pacienteId}/planoalimentar/${plano.id}`, {
            method: "PUT",
            body: JSON.stringify(plano.toPayload()),
        });
        return PlanoAlimentar.fromJson(data);
    }

    async deletePlano(pacienteId, planoId) {
        const data = await this.#request(`/${pacienteId}/planoalimentar/${planoId}`, {
            method: "DELETE",
        });
        return PlanoAlimentar.fromJson(data);
    }
}

export function LoadController() {
    return new ClientController("6afb8cdf892984c44949e566", "/api/mock");
}
