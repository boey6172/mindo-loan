# Philippine Multi-Type Loan Management System

## Product Plan and Agent Implementation Brief

**Document purpose:** Use this document as the source of truth for an AI
coding agent or development team building a configurable, end-to-end
Loan Management System (LMS) for Philippine lending operations.

**Working principle:** Build one configurable loan platform with
reusable financial engines. Do not hardcode separate workflows or
formulas for each loan type.

------------------------------------------------------------------------

# 1. Project Objective

Build a secure, auditable, web-based Loan Management System that manages
the complete lifecycle of loans:

1.  Borrower registration and document collection
2.  Loan product configuration
3.  Loan application
4.  Credit evaluation
5.  Approval and authorization
6.  Loan account creation
7.  Loan release / disbursement
8.  Amortization schedule generation
9.  Payment collection and allocation
10. Penalties, overdue monitoring, and collections
11. Restructuring, refinancing, and early settlement
12. Loan closure and certificate of full payment
13. Accounting entries and management reports

The system must support different loan products, interest calculation
methods, payment frequencies, fees, penalties, and repayment rules
through configuration.

## 1.1 Success criteria

The system is successful when it can:

-   Create and configure multiple loan products without code changes.
-   Process an application through evaluation and approval.
-   Release an approved loan and preserve the approved terms.
-   Generate a reproducible amortization schedule.
-   Post full, partial, advance, and overpayments correctly.
-   Calculate payoff amounts and close loans only after financial
    verification.
-   Produce an auditable borrower ledger and transaction history.
-   Generate balanced accounting entries for configured financial
    events.
-   Restrict users by role, branch, company, and transaction authority.
-   Preserve historical schedules and posted transactions.

------------------------------------------------------------------------

# 2. Product Scope

## 2.1 Initial loan products

The product configuration must be flexible enough to support:

-   Personal loans
-   Business loans
-   Salary loans
-   Emergency loans
-   Microfinance loans
-   Motorcycle loans
-   Car loans
-   Housing / real estate loans
-   Agricultural loans
-   Educational loans

For the first release, prioritize personal, business, salary, emergency,
and microfinance loans. Other products should be configurable later
without redesigning the core engine.

## 2.2 Business operating models

Design the architecture so it can support one or more of these operating
models:

-   Private lending company
-   Cooperative lending operation
-   In-house employee or company loans
-   Multi-company lending SaaS

Do not assume that all models have identical legal, accounting,
approval, or reporting requirements. Keep company-level policies
configurable and segregated.

## 2.3 MVP scope

The first usable release should include:

-   User and role management
-   Branch and company setup
-   Borrower registration
-   Loan product setup
-   Loan application and document upload
-   Credit evaluation
-   Multi-level approval
-   Loan account creation and release
-   Flat-rate and declining-balance interest
-   Monthly and weekly amortization
-   Payment posting and allocation
-   Partial and advance payments
-   Late-payment penalties
-   Early settlement quotation
-   Loan closure
-   Certificate of full payment
-   Basic accounting and financial reports
-   Audit logs

Defer borrower mobile apps, payment gateway automation, AI credit
scoring, and advanced collection optimization until the core financial
workflows are proven.

------------------------------------------------------------------------

# 3. Core Loan Lifecycle

Implement the lifecycle as controlled state transitions. Every
transition must validate permissions, required data, and business rules.

  -------------------------------------------------------------------------
  Stage                   Suggested status          Required behavior
  ----------------------- ------------------------- -----------------------
  Borrower registration   `ACTIVE`                  Create borrower profile
                                                    and verify required
                                                    fields

  Application draft       `DRAFT`                   Save an incomplete
                                                    application

  Submitted               `SUBMITTED`               Lock submitted
                                                    application version for
                                                    evaluation

  Evaluation              `UNDER_EVALUATION`        Record assessment and
                                                    supporting evidence

  Approval                `APPROVED` / `REJECTED`   Record approver,
                                                    decision, timestamp,
                                                    and conditions

  Ready for release       `FOR_RELEASE`             Confirm contract and
                                                    disclosure requirements

  Released                `ACTIVE`                  Record disbursement and
                                                    activate repayment
                                                    schedule

  Repayment               `ACTIVE` / `PAST_DUE`     Post payments and
                                                    update account position

  Restructuring           `RESTRUCTURING_PENDING`   Preserve old schedule
                                                    and require approval

  Settlement              `SETTLEMENT_PENDING`      Calculate final payoff
                                                    and reconcile funds

  Closed                  `CLOSED`                  Verify zero balance and
                                                    approve closure

  Other terminal states   `CANCELLED`,              Apply distinct approval
                          `WRITTEN_OFF`,            and accounting
                          `FORECLOSED`              treatment
  -------------------------------------------------------------------------

