import type { Locator, Page } from '@playwright/test';
import type { ContactMessage } from '../data/contact';
import { ROUTES } from '../data/routes';
import { NavBar } from './components/NavBar';

export class ContactPage {
  readonly subjectSelect: Locator;
  readonly messageInput: Locator;
  readonly sendButton: Locator;
  readonly subjectError: Locator;
  readonly messageError: Locator;
  private readonly navBar: NavBar;

  constructor(private readonly page: Page) {
    this.navBar = new NavBar(page);
    this.subjectSelect = page.getByLabel('Subject');
    this.messageInput = page.getByLabel('Message');
    this.sendButton = page.getByRole('button', { name: 'Send', exact: true });
    // Several alerts can be on screen and none has an accessible name.
    this.subjectError = page.getByTestId('subject-error');
    this.messageError = page.getByTestId('message-error');
  }

  /** The result banners: only the success one has a role, so both are found by their text. */
  banner(text: string): Locator {
    return this.page.getByText(text);
  }

  /** For a signed-in customer: the form changes once the session loads, so wait for the user menu. */
  async goto() {
    await this.page.goto(ROUTES.contact);
    await this.navBar.userMenu.waitFor();
  }

  async fillForm({ subject, message }: ContactMessage) {
    if (subject) await this.subjectSelect.selectOption(subject);
    await this.messageInput.fill(message);
  }

  async send() {
    await this.sendButton.click();
  }
}
