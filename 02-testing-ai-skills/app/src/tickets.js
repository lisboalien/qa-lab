export const PRIORITIES = ['Low', 'Medium', 'High'];
export const CATEGORIES = ['Bug', 'Question', 'Feature'];
export const TITLE_MIN_LENGTH = 5;

const SEED = [
  { title: 'Printer on the 3rd floor is offline', priority: 'High', category: 'Bug', description: 'It stopped after the power cut.' },
  { title: 'How do I reset my VPN password?', priority: 'Low', category: 'Question', description: '' },
  { title: 'Export the monthly report as CSV', priority: 'Medium', category: 'Feature', description: 'Finance needs it by the 5th.' },
];

/** Returns one message per invalid field, or an empty object when the ticket is valid. */
export function validateTicket(input) {
  const errors = {};
  if (typeof input?.title !== 'string' || input.title.trim().length < TITLE_MIN_LENGTH) {
    errors.title = `Title must have at least ${TITLE_MIN_LENGTH} characters`;
  }
  if (!PRIORITIES.includes(input?.priority)) errors.priority = 'Choose a priority';
  if (!CATEGORIES.includes(input?.category)) errors.category = 'Choose a category';
  return errors;
}

const toFields = ({ title, priority, category, description }) => ({
  title: title.trim(),
  priority,
  category,
  description: typeof description === 'string' ? description.trim() : '',
});

/** Tickets live in memory: restarting the server brings the seed back. */
export function createTicketStore() {
  const tickets = new Map();
  let nextId = 1;

  const create = (input) => {
    const ticket = { id: nextId++, ...toFields(input) };
    tickets.set(ticket.id, ticket);
    return ticket;
  };
  SEED.forEach(create);

  return {
    list: () => [...tickets.values()],
    get: (id) => tickets.get(id),
    create,
  };
}
