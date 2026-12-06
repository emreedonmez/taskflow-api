export class ApiError extends Error {
  constructor(status, code, message, details = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function requireResource(resource, name) {
  if (!resource)
    throw new ApiError(404, `${name.toUpperCase()}_NOT_FOUND`, `${name} was not found.`);
  return resource;
}
