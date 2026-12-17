/** An error that becomes a JSON response: { message, errors? } with the given HTTP status. */
export class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

/** 400 with one message per invalid field; `message` repeats the first one for simple clients. */
export function validationError(errors) {
  return new HttpError(400, Object.values(errors)[0], errors);
}
