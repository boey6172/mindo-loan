export const ADMIN_CODE = 'admin';

export const MODULES = [
  {
    key: 'borrowers',
    label: 'Borrowers',
    summary: 'The people list and a person’s record.',
    details: 'Open the borrower list, add a person, and edit personal details and capacity to pay.',
  },
  {
    key: 'loans',
    label: 'Loans',
    summary: 'The loan list, review, and loan page.',
    details: 'Open loans, review a schedule before saving, and create a loan from a borrower.',
  },
  {
    key: 'payments',
    label: 'Payments',
    summary: 'Record, reverse, waive, payoff, and close.',
    details: 'Post a payment, reverse the latest receipt, waive a charge, quote a payoff, and close a loan.',
  },
  {
    key: 'schedule',
    label: 'Schedule',
    summary: 'The list of upcoming due dates.',
    details: 'Open the schedule of installments that are still due.',
  },
  {
    key: 'calendar',
    label: 'Calendar',
    summary: 'Due dates on a month calendar.',
    details: 'Open the calendar and the payments scheduled on a selected day.',
  },
  {
    key: 'appearance',
    label: 'Appearance',
    summary: 'The color settings.',
    details: 'Change the light and dark colors saved on this account.',
  },
  {
    key: 'users',
    label: 'Users',
    summary: 'Create accounts and choose a role.',
    details: 'See accounts, add a username and password, and assign a role.',
  },
  {
    key: 'roles',
    label: 'Roles',
    summary: 'Create roles and choose their areas.',
    details: 'Add a role and turn areas on or off for the screens and actions that role can use.',
  },
];

export const MODULE_KEYS = MODULES.map((area) => area.key);

export function unknownModuleKeys(keys) {
  return keys.filter((key) => !MODULE_KEYS.includes(key));
}
