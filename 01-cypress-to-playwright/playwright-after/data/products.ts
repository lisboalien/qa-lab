export interface Product {
  id: string;
  name: string;
  price: number;
}

export const search = { term: 'thor hammer', result: 'Thor Hammer' };

export const apiSearch = { term: 'hammer' };

export const cartItem = { name: 'Combination Pliers', quantity: 2 };
