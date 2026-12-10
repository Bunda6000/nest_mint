import { z } from 'zod';

/** Deleting the account asks for the password again, so an open, unattended screen cannot do it. */
export const deleteAccountSchema = z.object({
  password: z
    .string()
    .min(1, 'Enter your password')
    .max(128, 'Password must be at most 128 characters'),
});
export type DeleteAccountData = z.output<typeof deleteAccountSchema>;
