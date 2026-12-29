import { request, showMessage } from './api.js';

const loading = document.getElementById('loading');
const table = document.getElementById('tickets');

const cell = (content) => {
  const td = document.createElement('td');
  td.append(content);
  return td;
};

const row = (ticket) => {
  const link = document.createElement('a');
  link.href = `/tickets/${ticket.id}`;
  link.textContent = ticket.title;
  const tr = document.createElement('tr');
  tr.append(cell(ticket.id), cell(link), cell(ticket.priority), cell(ticket.category));
  return tr;
};

const { ok, body } = await request('GET', '/api/tickets');
if (ok) {
  showMessage(loading, null);
  table.tBodies[0].replaceChildren(...body.map(row));
  table.hidden = body.length === 0;
  document.getElementById('empty').hidden = body.length > 0;
} else {
  showMessage(loading, body.error);
}
