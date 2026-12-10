/**
 * Facts the privacy policy and the deletion page need that only the owner can give. Every value in
 * square brackets must be filled in before the app goes to Google Play: Google checks that the
 * developer name matches the store listing and that the contact address works.
 */
export const POLICY = {
  /** The person or company responsible for the data (the "controller"), with country. */
  owner: '[YOUR FULL LEGAL NAME OR COMPANY NAME]',
  /** Where the owner is based, e.g. "North Macedonia". */
  country: '[COUNTRY]',
  /** The developer name exactly as it shows on the Google Play store listing. */
  developerName: '[DEVELOPER NAME ON GOOGLE PLAY]',
  /** Where people send privacy questions and deletion requests. */
  contactEmail: '[CONTACT EMAIL]',
  /** The web address of the app. */
  appUrl: 'https://pennypeak.vercel.app',
  /** Shown at the top of the policy. Change it whenever the policy changes. */
  lastUpdated: '10 December 2026',
} as const;
