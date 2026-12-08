export interface User {
  id: string;
  email: string;
  passwordHash: string;
  displayName: string | null;
  /** The currency amounts are shown in (users.base_currency). */
  baseCurrency: string;
}

export interface NewUser {
  email: string;
  passwordHash: string;
  displayName?: string;
}
