// Clase ABSTRACTA: el molde del que heredan Product y Supplier. No se puede crear directamente.
export class DomainEntity {
    #id; // el # lo hace privado de verdad: nadie fuera de la clase puede tocarlo (encapsulamiento)

    constructor(id = null) {
        // este chequeo es lo que vuelve abstracta a la clase
        if (new.target === DomainEntity) {
            throw new TypeError('DomainEntity is abstract and cannot be instantiated directly');
        }
        this.#id = id;
    }

    get id() {
        return this.#id;
    }

    // el id se puede poner una vez y despues ya no cambia
    set id(value) {
        if (this.#id !== null) {
            throw new Error('An entity ID cannot be reassigned.');
        }
        this.#id = value;
    }

    // cada clase hija escribe su propio toJSON(); si alguna se olvida, este error se lo recuerda
    toJSON() {
        throw new Error(`${this.constructor.name} must implement toJSON()`);
    }
}
