export class Paciente {
    constructor(createdAt, name, avatar, city, id, preferenciadepagamento, Obs) {
        this.createdAt              = createdAt;
        this.name                   = name;
        this.avatar                 = avatar;
        this.city                   = city;
        this.id                     = id;
        this.preferenciadepagamento = preferenciadepagamento;
        this.Obs                    = Obs;
    }

    static fromJson(json) {
        return new Paciente(
            json.createdAt, json.name, json.avatar, json.city, json.id,
            json.preferenciadepagamento, json.Obs
        );
    }

    // Corpo enviado à API (id e createdAt são gerados pelo servidor)
    toPayload() {
        return {
            name: this.name,
            avatar: this.avatar,
            city: this.city,
            preferenciadepagamento: this.preferenciadepagamento,
            Obs: this.Obs,
        };
    }
}
