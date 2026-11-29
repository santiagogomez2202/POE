// ABSTRACT base class for all domain entities
export class DomainEntity {
    #id; // Native private field (encapsulation)

    constructor(id = null) {
        // Abstraction: this class cannot be instantiated directly
        if (new.target === DomainEntity) {
            throw new TypeError('DomainEntity is abstract and cannot be instantiated directly');
        }
        this.#id = id;
    }

    get id() {
        return this.#id;
    }

    // The ID must not be reassigned once it has been set
    set id(value) {
        if (this.#id !== null) {
            throw new Error('An entity ID cannot be reassigned.');
        }
        this.#id = value;
    }

    // Abstract method: each entity defines how it is serialized (polymorphism)
    toJSON() {
        throw new Error(`${this.constructor.name} must implement toJSON()`);
    }
}