A loan application must not become an active loan until release is
confirmed. An approved but unreleased application is not a disbursed
loan.

## 3.1 Borrower registration

Capture only information necessary for the lending purpose and
applicable legal requirements.

Suggested data:

-   Borrower number
-   Full legal name
-   Date of birth, where required
-   Residential and mailing address
-   Contact information
-   Government ID type and reference
-   Employment or business details
-   Income and declared obligations
-   Co-maker / guarantor details, when applicable
-   Supporting documents
-   Privacy notice version and consent records, where consent is the
    applicable legal basis
-   Verification status and verification history

A borrower may have multiple applications and multiple loan accounts. Do
not duplicate the borrower profile for every loan.

## 3.2 Loan application

The application flow must:

1.  Select an existing borrower or register a new borrower.
2.  Select a loan product and product version.
3.  Capture requested amount, term, frequency, and requested start date.
4.  Collect product-specific information and documents.
5.  Display an estimate, clearly marked as non-final.
6.  Submit the application for evaluation.
7.  Preserve submitted application data and subsequent revisions.

Generate a unique application number.

## 3.3 Credit evaluation

Allow authorized evaluators to record:

-   Income and expense assessment
-   Existing obligations
-   Repayment capacity
-   Employment or business verification
-   Credit history checks, where lawful and available
-   Collateral valuation, if applicable
-   Risk assessment and recommendation
-   Conditions or additional requirements

Do not treat automated scores as final approval. Store the inputs, rules
version, result, and human review where scoring is used.

## 3.4 Approval workflow

Support configurable approval chains based on:

-   Company and branch
-   Loan product
-   Loan amount
-   Risk level
-   Approver authority limit
-   Required number of approvals

Record every approval, rejection, return-for-completion, override, and
condition.

Enforce segregation of duties. A user must not approve or release a
transaction when their permissions or company policy prohibit it. Avoid
self-approval for sensitive transactions.

## 3.5 Loan creation and release

After approval:

-   Create a unique loan account number.
-   Snapshot the approved product rules and loan terms.
-   Generate the final amortization schedule.
-   Generate applicable contract and disclosure documents.
-   Record gross principal, deductions, net proceeds, payee, release
    method, date, and reference.
-   Require authorized release confirmation.
-   Activate the loan only when the release event is successfully
    posted.

Never silently alter approved terms. Amendments must be versioned,
approved, and auditable.

------------------------------------------------------------------------

# 4. Loan Product Configuration

Build an administration module where authorized users can create and
version loan products.

Each product should define:

-   Product code and name
-   Description and loan category
-   Minimum and maximum principal
-   Minimum and maximum term
-   Permitted payment frequencies
-   Interest calculation method
-   Nominal rate and rate period
-   Fees and deductions
-   Penalty method and limits
-   Grace-period rules
-   Due-date and holiday rules
-   Payment allocation priority
-   Advance-payment treatment
-   Early settlement treatment
-   Collateral and guarantor requirements
-   Required documents
-   Approval workflow
-   Accounting mapping
-   Applicable disclosure templates
-   Effective date and expiration date
-   Active/inactive status

## 4.1 Product versioning

Never change the rules used by an existing loan merely because an
administrator edits a product.

Every application and loan must retain the exact product version and
rule snapshot used at the relevant point in time. New product versions
apply only to future transactions unless a formally approved amendment
says otherwise.

------------------------------------------------------------------------

# 5. Financial Calculation Engine

The calculation engine is a critical, independently testable domain
module. It must not depend on frontend calculations.

Use decimal arithmetic and database `NUMERIC` types. Do not use binary
floating-point types for money.

## 5.1 Interest methods

Design for the following methods, but implement and test MVP methods
first:

1.  Flat rate on original principal
2.  Add-on interest
3.  Declining / diminishing balance
4.  Daily interest on outstanding principal
5.  Interest-only with balloon principal
6.  Custom contractual schedule

Do not assume that "flat," "add-on," "fixed installment," and "declining
balance" are interchangeable. Model interest method, installment method,
rate basis, and payment frequency as separate concepts.

