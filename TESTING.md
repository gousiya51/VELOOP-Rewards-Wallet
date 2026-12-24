# VELoop Rewards Wallet – Testing Documentation

## 1. Overview

This document describes the testing performed on the VELoop Rewards Wallet application.

The project was tested to verify wallet operations, reward redemption, withdrawal processing, authentication, authorization, and transaction history.

**Note:** VEs are virtual demonstration points. Withdrawals are recorded for academic demonstration only. No actual UPI or bank payments are transferred.

## 2. Testing Environment

| Component | Technology |
|---|---|
| Backend | Node.js, Express.js |
| Frontend | React.js, Vite |
| Database | MongoDB Atlas |
| Authentication | JWT |
| API Testing | PowerShell HTTP requests |
| Deployment | Render and Vercel |

## 3. Test Cases and Results

| Test ID | Test Scenario | Expected Result | Result |
|---|---|---|---|
| TC-01 | User registration and login | User can register and log in | Passed |
| TC-02 | Fetch wallet balance | Display correct wallet balance | Passed |
| TC-03 | Credit wallet through admin | Wallet balance increases correctly | Passed |
| TC-04 | Debit wallet through admin | Wallet balance decreases correctly | Passed |
| TC-05 | Debit more than available balance | Request is rejected | Passed |
| TC-06 | Fetch available rewards | Active rewards are displayed | Passed |
| TC-07 | Redeem reward with sufficient balance | Points deducted and redemption recorded | Passed |
| TC-08 | Redeem reward with insufficient balance | Redemption is rejected | Passed |
| TC-09 | Create withdrawal with insufficient balance | Request is rejected without deduction | Passed |
| TC-10 | Create valid withdrawal request | Points deducted and request marked pending | Passed |
| TC-11 | Admin approves withdrawal | Withdrawal status updated to approved | Passed |
| TC-12 | Admin rejects withdrawal | Withdrawal rejected and points refunded | Passed |
| TC-13 | Duplicate withdrawal approval | Duplicate approval is rejected | Passed |
| TC-14 | Normal user accesses admin API | Access denied with 403 response | Passed |
| TC-15 | Blocked user accesses wallet API | Access denied with blocked-account message | Passed |
| TC-16 | User views transaction history | User's transactions are displayed | Passed |
| TC-17 | User views withdrawal history | User's withdrawal records are displayed | Passed |

## 4. Wallet Testing

Wallet operations were tested to verify that:

- Wallet credits increase the available balance.
- Wallet debits decrease the available balance.
- A user cannot debit more points than the available balance.
- Wallet changes are recorded in transaction history.
- Transaction records contain balance-before and balance-after values.

## 5. Reward Redemption Testing

Reward redemption was tested with sufficient and insufficient wallet balances.

- A successful redemption deducts the required VEs.
- Redemption details are stored in the database.
- Reward stock is reduced after successful redemption.
- Insufficient-balance requests are rejected.

## 6. Withdrawal Testing

The withdrawal workflow was tested using demonstration UPI details.

- Withdrawal options are fetched from the backend.
- Required VEs are calculated and validated by the backend.
- Successful requests create pending withdrawal records.
- Wallet deductions are recorded in the transaction history.
- Admin approval updates the withdrawal status.
- Admin rejection refunds the deducted VEs.
- Duplicate approval requests are rejected.

**Important:** Approval records the administrative result only. No real payment is initiated.

## 7. Security Testing

The following security checks were performed:

- JWT authentication for protected APIs.
- Admin role verification for administrative operations.
- Blocked-user access prevention.
- Validation of wallet and withdrawal requests.
- Prevention of insufficient-balance transactions.
- User-specific transaction and withdrawal history access.

## 8. Deployment Verification

The deployed application was manually checked.

- Frontend loads successfully on Vercel.
- Backend health endpoint responds successfully on Render.
- User dashboard displays wallet and reward information.
- Admin dashboard displays user and withdrawal information.
- Withdrawal history and transaction records are displayed.

## 9. Conclusion

The performed tests verified the main wallet, reward redemption, withdrawal, and security workflows of the VELoop Rewards Wallet application.

The application is intended for academic demonstration. All VEs and withdrawal records are simulated, and no actual money is transferred.