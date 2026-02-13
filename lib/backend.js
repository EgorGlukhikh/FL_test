const BACKEND_BASE_URL = process.env.BACKEND_BASE_URL || 'https://helpfulpeople.ru';

async function safeJson(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function safeText(response) {
  try {
    return await response.text();
  } catch {
    return '';
  }
}

export async function proxyToBackend(pathname, options = {}) {
  const url = `${BACKEND_BASE_URL}${pathname}`;
  const response = await fetch(url, {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
    cache: 'no-store'
  });

  const asJson = await safeJson(response);
  if (asJson !== null) {
    return {
      ok: response.ok,
      status: response.status,
      body: asJson
    };
  }

  const asText = await safeText(response);
  return {
    ok: response.ok,
    status: response.status,
    body: asText ? { raw: asText } : {}
  };
}