For each loan, store: - Principal - Rate - Rate period - Day-count
convention, if applicable - Interest method - Installment method -
Payment frequency - Term and number of installments - First due date -
Disbursement date - Rounding policy - Payment allocation policy - Early
settlement policy

## 5.2 Amortization schedule

Generate and persist a schedule containing, at minimum:

-   Schedule version
-   Installment number
-   Due date
-   Opening principal balance
-   Scheduled principal
-   Scheduled interest
-   Fees due, if applicable
-   Total scheduled installment
-   Closing principal balance
-   Amount paid
-   Remaining amount due
-   Installment status

Support: - Daily, weekly, semi-monthly, and monthly frequencies where
enabled - Irregular first or final periods where contractually allowed -
Holidays and non-working-day rules - Grace periods - Partial payments -
Advance payments - Overpayments - Early full settlement - Restructuring
and refinancing - Schedule version history

Use deterministic calculations: the same loan terms, dates, rules, and
engine version must produce the same schedule.

## 5.3 Rounding and date rules

-   Define currency precision and rounding mode centrally.
-   Calculate at sufficient internal precision and round according to
    the documented policy.
-   Reconcile rounding differences in the final installment where
    appropriate.
-   Define timezone and business-date rules.
-   Define how month-end dates are handled.
-   Define whether a due date falling on a holiday moves earlier or
    later.
-   Do not assume all products use the same day-count convention.

## 5.4 Calculation examples

Use illustrative test cases, not hardcoded production defaults.

Example flat-rate loan: - Principal: PHP 50,000 - Rate: 2% per month -
Term: 12 months - Interest: PHP 50,000 × 2% × 12 = PHP 12,000 - Total
scheduled repayment: PHP 62,000 - Equal installment before rounding
adjustment: PHP 62,000 / 12

The engine must also calculate the effective cost and required
disclosures using the applicable regulatory methodology. Do not
represent a nominal monthly rate as an effective annual rate.

------------------------------------------------------------------------

# 6. Payments and Collections

## 6.1 Payment channels

Support recording payments through:

-   Cash
-   Bank deposit
-   Bank transfer
-   GCash
-   Maya
-   Payroll deduction
-   Other configurable channels

Payment gateway integration is a later phase. Initially, manual payment
recording must still capture a verifiable reference and reconciliation
details.

## 6.2 Payment posting

Every payment must record:

-   Payment ID and unique receipt/reference number
-   Loan account
-   Borrower
-   Payment date and business date
-   Amount and currency
-   Payment method
-   External reference, if any
-   Receiving cashier/user
-   Branch and cash/bank account
-   Allocation breakdown
-   Status: pending, posted, reversed, or failed
-   Supporting evidence, where applicable

Posting a payment must be atomic. The payment, allocations, installment
updates, loan balance changes, and accounting entries must either all
succeed or all fail.

## 6.3 Payment allocation

Make allocation policy configurable by product and contract. A possible
configurable sequence is:

1.  Applicable fees and charges
2.  Penalties
3.  Accrued interest
4.  Principal

This is not a universal legal rule. The actual sequence must follow the
contract and applicable requirements.

Support: - Exact installment payment - Partial installment payment -
Multiple installments paid together - Advance payment - Overpayment -
Unapplied cash / suspense - Refund - Reversal with reason and
authorization

Never delete a posted payment. Reverse it using a separate, linked
reversal transaction and preserve the original record.

## 6.4 Collection management

Include: - Upcoming due list - Due-today list - Past-due accounts -
Aging buckets - Collector assignments - Contact and collection activity
logs - Promise-to-pay records - Follow-up dates - Collection outcomes -
Dispute and complaint flags

Use lawful, approved contact practices. Do not expose borrower
information to unauthorized parties or use abusive collection workflows.

------------------------------------------------------------------------

# 7. Early Settlement, Restructuring, and Loan Closure

## 7.1 Early settlement quotation

Create a payoff quotation service that calculates the amount due as of a
specified settlement date, using the contract and applicable rules.

The quotation should itemize: - Outstanding principal - Accrued
interest - Applicable fees - Applicable penalties - Rebates or unearned
charges, if required - Approved adjustments - Total settlement amount -
Quote expiry date - Calculation method and rule version

A quote is not a payment and must not close the loan.

## 7.2 Restructuring and refinancing

