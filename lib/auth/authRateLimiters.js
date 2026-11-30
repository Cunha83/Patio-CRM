'use strict';

/**
 * Pátio CRM — Rate Limiters Dedicados para Rotas Críticas de Autenticação
 */

const rateLimit = require('express-rate-limit');

function shouldSkipAuthRateLimit() {
  return process.env.NODE_ENV === 'test' && process.env.ENFORCE_AUTH_RATE_LIMIT !== 'true';
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  skip: shouldSkipAuthRateLimit,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'rate_limited',
    message: 'Muitas tentativas de login. Aguarde alguns minutos e tente novamente.'
  }
});

const signupLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  skip: shouldSkipAuthRateLimit,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'rate_limited',
    message: 'Muitas tentativas de cadastro a partir deste endereço. Tente novamente mais tarde.'
  }
});

const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skip: shouldSkipAuthRateLimit,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'rate_limited',
    message: 'Limite de solicitações de recuperação de senha atingido. Aguarde 15 minutos.'
  }
});

module.exports = {
  shouldSkipAuthRateLimit,
  loginLimiter,
  signupLimiter,
  passwordResetLimiter
};
