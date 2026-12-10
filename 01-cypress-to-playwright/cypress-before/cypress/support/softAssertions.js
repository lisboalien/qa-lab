// Soft assertions: Cypress has none built in, and the plugin for it stopped at Cypress 11.
//
// When a soft assertion fails, the test goes on. All failures are reported together at the end of
// the block, also when the hard assertion fails.
//
//   withSoftAssertions((soft) => {
//     navBar.userMenu.should(soft('be.visible'));
//     cy.wait('@save').should(soft(({ response }) => expect(...)));
//     accountPage.title.should('have.text', 'My account');   // the one hard assertion
//   });
//
// soft('a.chainer', value) is for elements. It retries until the timeout, so use one per chain:
// two on the same chain would share that timeout.
// soft((subject) => ...) is for values that do not change, such as a response. It runs once, because
// Cypress does not retry a .should() that follows cy.wait() or cy.request().

const MARGIN_MS = 1000; // give up just before Cypress does

const MISSING_IS_FINE = ['not.exist', 'have.length'];

const runChainer = (subject, chainer, args) => {
  if (Cypress.dom.isJquery(subject) && subject.length === 0 && !MISSING_IS_FINE.includes(chainer)) {
    throw new Error(`expected '${chainer} ${args.join(' ')}', but the element does not exist: ${subject.selector ?? ''}`);
  }
  const path = chainer.split('.');
  const method = path.pop();
  const assertion = path.reduce((chain, word) => chain[word], expect(subject).to);
  // Reading a property such as `visible` already runs the check; methods need the call.
  const check = assertion[method];
  if (typeof check === 'function') check.apply(assertion, args);
};

export function withSoftAssertions(body) {
  const failures = new Map(); // one entry per soft assertion, however often Cypress retries it

  const soft = (check, ...args) => {
    const id = Symbol();
    const retries = typeof check === 'string';
    let deadline;

    return (subject) => {
      deadline ??= Date.now() + Cypress.config('defaultCommandTimeout') - MARGIN_MS;
      try {
        if (retries) runChainer(subject, check, args);
        else check(subject);
        failures.delete(id);
      } catch (error) {
        if (retries && Date.now() < deadline) throw error; // Cypress tries again
        failures.set(id, error.message);
      }
    };
  };

  const report = () => [...failures.values()].map((message, i) => `\n  ${i + 1}. ${message}`).join('');

  // The hard assertion failed: add what the soft ones found before it.
  cy.on('fail', (error) => {
    if (failures.size > 0) {
      const message = `${error.message}\n\nSoft assertions that also failed:${report()}`;
      error.stack = error.stack?.replace(error.message, message); // the terminal prints the stack
      error.message = message;
    }
    throw error;
  });

  body(soft);

  cy.then(() => {
    if (failures.size === 0) return;
    const message = `${failures.size} soft assertion(s) failed:${report()}`;
    failures.clear(); // reported here, not again by the listener above
    throw new Error(message);
  });
}