-   Require an application or authorized request.
-   Record the reason and supporting documents.
-   Preserve the original loan and schedule history.
-   Create a new schedule version or linked replacement loan, according
    to policy.
-   Record approvals and effective date.
-   Generate accounting entries for the approved treatment.
-   Keep the relationship between old and new loan accounts.

Do not overwrite the original amortization schedule or payment history.

## 7.3 Loan closure

A loan may be closed only after: - Principal outstanding is zero. -
Interest outstanding is zero. - Applicable fees and penalties are
settled or formally waived. - Payments and reversals are reconciled. -
No pending payment or adjustment remains. - Collateral release
requirements are completed, if applicable. - Required closure review and
approval are completed.

Closure workflow: 1. Request settlement or closure. 2. Calculate final
payoff. 3. Receive and post final payment or approved adjustment. 4.
Reconcile the account. 5. Verify all balances. 6. Obtain closure
approval. 7. Mark loan `CLOSED`. 8. Generate certificate of full payment
and final statement. 9. Preserve the complete loan history.

Other statuses such as cancelled before release, written off,
refinanced, and foreclosed must not be treated as equivalent to fully
paid.

------------------------------------------------------------------------

# 8. Accounting and Financial Controls

Build accounting integration as a separate module driven by posted
business events.

## 8.1 Accounting capabilities

-   Chart of accounts
-   Journal entries
-   General ledger
-   Cash receipts journal
-   Cash disbursement journal
-   Trial balance
-   Interest income reporting
-   Fee income reporting
-   Cash and bank reconciliation
-   Branch-level reporting
-   Period closing controls

## 8.2 Accounting design

Map each financial event to configurable accounting rules, including: -
Loan disbursement - Payment collection - Interest accrual, where
applicable - Fees and charges - Penalty assessment and collection -
Refund - Payment reversal - Loan restructuring - Write-off - Recovery
after write-off - Loan closure

Every posted journal entry must balance: total debits equal total
credits.

Do not hardcode a single accounting treatment for all lending entities.
The accounting policy and applicable reporting framework must be
confirmed by the organization's accountant.

Use an immutable or append-only posting model for posted accounting
records. Corrections should be made through reversal and replacement
entries, not silent edits.

------------------------------------------------------------------------

# 9. Database Design

Use PostgreSQL. Use Sequelize migrations or another controlled migration
framework. Define foreign keys, unique constraints, indexes, and
transaction boundaries.

## 9.1 Core tables

### Organization and access

-   `companies`
-   `branches`
-   `users`
-   `roles`
-   `permissions`
-   `role_permissions`
-   `user_roles`
-   `user_branch_access`
-   `approval_limits`

### Borrowers

-   `borrowers`
-   `borrower_addresses`
-   `borrower_contacts`
-   `borrower_employments`
-   `borrower_documents`
-   `co_makers`
-   `guarantors`
-   `borrower_consents`

### Loan products and applications

-   `loan_products`
-   `loan_product_versions`
-   `loan_product_rules`
-   `loan_product_fees`
-   `loan_product_penalty_rules`
-   `loan_applications`
-   `loan_application_documents`
-   `loan_evaluations`
-   `loan_approvals`

### Loan accounts

-   `loans`
-   `loan_terms_snapshots`
-   `loan_releases`
-   `loan_schedules`
-   `loan_installments`
-   `loan_charges`
-   `loan_penalties`
-   `loan_adjustments`
-   `loan_restructurings`
-   `loan_closures`
-   `collaterals`

### Payments and receipts

-   `loan_payments`
-   `payment_allocations`
-   `payment_reversals`
-   `receipts`
-   `cash_sessions`
-   `cash_reconciliations`

### Accounting and audit

-   `chart_of_accounts`
-   `accounting_rules`
-   `journal_entries`
-   `journal_entry_lines`
-   `accounting_periods`
-   `audit_logs`
-   `document_templates`
-   `notifications`

## 9.2 Key relationships

-   One borrower can have many applications.
-   One application can result in zero or one loan account.
-   One product has many product versions.
-   Each loan references a specific product version and a terms
    snapshot.
-   One loan has many schedule versions.
-   One schedule version has many installments.
-   One loan has many payments.
-   One payment has many allocation lines.
-   Payment allocations may be linked to installments, charges,
    interest, or principal.
-   One loan may have restructuring records and one final closure
    record.
-   Posted financial events may create one or more journal entries.

