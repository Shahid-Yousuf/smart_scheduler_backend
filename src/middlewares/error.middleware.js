const { errorResponse } = require('../utils/responseFormatter');
const constants = require('../config/constants');
const { AppError } = require('../utils/customErrors');

const errorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  // Mongoose validation
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map((el) => el.message).join(', ');
    err = new AppError(`Validation error: ${message}`, 400);
  }

  // Mongo duplicate key (index violations)
  if (err.code === 11000) {
    let message = 'Duplicate field value entered.';
    
    // Parse custom constraint keys
    const keyPattern = err.keyPattern || {};
    if (keyPattern.slot) {
      message = 'This slot has already been booked by another user.';
    } else if (keyPattern.user && keyPattern.date) {
      message = 'You have already booked an appointment for this calendar day.';
    }
    
    err = new AppError(message, 409);
  }

  // Cast error (invalid ObjectId)
  if (err.name === 'CastError') {
    err = new AppError(`Invalid resource path field: ${err.path}`, 400);
  }

  // JWT invalid
  if (err.name === 'JsonWebTokenError') {
    err = new AppError('Invalid authentication token. Please log in again.', 401);
  }

  // JWT expired
  if (err.name === 'TokenExpiredError') {
    err = new AppError('Authentication token has expired. Please log in again.', 401);
  }

  // Zod validation failures
  if (err.name === 'ZodError') {
    const errorDetails = err.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));
    return res.status(400).json(errorResponse('Request validation failed.', errorDetails));
  }

  // Send errors based on env
  if (constants.NODE_ENV === 'development' || constants.NODE_ENV === 'test') {
    return sendErrorDev(err, res);
  } else {
    return sendErrorProd(err, res);
  }
};

const sendErrorDev = (err, res) => {
  res.status(err.statusCode).json({
    success: false,
    message: err.message,
    error: {
      status: err.status,
      statusCode: err.statusCode,
      stack: err.stack,
      raw: err,
    },
  });
};

const sendErrorProd = (err, res) => {
  // Operational errors
  if (err.isOperational) {
    return res.status(err.statusCode).json(errorResponse(err.message));
  }
  
  // Server errors
  console.error('[FATAL ERROR] ', err);
  return res.status(500).json(errorResponse('An unexpected error occurred. Please try again later.'));
};

module.exports = errorHandler;
