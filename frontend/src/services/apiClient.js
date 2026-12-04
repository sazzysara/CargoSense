const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      if (body?.error) message = body.error;
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(message);
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return response.json();
  }
  return response.text();
}

export const apiClient = {
  login: (payload) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  ssoLogin: (provider) =>
    request(`/auth/sso/${provider}`, {
      method: 'POST',
    }),

  getFleetState: () => request('/fleet/state'),

  subscribeTelemetry: (onData, onError) => {
    const source = new EventSource(`${API_BASE}/fleet/stream`);
    source.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        onData(parsed);
      } catch {
        // ignore malformed chunk
      }
    };
    source.onerror = (err) => {
      onError?.(err);
    };
    return () => source.close();
  },

  acknowledgeAlert: (id) =>
    request(`/fleet/alerts/${encodeURIComponent(id)}/ack`, {
      method: 'POST',
    }),

  clearAlerts: () =>
    request('/fleet/alerts', {
      method: 'DELETE',
    }),

  getPallets: () => request('/warehouse/pallets'),

  suggestPalletPosition: (weight) =>
    request('/warehouse/suggest', {
      method: 'POST',
      body: JSON.stringify({ weight }),
    }),

  addPallet: (payload) =>
    request('/warehouse/pallets', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deletePallet: (id) =>
    request(`/warehouse/pallets/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  runAiAnalysis: (vehicleId) =>
    request('/ai/analyze', {
      method: 'POST',
      body: JSON.stringify({ vehicleId }),
    }),

  sendAiChat: (question, vehicleId) =>
    request('/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ question, vehicleId }),
    }),

  getAnalytics: (period) => request(`/analytics?period=${encodeURIComponent(period)}`),

  getMaintenance: () => request('/maintenance'),

  downloadReportCsv: (type) => request(`/reports/${encodeURIComponent(type)}`),

  getSettings: () => request('/settings'),

  saveSettings: (payload) =>
    request('/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getLatestSensors: () => request('/sensors/latest'),

  getEsp32Data: () => request('/esp32/data'),

  getDeviceConfig: () => request('/config/device'),

  updateDeviceConfig: (payload) =>
    request('/config/device', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  pollEsp32Now: () =>
    request('/sensors/poll', {
      method: 'POST',
    }),
};
