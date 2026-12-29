import { showMessage } from './api.js';

export const readTicket = (form) => Object.fromEntries(new FormData(form));

/** Shows the message of each invalid field and clears the others. */
export function showFieldErrors(form, errors = {}) {
  for (const element of form.querySelectorAll('[data-error]')) {
    showMessage(element, errors[element.dataset.error]);
  }
}
