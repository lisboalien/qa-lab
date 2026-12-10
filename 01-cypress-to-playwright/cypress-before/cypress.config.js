const { defineConfig } = require('cypress');

const REQUIRED_ENV = ['TOOLSHOP_EMAIL', 'TOOLSHOP_PASSWORD'];

module.exports = defineConfig({
  e2e: {
    baseUrl: 'https://practicesoftwaretesting.com',
    specPattern: 'cypress/e2e/**/*.cy.js',
    supportFile: 'cypress/support/e2e.js',
    defaultCommandTimeout: 10000, // public site: slower than a local app
    video: false,

    // Public settings, readable in the browser: Cypress.expose('apiUrl')
    expose: {
      apiUrl: 'https://api.practicesoftwaretesting.com',
    },

    // Credentials are never in the code. They come from cypress.env.json (git-ignored) or from
    // CYPRESS_TOOLSHOP_EMAIL / CYPRESS_TOOLSHOP_PASSWORD, and tests read them with cy.env().
    setupNodeEvents(on, config) {
      const missing = REQUIRED_ENV.filter((name) => !config.env[name]);
      if (missing.length > 0) {
        throw new Error(
          `Missing ${missing.join(' and ')}. Copy cypress.env.example.json to cypress.env.json and fill it in (see the README).`
        );
      }
      return config;
    },
  },
});
