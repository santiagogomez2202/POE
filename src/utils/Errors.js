// Nuestros propios tipos de error, cada uno con su codigo HTTP (400, 404...).
// El manejador global de server.js lee ese codigo y responde como toca.
export class AppError extends Error {
    constructor(message, status = 500) {
        super(message);
        this.name = this.constructor.name;
        this.status = status;
    }
}

export class ValidationError extends AppError {
    constructor(message) { super(message, 400); }
}

export class NotFoundError extends AppError {
    constructor(message = 'Resource not found') { super(message, 404); }
}