## 9.3 Database rules

-   Use `NUMERIC(18,2)` or a more precise suitable decimal type for
    monetary values.
-   Never use `FLOAT` or `DOUBLE PRECISION` for money.
-   Use unique constraints for account numbers, application numbers,
    receipt numbers, and external payment references where applicable.
-   Use database transactions for posting financial events.
-   Never hard-delete posted financial transactions.
-   Preserve schedule and product versions.
-   Include `company_id` and `branch_id` where appropriate.
-   Enforce tenant and branch isolation at the service and database
    access layers.
-   Index common lookup fields such as borrower number, loan account
    number, status, due date, and branch.
-   Use created/updated timestamps and actor IDs.
-   Store dates and timestamps consistently; define the business
    timezone explicitly.

------------------------------------------------------------------------

# 10. Recommended Technology Stack

Use the following stack unless the project owner explicitly changes it:

## Frontend

-   React
-   Material UI
-   React Router
-   Axios or a typed API client
-   Form validation library
-   Query/cache management library
-   Charting library for dashboards

## Backend

-   Node.js
-   Express.js
-   Sequelize ORM
-   PostgreSQL
-   Request validation
-   Centralized error handling
-   Authentication and role-based authorization
-   Background job processing for reminders and scheduled tasks

## Supporting services

-   Secure file storage for borrower documents
-   PDF generation for contracts, disclosures, receipts, and statements
-   Email/SMS provider integration
-   Centralized application logging
-   Automated database backups
-   Monitoring and alerting

Do not store uploaded documents in a publicly accessible folder. Use
private storage, authorization checks, file-type validation, size
limits, malware scanning where available, and expiring access links.

------------------------------------------------------------------------

# 11. Suggested Backend Structure

``` text
backend/
  src/
    config/
    database/
    migrations/
    models/
    middleware/
    modules/
      auth/
      companies/
      branches/
      users/
      borrowers/
      documents/
      loan-products/
      applications/
      evaluations/
      approvals/
      loans/
      loan-engine/
      amortization/
      releases/
      payments/
      collections/
      penalties/
      settlements/
      restructuring/
      closures/
      accounting/
      reports/
      notifications/
      audit/
    services/
    jobs/
    utils/
    app.js
  tests/
  uploads/              # private storage only; not public static
  server.js
```

Each module should separate: - Routes - Controllers - Services /
business logic - Validation schemas - Models and associations - Tests

Keep financial calculations in domain services, not route handlers or
React components.

------------------------------------------------------------------------

# 12. Suggested Frontend Modules and Screens

## Main navigation

1.  Dashboard
2.  Borrowers
3.  Loan Products
4.  Loan Applications
5.  Credit Evaluation
6.  Approvals
7.  Loan Accounts
8.  Loan Releases
9.  Amortization Schedules
10. Payments
11. Collections
12. Settlements and Closures
13. Accounting
14. Reports
15. User and Role Management
16. Company and Branch Settings
17. Audit Logs
18. System Settings

## Important screens

### Borrower profile

-   Personal and contact details
-   Employment and income
-   Documents
-   Applications
-   Active and historical loans
-   Payment history
-   Notes and collection history
-   Consent and verification history

### Loan application detail

-   Application information
-   Requested terms
-   Product rules
-   Document checklist
-   Evaluation
-   Approval timeline
-   Activity history

### Loan account detail

-   Loan summary
-   Principal and outstanding balance
-   Interest and charges
-   Amortization schedule
-   Payment history
-   Ledger
-   Documents
-   Collection activities
-   Restructuring history
-   Settlement quotation
-   Closure information

### Payment screen

-   Search loan account
-   Display current balance and due installments
-   Enter payment date, amount, and method
-   Show proposed allocation before posting
-   Confirm and post
-   Generate receipt
-   Display posting result

### Loan closure screen

-   Display payoff calculation
-   Show all unpaid components
-   Verify final payment
-   Check unresolved transactions
-   Submit for closure approval
-   Generate certificate and final statement

------------------------------------------------------------------------

# 13. Roles and Permissions

Provide configurable role-based access control.

Suggested roles:

  Role                   Typical access
  ---------------------- --------------------------------------------
  Super Administrator    Full system and organization setup
  System Administrator   Technical and system configuration
  Branch Manager         Branch operations and authorized approvals
  Loan Officer           Borrowers and applications
  Credit Evaluator       Credit assessment
  Approver               Loan decisions within authority
  Cashier                Payment collection and receipts
  Collector              Assigned collection accounts
  Accountant             Accounting and financial reports
  Auditor                Read-only audit and transaction review
  Borrower               Own account portal, if enabled

