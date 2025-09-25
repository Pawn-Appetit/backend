export type InfrastructureErrorType = "NO_RELEASES_FOUND" | "REPOSITORY_NOT_FOUND" | "GITHUB_API_ERROR";

export class InfrastructureError extends Error {
  readonly type: InfrastructureErrorType;
  readonly originalError?: unknown;

  constructor(type: InfrastructureErrorType, message: string, originalError?: unknown) {
    super(message);
    this.name = "InfrastructureError";
    this.type = type;
    this.originalError = originalError;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
