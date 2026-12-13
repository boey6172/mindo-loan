export type Palette = {
  dominant: string;
  secondary: string;
  accent: string;
};

export type Theme = {
  mode: 'light' | 'dark';
  light: Palette;
  dark: Palette;
};

export type AccountRole = {
  id: number;
  name: string;
  system: boolean;
  areas: string[];
};

export type User = {
  id: number;
  username: string;
  fullName: string;
  phone: string;
  theme: Theme;
  role: AccountRole | null;
};

export type AccessArea = {
  key: string;
  label: string;
  summary: string;
  details: string;
};

export type AccountRow = {
  id: number;
  username: string;
  fullName: string;
  phone: string;
  roleId: number;
  roleName: string;
};

export type RoleRow = AccountRole & {
  userCount: number;
};

export type Product = {
  id: number;
  code: string;
  name: string;
  defaultAnnualRate: string;
  interestMethod: 'reducing_balance' | 'flat';
  penaltyPercent: string;
};

export type LoanSummary = {
  outstandingPrincipal: string;
  interestDue: string;
  openCharges: string;
  nextDueDate: string | null;
  principalPaid: string;
  progress: number;
};

export type LoanListItem = {
  id: number;
  name: string;
  status: 'ACTIVE' | 'CLOSED';
  productName: string;
  interestMethod: 'reducing_balance' | 'flat';
  annualRate: string;
  principal: string;
  contractualPayment: string;
  frequency: string;
  borrowerId: number;
  borrowerName: string;
  borrowerPhone: string;
  borrowerAddress: string;
  borrowerCapacity: string;
  collateralDescription: string | null;
  collateralValue: string | null;
  summary: LoanSummary;
};

export type BorrowerLoan = {
  id: number;
  name: string;
  status: 'ACTIVE' | 'CLOSED';
  productName: string;
  principal: string;
  collateralDescription: string | null;
  collateralValue: string | null;
};

export type Borrower = {
  id: number;
  fullName: string;
  phone: string;
  email: string;
  address: string;
  birthDate: string | null;
  occupation: string;
  notes: string;
  monthlyIncome: string;
  monthlyExpenses: string;
  otherDebtPayments: string;
  capacityToPay: string;
  loanCount?: number;
  activeLoanCount?: number;
  loans?: BorrowerLoan[];
};

export type LoanPreview = {
  borrower: Borrower;
  name: string;
  productName: string;
  interestMethod: 'reducing_balance' | 'flat';
  annualRate: string;
  principal: string;
  termCount: number;
  frequency: string;
  startDate: string;
  contractualPayment: string;
  totalInterest: string;
  totalRepayment: string;
  collateralDescription: string | null;
  collateralValue: string | null;
  schedule: Array<{
    number: number;
    dueDate: string;
    beginningBalance: string;
    interest: string;
    principal: string;
    payment: string;
    endingBalance: string;
  }>;
};

export type Installment = {
  number: number;
  dueDate: string;
  beginningBalance: string;
  interest: string;
  principal: string;
  payment: string;
  endingBalance: string;
  amountPaid: string;
  status: 'Pending' | 'Paid' | 'Partial' | 'Overdue';
  version: number;
};

export type Allocation = {
  target: string;
  installmentNumber: number | null;
  interest: string;
  principal: string;
  penalty: string;
};

export type Payment = {
  id: number;
  receiptNumber: string;
  amount: string;
  paidOn: string;
  kind: string;
  reversalOf: number | null;
  reversed: boolean;
  allocations: Allocation[];
};

export type Charge = {
  id: number;
  installmentNumber: number | null;
  amount: string;
  paidAmount: string;
  reason: string;
  status: 'open' | 'paid' | 'waived';
};

export type Payoff = {
  quoteDate: string;
  principal: string;
  interest: string;
  charges: string;
  total: string;
};

export type SettlementReport = {
  loanName: string;
  productName: string;
  closedOn: string;
  principal: string;
  annualRate: string;
  interestMethod: string;
  termCount: number;
  frequency: string;
  startDate: string;
  totalPrincipalPaid: string;
  totalInterestPaid: string;
  totalPenaltiesPaid: string;
  outstandingPrincipal: string;
  charges: Array<{ reason: string; amount: string; status: string }>;
  receipts: Array<{ receiptNumber: string; paidOn: string; amount: string; kind: string }>;
};

export type LoanDetail = {
  id: number;
  name: string;
  status: 'ACTIVE' | 'CLOSED';
  closedOn: string | null;
  product: { id: number; code: string; name: string };
  interestMethod: 'reducing_balance' | 'flat';
  annualRate: string;
  principal: string;
  termCount: number;
  frequency: string;
  startDate: string;
  contractualPayment: string;
  penaltyPercent: string;
  borrower: {
    id: number;
    fullName: string;
    phone: string;
    address: string;
    capacityToPay: string;
  } | null;
  collateralDescription: string | null;
  collateralValue: string | null;
  summary: LoanSummary;
  schedule: Installment[];
  supersededCount: number;
  payments: Payment[];
  charges: Charge[];
  closure: SettlementReport | null;
  payoff: Payoff;
};

export type ScheduleItem = {
  loanId: number;
  loanName: string;
  borrowerName: string;
  borrowerPhone: string;
  borrowerAddress: string;
  borrowerCapacity: string;
  installmentNumber: number;
  dueDate: string;
  payment: string;
  amountPaid: string;
  status: Installment['status'];
};
