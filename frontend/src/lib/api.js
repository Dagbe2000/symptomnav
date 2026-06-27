const BASE_URL = import.meta.env.VITE_API_URL ?? '';

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      detail = body.detail ?? detail;
    } catch {
      // ignore JSON parse failure
    }
    throw new Error(detail);
  }

  return res.json();
}

export async function fetchClarifyingQuestions(symptoms, language = 'en') {
  return request('/api/clarify', {
    method: 'POST',
    body: JSON.stringify({ symptoms, language }),
  });
}

export async function triageSymptoms(symptoms, language = 'en', answers = null) {
  return request('/api/triage', {
    method: 'POST',
    body: JSON.stringify({ symptoms, language, answers }),
  });
}

export async function syncPendingToServer(cases) {
  return request('/api/sync', {
    method: 'POST',
    body: JSON.stringify({ cases }),
  });
}

export async function fetchServerCases(limit = 50) {
  return request(`/api/cases?limit=${limit}`);
}

export async function checkHealth() {
  return request('/api/health');
}