Permissions must be action-based, for example: - `borrower.view` -
`borrower.create` - `loan.apply` - `loan.evaluate` - `loan.approve` -
`loan.release` - `payment.post` - `payment.reverse` -
`loan.restructure` - `loan.close` - `accounting.post` - `report.export`

Enforce permissions on the backend. Hiding a frontend button is not
authorization.

------------------------------------------------------------------------

# 14. API Design

Use REST APIs with consistent response formats, validation, pagination,
filtering, and authorization.

Suggested endpoint groups:

  -----------------------------------------------------------------------------------
  Area                                Example endpoints
  ----------------------------------- -----------------------------------------------
  Authentication                      `POST /api/auth/login`,
                                      `POST /api/auth/logout`, `GET /api/auth/me`

  Borrowers                           `GET/POST /api/borrowers`,
                                      `GET/PATCH /api/borrowers/:id`

  Products                            `GET/POST /api/loan-products`,
                                      `POST /api/loan-products/:id/versions`

  Applications                        `GET/POST /api/loan-applications`,
                                      `GET /api/loan-applications/:id`

  Evaluation                          `POST /api/loan-applications/:id/evaluations`

  Approval                            `POST /api/loan-applications/:id/decisions`

  Loan accounts                       `GET /api/loans`, `GET /api/loans/:id`

  Computation                         `POST /api/loan-calculations/preview`

  Amortization                        `GET /api/loans/:id/schedules`

  Release                             `POST /api/loans/:id/releases`

  Payments                            `POST /api/loans/:id/payments`,
                                      `POST /api/payments/:id/reversals`

  Collections                         `GET /api/collections/overdue`,
                                      `POST /api/collections/activities`

  Settlement                          `POST /api/loans/:id/settlement-quotes`

  Restructuring                       `POST /api/loans/:id/restructurings`

  Closure                             `POST /api/loans/:id/closure-requests`,
                                      `POST /api/loans/:id/close`

  Accounting                          `GET /api/accounting/journals`,
                                      `POST /api/accounting/periods/:id/close`

  Reports                             `GET /api/reports/portfolio`,
                                      `GET /api/reports/collections`

  Audit                               `GET /api/audit-logs`
  -----------------------------------------------------------------------------------

These are proposed routes, not permission to implement unsafe direct
status updates. Use explicit business actions and state-transition
services.

For every write endpoint: - Validate the request. - Check authentication
and authorization. - Check company and branch access. - Check current
record state. - Use database transactions where needed. - Record actor
and audit event. - Return a clear result and stable error code.

Use idempotency keys for operations such as payment posting and loan
release to prevent duplicate financial transactions on retries.

------------------------------------------------------------------------

# 15. Reports and Dashboard

## Dashboard indicators

-   Total active loan accounts
-   Total principal outstanding
-   Disbursements for the selected period
-   Collections for the selected period
-   Past-due accounts
-   Portfolio at Risk (PAR)
-   Upcoming maturities
-   Closed loans
-   Branch performance

## Reports

1.  Loan application register
2.  Approved loan register
3.  Loan disbursement report
4.  Borrower statement / ledger
5.  Amortization schedule
6.  Daily collection report
7.  Monthly collection report
8.  Outstanding principal report
9.  Interest and fee income report
10. Past-due and aging report
11. Penalty report
12. Maturity report
13. Fully paid loan report
14. Restructured loan report
15. Written-off loan report
16. Cashier reconciliation
17. General ledger
18. Trial balance
19. Portfolio at Risk report

All reports must support applicable filters such as company, branch,
product, date range, loan status, and collector. Exported reports must
respect the user's permissions.

------------------------------------------------------------------------

# 16. Philippine Compliance and Privacy Requirements

Treat compliance as a design requirement, not a final checklist.

Review applicability and current versions of: - Republic Act No. 9474 --
Lending Company Regulation Act - Republic Act No. 8556 -- Financing
Company Act - Republic Act No. 3765 -- Truth in Lending Act - Republic
Act No. 10173 -- Data Privacy Act of 2012 - Republic Act No. 11765 --
Financial Products and Services Consumer Protection Act - Relevant SEC
rules and circulars - Relevant BSP rules, where the regulated entity and
activity fall within BSP jurisdiction - National Privacy Commission
issuances - Applicable accounting and financial reporting standards

