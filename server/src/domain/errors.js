// Los services lanzan estos errores en vez de códigos HTTP, para no depender de
// Express: errorHandler es quien decide con qué código se responde a cada uno.
// El mensaje se muestra tal cual al usuario, así que va en español.
export class DomainError extends Error {
  constructor(message) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends DomainError {}

export class NotFoundError extends DomainError {}

export class ConflictError extends DomainError {}

export class UnauthorizedError extends DomainError {}
