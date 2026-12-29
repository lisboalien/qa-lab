# HelpDesk Lite

A small support desk with no dependencies: sign in, list tickets, open one, create one.

## Run it

Needs Node 22 or later.

```bash
cp .env.example .env     # then choose a password in .env
npm start                # http://localhost:3000
npm test
```

Sign in as `alice` with the password you chose. Tickets live in memory: restart the server to get the
original three back. The list takes 400 ms to load on purpose, so the loading state can be seen.
