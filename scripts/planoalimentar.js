/**
 * Plano alimentar de um paciente.
 *
 * Estrutura dos arrays:
 *   MetaDiarias: [{ nome: "Calorias", valor: "2000", unidade: "kcal" }]
 *   refeicoes:   [{ nome: "Café da manhã", horario: "07:30",
 *                   itens: [{ alimento: "Pão integral", quantidade: "2 fatias" }] }]
 */
export class PlanoAlimentar {
    constructor(createdAt, Objetivo, MetaDiarias, refeicoes, id, pacienteId) {
        this.createdAt   = createdAt;
        this.Objetivo    = Objetivo;
        this.MetaDiarias = MetaDiarias ?? [];
        this.refeicoes   = refeicoes ?? [];
        this.id          = id;
        this.pacienteId  = pacienteId;
    }

    static fromJson(json) {
        return new PlanoAlimentar(
            json.createdAt, json.Objetivo, json.MetaDiarias, json.refeicoes,
            json.id, json.pacienteId
        );
    }

    // Corpo enviado à API (id, createdAt e pacienteId vêm da URL/servidor)
    toPayload() {
        return {
            Objetivo: this.Objetivo,
            MetaDiarias: this.MetaDiarias,
            refeicoes: this.refeicoes,
        };
    }
}