The system must be configurable to support: - Clear disclosure of rates,
finance charges, fees, and total repayment - Required borrower documents
and contract records - Privacy notices and appropriate lawful basis for
processing - Consent records where consent is required - Data
minimization and retention policies - Role-based access and secure
document handling - Borrower requests and complaints - Secure audit
trails - Lawful and fair collection practices - Required regulatory
reports and document retention

Do not assume one regulatory framework applies to every business model.
Before production, have Philippine legal and compliance professionals
confirm the entity's licensing, product terms, disclosures, collections
practices, privacy controls, and reporting obligations.

The application must not claim that using the software makes an
unlicensed lending operation compliant.

------------------------------------------------------------------------

# 17. Security and Reliability

Implement: - Secure password hashing - Strong authentication and session
expiry - Optional multi-factor authentication - Role- and branch-based
authorization - Backend validation - Rate limiting - CSRF protection
where applicable - Secure HTTP headers - Private document storage -
Encryption in transit and appropriate encryption at rest - Secrets
stored outside source code - Audit logs for sensitive actions - Database
backups and restore testing - Error monitoring - Dependency and
vulnerability checks - Session and device management - Data export
controls

Never log passwords, authentication tokens, full government ID values,
or unnecessary sensitive borrower information.

------------------------------------------------------------------------

# 18. Development Roadmap

Use the following sequence. Do not skip financial-engine tests or build
later workflows on unverified calculations.

  ------------------------------------------------------------------------
  Phase                 Scope                          Indicative duration
  --------------------- --------------------- ----------------------------
  1\. Foundation        Database,                                  2 weeks
                        authentication,       
                        roles, companies,     
                        branches, borrowers,  
                        products              

  2\. Origination       Applications,                           2--3 weeks
                        documents,            
                        evaluation, approval, 
                        loan creation and     
                        release               

  3\. Financial engine  Interest,                               2--3 weeks
                        amortization, date    
                        rules, fees,          
                        penalties, settlement 
                        calculations          

  4\. Payments and      Posting, allocation,                    2--3 weeks
  collections           receipts, reversals,  
                        overdue and           
                        collection activities 

  5\. Closure and       Settlement, closure,                    2--3 weeks
  accounting            certificates, journal 
                        entries and           
                        reconciliation        

  6\. Reports and       Reports, security                          2 weeks
  deployment            testing, UAT,         
                        deployment, backup    
                        and monitoring        
  ------------------------------------------------------------------------

These are planning estimates, not delivery commitments. Actual effort
depends on team size, selected business model, integration requirements,
and regulatory review.

------------------------------------------------------------------------

# 19. Testing Strategy and Acceptance Criteria

Financial correctness is a release blocker.

## 19.1 Unit tests

Test: - Flat-rate calculations - Declining-balance calculations - Daily
interest - Payment frequency and date generation - Month-end dates -
Holiday adjustments - Rounding - Final installment adjustments - Partial
payment allocation - Advance payment handling - Overpayment handling -
Penalty computation - Early settlement - Restructuring - Closure balance
verification

## 19.2 Integration tests

Test complete workflows: 1. Register borrower → apply → evaluate →
approve → release. 2. Release loan → generate schedule → collect
installment. 3. Record partial payment → verify remaining installment
balance. 4. Record advance payment → verify future schedule treatment.
5. Reverse a payment → verify balances and accounting. 6. Generate
settlement quote → collect settlement → close loan. 7. Restructure loan
→ verify old schedule remains available. 8. Post accounting event →
verify debits equal credits. 9. Attempt unauthorized approval or payment
reversal → reject. 10. Attempt duplicate payment posting → prevent
duplicate transaction.

## 19.3 Financial invariants

Enforce and test: - Posted payment allocations equal the posted payment
amount, except for explicitly recorded unapplied or suspense amounts. -
Journal debits equal journal credits. - Principal balance cannot become
negative unless a documented overpayment/refund workflow permits it. -
Closed loans have no unresolved outstanding balance. - Reversed
transactions remain traceable. - A schedule version is never silently
overwritten. - A failed transaction does not leave partial financial
postings.

## 19.4 Acceptance criteria

