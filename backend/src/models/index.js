import { DataTypes } from 'sequelize';

const models = {};

export function initModels(sequelize) {
  const User = sequelize.define('User', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    username: { type: DataTypes.STRING(32), allowNull: false, unique: true },
    passwordHash: { type: DataTypes.STRING(255), allowNull: false },
    fullName: { type: DataTypes.STRING(120), allowNull: false },
    phone: { type: DataTypes.STRING(40), allowNull: true },
    roleId: { type: DataTypes.INTEGER, allowNull: false },
    theme: { type: DataTypes.JSONB, allowNull: true },
  }, { tableName: 'users', underscored: true });

  const Role = sequelize.define('Role', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(80), allowNull: false, unique: true },
    code: { type: DataTypes.STRING(40), allowNull: true, unique: true },
    isSystem: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  }, { tableName: 'roles', underscored: true });

  const RoleModule = sequelize.define('RoleModule', {
    roleId: { type: DataTypes.INTEGER, primaryKey: true },
    moduleKey: { type: DataTypes.STRING(40), primaryKey: true },
  }, { tableName: 'role_modules', underscored: true, timestamps: false });

  const LoanProduct = sequelize.define('LoanProduct', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    code: { type: DataTypes.STRING(40), allowNull: false, unique: true },
    name: { type: DataTypes.STRING(80), allowNull: false },
    defaultAnnualRate: { type: DataTypes.DECIMAL(9, 4), allowNull: false },
    interestMethod: { type: DataTypes.STRING(32), allowNull: false },
    penaltyPercent: { type: DataTypes.DECIMAL(9, 4), allowNull: false, defaultValue: 0 },
  }, { tableName: 'loan_products', underscored: true });

  const Borrower = sequelize.define('Borrower', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    fullName: { type: DataTypes.STRING(120), allowNull: false },
    phone: { type: DataTypes.STRING(40), allowNull: true },
    email: { type: DataTypes.STRING(120), allowNull: true },
    address: { type: DataTypes.TEXT, allowNull: true },
    birthDate: { type: DataTypes.DATEONLY, allowNull: true },
    occupation: { type: DataTypes.STRING(80), allowNull: true },
    notes: { type: DataTypes.TEXT, allowNull: true },
    monthlyIncome: { type: DataTypes.DECIMAL(18, 2), allowNull: false, defaultValue: 0 },
    monthlyExpenses: { type: DataTypes.DECIMAL(18, 2), allowNull: false, defaultValue: 0 },
    otherDebtPayments: { type: DataTypes.DECIMAL(18, 2), allowNull: false, defaultValue: 0 },
  }, { tableName: 'borrowers', underscored: true });

  const Loan = sequelize.define('Loan', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    borrowerId: { type: DataTypes.INTEGER, allowNull: false },
    productId: { type: DataTypes.INTEGER, allowNull: false },
    name: { type: DataTypes.STRING(80), allowNull: false },
    collateralDescription: { type: DataTypes.TEXT, allowNull: true },
    collateralValue: { type: DataTypes.DECIMAL(18, 2), allowNull: true },
    interestMethod: { type: DataTypes.STRING(32), allowNull: false },
    annualRate: { type: DataTypes.DECIMAL(9, 4), allowNull: false },
    principal: { type: DataTypes.DECIMAL(18, 2), allowNull: false },
    termCount: { type: DataTypes.INTEGER, allowNull: false },
    frequency: { type: DataTypes.STRING(32), allowNull: false },
    startDate: { type: DataTypes.DATEONLY, allowNull: false },
    contractualPayment: { type: DataTypes.DECIMAL(18, 2), allowNull: false },
    penaltyPercent: { type: DataTypes.DECIMAL(9, 4), allowNull: false, defaultValue: 0 },
    status: { type: DataTypes.STRING(16), allowNull: false, defaultValue: 'ACTIVE' },
    closedOn: { type: DataTypes.DATEONLY, allowNull: true },
  }, { tableName: 'loans', underscored: true });

  const LoanScheduleVersion = sequelize.define('LoanScheduleVersion', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    loanId: { type: DataTypes.INTEGER, allowNull: false },
    version: { type: DataTypes.INTEGER, allowNull: false },
    reason: { type: DataTypes.STRING(40), allowNull: false },
  }, { tableName: 'loan_schedule_versions', underscored: true, updatedAt: false });

  const LoanInstallment = sequelize.define('LoanInstallment', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    loanId: { type: DataTypes.INTEGER, allowNull: false },
    versionId: { type: DataTypes.INTEGER, allowNull: false },
    number: { type: DataTypes.INTEGER, allowNull: false },
    dueDate: { type: DataTypes.DATEONLY, allowNull: false },
    beginningBalance: { type: DataTypes.DECIMAL(18, 2), allowNull: false },
    interest: { type: DataTypes.DECIMAL(18, 2), allowNull: false },
    principal: { type: DataTypes.DECIMAL(18, 2), allowNull: false },
    payment: { type: DataTypes.DECIMAL(18, 2), allowNull: false },
    endingBalance: { type: DataTypes.DECIMAL(18, 2), allowNull: false },
    interestPaid: { type: DataTypes.DECIMAL(18, 2), allowNull: false, defaultValue: 0 },
    principalPaid: { type: DataTypes.DECIMAL(18, 2), allowNull: false, defaultValue: 0 },
    status: { type: DataTypes.STRING(16), allowNull: false },
  }, { tableName: 'loan_installments', underscored: true, updatedAt: false });

  const LoanPayment = sequelize.define('LoanPayment', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    loanId: { type: DataTypes.INTEGER, allowNull: false },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    receiptNumber: { type: DataTypes.STRING(40), allowNull: false, unique: true },
    amount: { type: DataTypes.DECIMAL(18, 2), allowNull: false },
    paidOn: { type: DataTypes.DATEONLY, allowNull: false },
    kind: { type: DataTypes.STRING(32), allowNull: false },
    reversalOf: { type: DataTypes.INTEGER, allowNull: true },
  }, { tableName: 'loan_payments', underscored: true, updatedAt: false });

  const PaymentAllocation = sequelize.define('PaymentAllocation', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    paymentId: { type: DataTypes.INTEGER, allowNull: false },
    installmentId: { type: DataTypes.INTEGER, allowNull: true },
    chargeId: { type: DataTypes.INTEGER, allowNull: true },
    installmentNumber: { type: DataTypes.INTEGER, allowNull: true },
    target: { type: DataTypes.STRING(32), allowNull: false },
    interest: { type: DataTypes.DECIMAL(18, 2), allowNull: false, defaultValue: 0 },
    principal: { type: DataTypes.DECIMAL(18, 2), allowNull: false, defaultValue: 0 },
    penalty: { type: DataTypes.DECIMAL(18, 2), allowNull: false, defaultValue: 0 },
  }, { tableName: 'payment_allocations', underscored: true, timestamps: false });

  const LoanCharge = sequelize.define('LoanCharge', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    loanId: { type: DataTypes.INTEGER, allowNull: false },
    installmentNumber: { type: DataTypes.INTEGER, allowNull: true },
    amount: { type: DataTypes.DECIMAL(18, 2), allowNull: false },
    paidAmount: { type: DataTypes.DECIMAL(18, 2), allowNull: false, defaultValue: 0 },
    reason: { type: DataTypes.STRING(40), allowNull: false },
    status: { type: DataTypes.STRING(16), allowNull: false },
  }, { tableName: 'loan_charges', underscored: true });

  const LoanClosure = sequelize.define('LoanClosure', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    loanId: { type: DataTypes.INTEGER, allowNull: false, unique: true },
    closedOn: { type: DataTypes.DATEONLY, allowNull: false },
    report: { type: DataTypes.JSONB, allowNull: false },
  }, { tableName: 'loan_closures', underscored: true, updatedAt: false });

  const AuditLog = sequelize.define('AuditLog', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    userId: { type: DataTypes.INTEGER, allowNull: true },
    action: { type: DataTypes.STRING(40), allowNull: false },
    entity: { type: DataTypes.STRING(40), allowNull: false },
    entityId: { type: DataTypes.INTEGER, allowNull: true },
    detail: { type: DataTypes.JSONB, allowNull: true },
  }, { tableName: 'audit_logs', underscored: true, updatedAt: false });

  User.belongsTo(Role, { foreignKey: 'roleId' });
  Role.hasMany(User, { foreignKey: 'roleId' });
  Role.hasMany(RoleModule, { foreignKey: 'roleId' });
  RoleModule.belongsTo(Role, { foreignKey: 'roleId' });
  User.hasMany(Loan, { foreignKey: 'userId' });
  Loan.belongsTo(User, { foreignKey: 'userId' });
  User.hasMany(Borrower, { foreignKey: 'userId' });
  Borrower.belongsTo(User, { foreignKey: 'userId' });
  Borrower.hasMany(Loan, { foreignKey: 'borrowerId' });
  Loan.belongsTo(Borrower, { foreignKey: 'borrowerId' });
  LoanProduct.hasMany(Loan, { foreignKey: 'productId' });
  Loan.belongsTo(LoanProduct, { foreignKey: 'productId' });
  Loan.hasMany(LoanScheduleVersion, { foreignKey: 'loanId' });
  LoanScheduleVersion.belongsTo(Loan, { foreignKey: 'loanId' });
  LoanScheduleVersion.hasMany(LoanInstallment, { foreignKey: 'versionId' });
  LoanInstallment.belongsTo(LoanScheduleVersion, { foreignKey: 'versionId' });
  Loan.hasMany(LoanInstallment, { foreignKey: 'loanId' });
  Loan.hasMany(LoanPayment, { foreignKey: 'loanId' });
  LoanPayment.belongsTo(Loan, { foreignKey: 'loanId' });
  LoanPayment.hasMany(PaymentAllocation, { foreignKey: 'paymentId' });
  PaymentAllocation.belongsTo(LoanPayment, { foreignKey: 'paymentId' });
  Loan.hasMany(LoanCharge, { foreignKey: 'loanId' });
  Loan.hasOne(LoanClosure, { foreignKey: 'loanId' });

  Object.assign(models, {
    User,
    Role,
    RoleModule,
    Borrower,
    LoanProduct,
    Loan,
    LoanScheduleVersion,
    LoanInstallment,
    LoanPayment,
    PaymentAllocation,
    LoanCharge,
    LoanClosure,
    AuditLog,
  });
  return models;
}

export function getModels() {
  if (!models.User) throw new Error('Models are not initialized.');
  return models;
}
