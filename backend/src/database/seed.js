import bcrypt from 'bcrypt';
import { ensureAdminRole, ensureRole } from '../access/account.js';
import { getModels } from '../models/index.js';
import { createLoan } from '../services/loanService.js';

async function ensureAccount(username, password, roleId) {
  const { User } = getModels();
  const existing = await User.findOne({ where: { username } });
  if (!existing) {
    await User.create({
      username,
      passwordHash: await bcrypt.hash(password, 12),
      fullName: username,
      roleId,
      theme: null,
    });
    console.log(`Seeded ${username}`);
    return;
  }
  if (existing.roleId !== roleId) {
    existing.roleId = roleId;
    await existing.save();
    console.log(`Assigned ${username} to role ${roleId}`);
  }
}

const PRODUCTS = [
  { code: 'personal', name: 'Personal', defaultAnnualRate: '18.0000', interestMethod: 'reducing_balance' },
  { code: 'salary', name: 'Salary', defaultAnnualRate: '12.0000', interestMethod: 'reducing_balance' },
  { code: 'auto', name: 'Auto', defaultAnnualRate: '10.0000', interestMethod: 'reducing_balance' },
  { code: 'housing', name: 'Housing', defaultAnnualRate: '7.0000', interestMethod: 'reducing_balance' },
  { code: 'business', name: 'Business', defaultAnnualRate: '15.0000', interestMethod: 'reducing_balance' },
  { code: 'educational', name: 'Educational', defaultAnnualRate: '8.0000', interestMethod: 'reducing_balance' },
  { code: 'emergency', name: 'Emergency', defaultAnnualRate: '24.0000', interestMethod: 'flat' },
];

export async function seed() {
  const { Borrower, LoanProduct, User } = getModels();
  for (const product of PRODUCTS) {
    await LoanProduct.findOrCreate({
      where: { code: product.code },
      defaults: { ...product, penaltyPercent: '0.0000' },
    });
  }
  console.log('Loan products are ready');

  const adminRole = await ensureAdminRole();
  const loanerRole = await ensureRole('loaner', 'Loaner', ['borrowers', 'loans', 'schedule', 'calendar']);
  const collectorRole = await ensureRole('collector', 'Collector', ['borrowers', 'loans', 'payments', 'schedule', 'calendar']);
  console.log('Admin, Loaner, and Collector roles are ready');
  if (process.env.NODE_ENV === 'production') return;

  const empty = await User.count() === 0;
  await ensureAccount('loaner', 'loaner-password-1', loanerRole.id);
  await ensureAccount('collector', 'collector-password-1', collectorRole.id);
  if (!(await User.findOne({ where: { username: 'admin' } }))) {
    await User.create({
      username: 'admin',
      passwordHash: await bcrypt.hash('admin-password-1', 12),
      fullName: 'Admin',
      roleId: adminRole.id,
      theme: null,
    });
    console.log('Seeded admin user "admin"');
  }
  if (!empty) return;

  const passwordHash = await bcrypt.hash('demo-password', 12);
  const user = await User.create({ username: 'demo', passwordHash, fullName: 'Demo', roleId: adminRole.id, theme: null });
  const housing = await LoanProduct.findOne({ where: { code: 'housing' } });
  const borrower = await Borrower.create({
    userId: user.id,
    fullName: 'Sample Borrower',
    phone: '09171234567',
    address: 'Sample Street, Quezon City',
    occupation: 'Employee',
    monthlyIncome: '45000.00',
    monthlyExpenses: '18000.00',
    otherDebtPayments: '5000.00',
  });
  const now = new Date();
  const startDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  await createLoan(user.id, {
    borrowerId: borrower.id,
    productId: housing.id,
    name: 'Sample housing loan',
    principal: '750000.00',
    annualRate: 15,
    termCount: 36,
    frequency: 'monthly',
    interestMethod: 'reducing_balance',
    startDate,
    collateralDescription: 'House and lot',
    collateralValue: '1200000.00',
  });
  console.log('Seeded demo user "demo", a sample borrower, and the sample housing loan');
}
