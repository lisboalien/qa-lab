/** Usernames are fixed; passwords come from the environment and are never committed. */
export function loadUsers(env) {
  if (!env.HELPDESK_AGENT_PASSWORD) {
    throw new Error('Set HELPDESK_AGENT_PASSWORD. Copy .env.example to .env and fill it in.');
  }
  return new Map([['alice', { name: 'Alice Agent', password: env.HELPDESK_AGENT_PASSWORD }]]);
}
