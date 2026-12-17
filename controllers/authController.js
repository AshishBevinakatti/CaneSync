const env = require('../config/env');
const authService = require('../services/authService');
const { sendSuccess } = require('../utils/response');

function getCookieOptions() {
  return {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: 'lax',
    maxAge: env.jwt.cookieMaxAgeMs,
    path: '/',
  };
}

async function login(req, res, next) {
  try {
    const { login: loginName, password } = req.body || {};
    const result = await authService.loginWithCredentials(loginName, password);

    res.cookie(env.jwt.cookieName, result.token, getCookieOptions());
    return sendSuccess(res, 200, 'Signed in successfully', { user: result.user });
  } catch (error) {
    return next(error);
  }
}

function logout(_req, res) {
  res.clearCookie(env.jwt.cookieName, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: 'lax',
    path: '/',
  });
  return sendSuccess(res, 200, 'Signed out successfully');
}

function me(req, res) {
  return sendSuccess(res, 200, 'Authenticated session loaded', { user: req.user });
}

module.exports = {
  login,
  logout,
  me,
};