import { createApp } from './app.js';
import { loadUsers } from './users.js';

const port = Number(process.env.PORT || 3000);

createApp({ users: loadUsers(process.env) }).listen(port, '127.0.0.1', () => {
  console.log(`HelpDesk Lite is running on http://localhost:${port}`);
});
