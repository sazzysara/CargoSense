import crypto from 'node:crypto';
import { DEMO_USERS } from '../data/seedData.js';

export function loginWithCredentials({ email, role }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail) {
    const error = new Error('Email is required');
    error.statusCode = 400;
    throw error;
  }

  const user = DEMO_USERS[normalizedEmail] || {
    id: `u-${crypto.randomBytes(3).toString('hex')}`,
    name: normalizedEmail.split('@')[0],
    email: normalizedEmail,
    role: role || 'fleet_manager',
    avatar: normalizedEmail.slice(0, 2).toUpperCase(),
  };

  return {
    user,
    token: `cs_${crypto.randomBytes(16).toString('hex')}`,
  };
}

export function loginWithProvider(provider) {
  const user =
    provider === 'microsoft'
      ? DEMO_USERS['admin@cargosense.io']
      : DEMO_USERS['fleet@cargosense.io'];

  return {
    user,
    token: `cs_${crypto.randomBytes(16).toString('hex')}`,
  };
}
