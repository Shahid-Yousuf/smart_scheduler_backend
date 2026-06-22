const jwt = require('jsonwebtoken');
const constants = require('../config/constants');
const { UnauthorizedError } = require('../utils/customErrors');
const userRepository = require('../repositories/user.repository');

/**
 * Middleware to verify short-lived access JWT tokens.
 */
const protect = async (req, res, next) => {
  try {
    let token;

    // Check for authorization header with Bearer token
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return next(new UnauthorizedError('No authentication token provided. Please log in.'));
    }

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, constants.JWT.ACCESS_SECRET);
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return next(new UnauthorizedError('Authentication token expired.'));
      }
      return next(new UnauthorizedError('Invalid authentication token.'));
    }

    // Check if user still exists in database
    const user = await userRepository.findById(decoded.id);
    if (!user) {
      return next(new UnauthorizedError('The user belonging to this token no longer exists.'));
    }

    // Grant access and attach user to request object
    req.user = {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
    };

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  protect,
};
