const authService = require('../services/auth.service');
const { successResponse } = require('../utils/responseFormatter');
const asyncWrapper = require('../utils/asyncWrapper');

const register = asyncWrapper(async (req, res) => {
  const result = await authService.register(req.body);
  res.status(201).json(successResponse(result, 'Registration successful.'));
});

const login = asyncWrapper(async (req, res) => {
  const result = await authService.login(req.body.email, req.body.password);
  res.status(200).json(successResponse(result, 'Login successful.'));
});

const logout = asyncWrapper(async (req, res) => {
  // If request contains authorization header and body includes refresh token, clean it up
  const refreshToken = req.body.refreshToken;
  await authService.logout(req.user.id, refreshToken);
  res.status(200).json(successResponse(null, 'Logged out successfully.'));
});

const refresh = asyncWrapper(async (req, res) => {
  const result = await authService.refresh(req.body.refreshToken);
  res.status(200).json(successResponse(result, 'Token refreshed successfully.'));
});

module.exports = {
  register,
  login,
  logout,
  refresh,
};
