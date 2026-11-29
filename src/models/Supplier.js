import { DomainEntity } from './DomainEntity.js';

// Another entity derived from DomainEntity (inheritance from the abstract base)
export class Supplier extends DomainEntity {
    #name;
    #contact;
    #phone;

    constructor(id, name, contact = null, phone = null) {
        super(id);
        this.#name = name;
        this.#contact = contact;
        this.#phone = phone;
    }

    get name() { return this.#name; }
    get contact() { return this.#contact; }
    get phone() { return this.#phone; }

    toJSON() {
        return { id: this.id, name: this.#name, contact: this.#contact, phone: this.#phone };
    }
}
