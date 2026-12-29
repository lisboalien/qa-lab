import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createTicketStore, validateTicket } from '../src/tickets.js';

const validTicket = { title: 'Mouse is broken', priority: 'Low', category: 'Bug', description: '' };

describe('validateTicket', () => {
  test('accepts a valid ticket', () => {
    assert.deepEqual(validateTicket(validTicket), {});
  });

  test('does not count surrounding spaces in the title length', () => {
    assert.deepEqual(validateTicket({ ...validTicket, title: '  abcd  ' }), {
      title: 'Title must have at least 5 characters',
    });
  });

  test('reports every invalid field', () => {
    assert.deepEqual(validateTicket({}), {
      title: 'Title must have at least 5 characters',
      priority: 'Choose a priority',
      category: 'Choose a category',
    });
  });
});

describe('createTicketStore', () => {
  test('gives a new ticket the next id', () => {
    const store = createTicketStore();
    const lastId = store.list().at(-1).id;

    assert.equal(store.create(validTicket).id, lastId + 1);
  });

  test('makes a created ticket available by its id', () => {
    const store = createTicketStore();
    const { id } = store.create({ ...validTicket, title: '  Mouse is broken  ' });

    assert.deepEqual(store.get(id), { id, ...validTicket });
  });
});
