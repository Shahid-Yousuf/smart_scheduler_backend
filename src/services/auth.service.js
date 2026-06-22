const jwt = require('jsonwebtoken');
const constants = require('../config/constants');
const userRepository = require('../repositories/user.repository');
const { ConflictError, UnauthorizedError } = require('../utils/customErrors');

class AuthService {
  /**
   * Register a new user.
   */
  async register(userData) {
    const existingUser = await userRepository.findByEmail(userData.email);
    if (existingUser) {
      throw new ConflictError('A user with this email address already exists.');
    }

    const newUser = await userRepository.create(userData);
    const tokens = await this._issueNewTokenPair(newUser._id.toString());
    
    return {
      user: this._sanitizeUser(newUser),
      ...tokens,
    };
  }

  /**
   * Authenticate a user and issue JWT token pair.
   */
  async login(email, password) {
    const user = await userRepository.findByEmail(email);
    if (!user || !(await user.comparePassword(password))) {
      throw new UnauthorizedError('Invalid email or password.');
    }

    const tokens = await this._issueNewTokenPair(user._id.toString());

    return {
      user: this._sanitizeUser(user),
      ...tokens,
    };
  }

  /**
   * Log out a user by removing their active refresh token.
   */
  async logout(userId, refreshToken) {
    await userRepository.removeRefreshToken(userId, refreshToken);
  }

  /**
   * Refresh token rotation logic.
   * Leverages rotation (issuing new access/refresh pairs) and reuse detection.
   */
  async refresh(refreshToken) {
    let decoded;
    try {
      decoded = jwt.verify(refreshToken, constants.JWT.REFRESH_SECRET);
    } catch (err) {
      throw new UnauthorizedError('Invalid or expired refresh token. Please log in again.');
    }

    const user = await userRepository.findById(decoded.id);
    if (!user) {
      throw new UnauthorizedError('User associated with this token no longer exists.');
    }

    // SECURITY: Refresh Token Reuse Detection
    // If the token is not present in the user's active refreshTokens list:
    // This indicates a reused, stolen, or expired token is being submitted.
    // As a defense-in-depth security measure, we invalidate all active sessions for this user.
    if (!user.refreshTokens.includes(refreshToken)) {
      await userRepository.clearAllRefreshTokens(user._id);
      throw new UnauthorizedError(
        'Token reuse detected. All active sessions have been invalidated. Please log in again.'
      );
    }

    // Token is valid and unused. Rotate it.
    // 1. Remove the spent refresh token
    await userRepository.removeRefreshToken(user._id, refreshToken);

    // 2. Issue a brand new token pair (new Access, new Refresh)
    const tokens = await this._issueNewTokenPair(user._id.toString());

    return {
      user: this._sanitizeUser(user),
      ...tokens,
    };
  }

  // Helper: Generates access and refresh tokens, and saves refresh token
  async _issueNewTokenPair(userId) {
    const accessToken = jwt.sign(
      { id: userId },
      constants.JWT.ACCESS_SECRET,
      { expiresIn: constants.JWT.ACCESS_EXPIRATION }
    );

    const refreshToken = jwt.sign(
      { id: userId },
      constants.JWT.REFRESH_SECRET,
      { expiresIn: constants.JWT.REFRESH_EXPIRATION }
    );

    // Push new refresh token into DB to record active session
    await userRepository.addRefreshToken(userId, refreshToken);

    return {
      accessToken,
      refreshToken,
    };
  }

  // Helper: Removes sensitive properties before return
  _sanitizeUser(user) {
    return {
      id: user._id.toString(),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
    };
  }
}

module.exports = new AuthService();
