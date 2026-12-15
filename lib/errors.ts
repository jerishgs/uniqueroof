// Dependency-free so pure modules (security, validation) can throw it without importing Next or the DB.
export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
