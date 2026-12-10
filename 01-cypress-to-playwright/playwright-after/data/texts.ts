/** Texts the app shows. Page objects use them to find elements, specs to check them. */
export const TEXTS = {
  account: { title: 'My account' },
  login: {
    invalidCredentials: 'Invalid email or password',
    emailRequired: 'Email is required',
    passwordRequired: 'Password is required',
  },
  contact: {
    sent: 'Thanks for your message!',
    subjectRequired: 'Subject is required',
    messageTooShort: 'Message must be minimal 50 characters',
  },
  products: {
    none: 'There are no products found.',
    addedToCart: 'Product added to shopping cart',
  },
  api: { unauthorized: 'Unauthorized' },
} as const;
