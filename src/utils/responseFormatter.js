/**
 * Standard API response formatter to guarantee unified payload envelopes.
 */
const successResponse = (data, message = 'Operation successful', extra = {}) => {
  return {
    success: true,
    message,
    data,
    ...extra,
  };
};

const errorResponse = (message, details = null) => {
  return {
    success: false,
    message,
    error: details,
  };
};

module.exports = {
  successResponse,
  errorResponse,
};
