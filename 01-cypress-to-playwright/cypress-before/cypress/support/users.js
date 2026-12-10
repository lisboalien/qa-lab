// A user that does not exist, different on every run.
export const unknownUser = () => ({
  email: `nobody-${crypto.randomUUID()}@example.com`,
  password: crypto.randomUUID(),
});
