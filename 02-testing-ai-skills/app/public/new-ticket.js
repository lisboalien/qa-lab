import { request, showMessage } from './api.js';
import { readTicket, showFieldErrors } from './ticket-form.js';

const form = document.getElementById('ticket-form');
const formError = document.getElementById('form-error');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const { ok, body } = await request('POST', '/api/tickets', readTicket(form));
  showFieldErrors(form, body.errors);
  showMessage(formError, body.error);
  if (ok) location.assign(`/tickets/${body.id}`);
});
