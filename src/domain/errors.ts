export type DomainErrorType = "INVALID_PLATFORM" | "INVALID_ARCHITECTURE";

export class DomainError extends Error {
  readonly code: DomainErrorType;
  readonly data?: Record<string, unknown>;

  constructor(code: DomainErrorType, message?: string, data?: Record<string, unknown>) {
    super(message ?? code);
    this.name = "DomainError";
    this.code = code;
    this.data = data;

    Object.setPrototypeOf(this, new.target.prototype);
  }
}
