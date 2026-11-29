// Application errors with an associated HTTP status.
// The global handler in server.js turns them into the right response.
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
