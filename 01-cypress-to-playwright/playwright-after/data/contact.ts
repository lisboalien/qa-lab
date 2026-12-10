export type Subject = 'Customer service' | 'Webmaster' | 'Return' | 'Payments' | 'Warranty' | 'Status of my order';

export interface ContactMessage {
  subject?: Subject;
  message: string;
}

export const validMessage: ContactMessage = {
  subject: 'Warranty',
  message: 'This message was sent by an automated test run, please ignore it. Thank you.',
};

export const tooShortMessage: ContactMessage = { message: 'too short' };

/** The fields the API requires, in alphabetical order. */
export const requiredFields = ['message', 'subject'];

export const serverError = { message: 'Something went wrong' };
