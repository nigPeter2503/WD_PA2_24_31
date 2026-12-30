const SERVER_ERROR_MESSAGE = 'Hệ thống đang gặp sự cố, vui lòng thử lại sau.';

// An error whose code, message and fields are written for the caller.
export class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

// Takes one message per invalid field.
export function invalidFields(fields) {
  return new ApiError(
    400,
    'VALIDATION_ERROR',
    'Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.',
    fields,
  );
}

export function handleUnknownPath(req, res, next) {
  next(new ApiError(404, 'NOT_FOUND', 'Không tìm thấy đường dẫn này.'));
}

// The one place that answers with an error. Anything that is not an ApiError
// becomes the fixed 500 answer, so internal text never reaches the caller.
// Express recognises an error handler by its four parameters.
export function handleError(error, req, res, next) {
  void next;
  if (res.headersSent) {
    // Too late for a JSON answer. Cut it off so it cannot look complete.
    res.destroy();
    return;
  }
  const known = error instanceof ApiError ? error : new ApiError(500, 'SERVER_ERROR', SERVER_ERROR_MESSAGE);
  const body = { code: known.code, message: known.message };
  if (known.status === 400 && known.fields) {
    body.fields = known.fields;
  }
  res.status(known.status).json({ error: body });
}
