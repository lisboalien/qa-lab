import { request, showMessage } from './api.js';

const form = document.getElementById('sign-in-form');
const error = document.getElementById('sign-in-error');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  showMessage(error, null);
  const { ok, body } = await request('POST', '/api/session', Object.fromEntries(new FormData(form)));
  if (ok) location.assign('/tickets');
  else showMessage(error, body.error);
});
