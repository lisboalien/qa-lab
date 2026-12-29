/** Sends JSON and returns the status with the parsed body. A network failure becomes status 0. */
export async function request(method, url, data) {
  try {
    const res = await fetch(url, {
      method,
      headers: data ? { 'Content-Type': 'application/json' } : {},
      body: data ? JSON.stringify(data) : undefined,
    });
    return { ok: res.ok, status: res.status, body: res.status === 204 ? null : await res.json() };
  } catch {
    return { ok: false, status: 0, body: { error: 'The server did not answer. Try again.' } };
  }
}

export function showMessage(element, message) {
  element.textContent = message ?? '';
  element.hidden = !message;
}
