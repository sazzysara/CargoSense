import { loginWithCredentials, loginWithProvider } from '../services/authService.js';

export function login(req, res) {
  const { email, password, role } = req.body || {};
  const result = loginWithCredentials({ email, password, role });
  res.json(result);
}

export function ssoLogin(req, res) {
  const { provider } = req.params;
  const result = loginWithProvider(provider);
  res.json(result);
}
