import { CATEGORIES, PRIORITIES } from './tickets.js';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ESCAPES[char]);

const layout = ({ title, body, script, user }) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} · HelpDesk Lite</title>
  <link rel="icon" href="data:,">
  <link rel="stylesheet" href="/public/styles.css">
  ${user ? '<script type="module" src="/public/session.js"></script>' : ''}
  ${script ? `<script type="module" src="/public/${script}"></script>` : ''}
</head>
<body>
  ${user ? header(user) : ''}
  <main>${body}</main>
</body>
</html>`;

const header = (user) => `<header>
    <a class="brand" href="/tickets">HelpDesk Lite</a>
    <span>Signed in as ${escapeHtml(user.name)}</span>
    <button type="button" id="sign-out">Sign out</button>
  </header>`;

const options = (values) => values.map((value) => `<option>${value}</option>`).join('');

const radios = (name, values) => values
  .map((value) => `<label class="choice"><input type="radio" name="${name}" value="${value}"> ${value}</label>`)
  .join('');

const ticketFields = () => `
    <label for="title">Title</label>
    <input id="title" name="title" type="text" aria-describedby="title-error">
    <p class="error" id="title-error" data-error="title" hidden></p>

    <label for="priority">Priority</label>
    <select id="priority" name="priority" aria-describedby="priority-error">
      <option value="">Choose…</option>${options(PRIORITIES)}
    </select>
    <p class="error" id="priority-error" data-error="priority" hidden></p>

    <fieldset aria-describedby="category-error">
      <legend>Category</legend>
      ${radios('category', CATEGORIES)}
    </fieldset>
    <p class="error" id="category-error" data-error="category" hidden></p>

    <label for="description">Description</label>
    <textarea id="description" name="description" rows="4"></textarea>`;

export const signInPage = () => layout({
  title: 'Sign in',
  script: 'sign-in.js',
  body: `
  <h1>Sign in</h1>
  <form id="sign-in-form" novalidate>
    <label for="username">Username</label>
    <input id="username" name="username" type="text" autocomplete="username">
    <label for="password">Password</label>
    <input id="password" name="password" type="password" autocomplete="current-password">
    <p class="error" role="alert" id="sign-in-error" hidden></p>
    <button type="submit">Sign in</button>
  </form>`,
});

export const ticketsPage = (user) => layout({
  title: 'Tickets',
  user,
  script: 'tickets.js',
  body: `
  <div class="page-title">
    <h1>Tickets</h1>
    <a class="button" href="/tickets/new">New ticket</a>
  </div>
  <p id="loading" role="status">Loading tickets…</p>
  <p id="empty" hidden>No tickets yet.</p>
  <table id="tickets" hidden>
    <thead><tr><th scope="col">#</th><th scope="col">Title</th><th scope="col">Priority</th><th scope="col">Category</th></tr></thead>
    <tbody></tbody>
  </table>`,
});

export const newTicketPage = (user) => layout({
  title: 'New ticket',
  user,
  script: 'new-ticket.js',
  body: `
  <h1>New ticket</h1>
  <form id="ticket-form" novalidate>${ticketFields()}
    <p class="error" role="alert" id="form-error" hidden></p>
    <button type="submit">Create ticket</button>
    <a href="/tickets">Cancel</a>
  </form>`,
});

export const ticketPage = (user, ticket) => layout({
  title: `Ticket #${ticket.id}`,
  user,
  body: `
  <p><a href="/tickets">Back to tickets</a></p>
  <h1>#${ticket.id} ${escapeHtml(ticket.title)}</h1>
  <dl>
    <dt>Priority</dt><dd>${escapeHtml(ticket.priority)}</dd>
    <dt>Category</dt><dd>${escapeHtml(ticket.category)}</dd>
    <dt>Description</dt><dd class="description">${escapeHtml(ticket.description || 'No description.')}</dd>
  </dl>`,
});

export const notFoundPage = (user) => layout({
  title: 'Not found',
  user,
  body: '<h1>Page not found</h1><p><a href="/tickets">Go to tickets</a></p>',
});