The MVP is ready for user acceptance testing only when: - A user can
complete the entire loan lifecycle. - Loan terms and product versions
are preserved. - The amortization schedule matches independently
verified test calculations. - Payment allocation and reversals work
correctly. - Closure prevents accounts with unresolved balances from
being closed. - Financial events create correct accounting entries. -
Unauthorized users cannot perform restricted actions. - Reports
reconcile with underlying transaction records. - Backup restoration has
been tested.

------------------------------------------------------------------------

# 20. Instructions to the AI Coding Agent

Follow these instructions throughout implementation.

## 20.1 Work process

1.  Read this plan before making changes.
2.  Inspect the existing repository, package files, database,
    migrations, routes, models, UI patterns, and authentication.
3.  Do not replace working infrastructure without a clear reason.
4.  Produce an implementation plan and identify assumptions before
    coding.
5.  Implement in small, reviewable phases.
6.  Create database migrations before depending on new tables.
7.  Implement backend business logic before connecting the frontend.
8.  Add automated tests for every financial calculation and state
    transition.
9.  Keep documentation updated.
10. Report completed work, changed files, migrations, tests, known
    issues, and next steps after each phase.

## 20.2 Engineering rules

-   Do not put financial calculations in frontend code.
-   Do not use floating-point arithmetic for monetary values.
-   Do not hardcode loan product rates, fees, penalties, or approval
    limits.
-   Do not silently modify approved loan terms.
-   Do not delete posted payments or accounting records.
-   Do not overwrite historical amortization schedules.
-   Do not allow direct status changes that bypass business workflows.
-   Do not rely on frontend-only permission checks.
-   Do not expose private borrower documents through public URLs.
-   Do not invent regulatory requirements; flag items requiring
    legal/accounting confirmation.
-   Use database transactions and idempotency for financial posting.
-   Use consistent naming, validation, error handling, and API response
    formats.
-   Avoid unrelated refactoring and unnecessary new dependencies.

## 20.3 Required deliverables

Produce these deliverables in order:

1.  Repository and environment assessment
2.  Architecture and implementation decisions
3.  Database ERD and data dictionary
4.  Database migrations
5.  Authentication, organization, branch, and permission modules
6.  Borrower and loan-product modules
7.  Application, evaluation, and approval workflow
8.  Loan release workflow
9.  Financial calculation engine with test suite
10. Amortization schedule module
11. Payment posting and allocation module
12. Collection and penalty module
13. Settlement, restructuring, and closure modules
14. Accounting integration
15. Reports and dashboard
16. Security and audit implementation
17. End-to-end tests and user acceptance checklist
18. Deployment and backup documentation

## 20.4 First task --- do not start coding immediately

Start by inspecting the existing project and return:

-   Current frontend and backend stack
-   Existing folder structure
-   Existing database and models
-   Existing authentication and authorization
-   Existing reusable components
-   Missing infrastructure
-   Risks and technical constraints
-   Proposed database architecture
-   Proposed phase-by-phase implementation plan

Then wait for approval before making large architectural changes.

------------------------------------------------------------------------

# 21. Decisions Requiring Project Owner Confirmation

Do not invent answers for these items. Record assumptions and ask the
project owner to confirm them before implementing affected
functionality.

1.  Business model: lending company, cooperative, in-house loans, or
    multi-company SaaS.
2.  Initial loan products.
3.  Interest methods and contractual rate conventions.
4.  Payment frequencies.
5.  Penalty calculation and grace-period rules.
6.  Payment allocation priority.
7.  Advance payment and early settlement rules.
8.  Restructuring and refinancing policies.
9.  Approval levels and transaction limits.
10. Accounting framework and chart of accounts.
11. Branch and company structure.
12. Required regulatory documents and reports.
13. Deployment environment and document storage.
14. Payment channels and future integrations.

------------------------------------------------------------------------

# Final Product Principle

Build the system as a configurable, transaction-safe, auditable loan
platform.

The most important components are:

1.  **Loan origination** --- borrower to approved loan.
2.  **Loan engine** --- accurate interest and amortization.
3.  **Payment engine** --- correct payment allocation and balance
    updates.
4.  **Accounting engine** --- traceable and balanced financial postings.
5.  **Closure engine** --- verified settlement and controlled loan
    closure.

The system must always be able to explain how a loan balance was
calculated, which terms were used, which payments were received, how
each payment was allocated, and why the loan is considered active,
overdue, settled, or closed.
