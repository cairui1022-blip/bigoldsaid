export class AiServiceError extends Error {
  statusCode: number;
  code:
    | 'NO_API_KEY'
    | 'AUTH_ERROR'
    | 'RATE_LIMIT'
    | 'OVERLOADED'
    | 'TIMEOUT'
    | 'NETWORK_ERROR'
    | 'MODEL_ERROR'
    | 'EMPTY_RESPONSE';

  constructor(message: string, statusCode: number, code: AiServiceError['code'], cause?: unknown) {
    super(message, cause ? { cause } : undefined);
    this.name = 'AiServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}
