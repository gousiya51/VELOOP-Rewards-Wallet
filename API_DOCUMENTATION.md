# VELoop Rewards – API Documentation

## 1. Project Overview

VELoop Rewards is a wallet and reward management application built using React, Node.js, Express.js, and MongoDB.

This document describes the backend REST APIs, authentication, database structure, and withdrawal workflow.

### Base URLs

**Local Backend:**
`http://localhost:5000`

**Deployed Backend:**
`https://veloop-rewards-wallet-2oo8.onrender.com`

**Content-Type:** `application/json`

---

## 2. Authentication APIs

### 2.1 Register User

- **Endpoint:** `/api/users/register`
- **Method:** POST
- **Access:** Public
- **Controller:** `registerUser`
- **Purpose:** Register a new user account.

### 2.2 Login User

- **Endpoint:** `/api/users/login`
- **Method:** POST
- **Access:** Public
- **Controller:** `loginUser`
- **Purpose:** Authenticate an existing user and obtain a JWT token.

### Authentication Header

Protected endpoints require:

```http
Authorization: Bearer <JWT_TOKEN>
```

Admin endpoints require a valid administrator token.

---

## 3. Wallet APIs

All wallet endpoints require JWT authentication.

### 3.1 Get Wallet Balance

- **Endpoint:** `/api/wallet/`
- **Method:** GET
- **Controller:** `getWalletBalance`
- **Purpose:** Retrieve the logged-in user's wallet balance.

### 3.2 Debit Wallet

- **Endpoint:** `/api/wallet/debit`
- **Method:** POST
- **Controller:** `debitRewards`
- **Purpose:** Deduct VEs from the logged-in user's wallet.

### 3.3 Get Transaction History

- **Endpoint:** `/api/wallet/transactions`
- **Method:** GET
- **Controller:** `getTransactionHistory`
- **Purpose:** Retrieve the logged-in user's transaction history.
- **Additional Information:** Supports pagination.

---

## 4. Rewards APIs

All rewards endpoints require JWT authentication.

### 4.1 Get Available Rewards

- **Endpoint:** `/api/rewards/`
- **Method:** GET
- **Controller:** `getRewards`
- **Purpose:** Retrieve available rewards.

### 4.2 Redeem a Reward

- **Endpoint:** `/api/rewards/redeem`
- **Method:** POST
- **Controller:** `redeemReward`
- **Purpose:** Redeem a reward using available VEs.

### 4.3 Get My Redemptions

- **Endpoint:** `/api/rewards/my-redemptions`
- **Method:** GET
- **Controller:** `getMyRedemptions`
- **Purpose:** Retrieve the logged-in user's redemption history.

---

## 5. Payout and Withdrawal APIs

All user payout endpoints require JWT authentication.

### 5.1 Get Payout Options

- **Endpoint:** `/api/payout/options`
- **Method:** GET
- **Access:** Authenticated User
- **Controller:** `getPayoutOptions`
- **Purpose:** Retrieve available payout methods and withdrawal options.

### 5.2 Create Withdrawal Request

- **Endpoint:** `/api/payout/withdraw`
- **Method:** POST
- **Access:** Authenticated User
- **Controller:** `createWithdrawal`
- **Purpose:** Create a withdrawal request.

**Headers:**

```http
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
Idempotency-Key: withdraw-test-001
```

**Example Request Body:**

```json
{
  "method": "UPI",
  "optionId": "upi_10",
  "payoutDetails": {
    "upiId": "example@okaxis"
  }
}
```

**Success Response:** `201 Created`

The response contains the created withdrawal and its initial status.

**Validation:**

- Required withdrawal details must be provided.
- A valid idempotency key is required.
- The selected payout option must be enabled.
- UPI details must pass validation.
- The user must have sufficient VEs.
- Duplicate requests are handled using the idempotency key.
- Wallet deduction and withdrawal creation are handled transactionally.

### 5.3 Get Withdrawal History

- **Endpoint:** `/api/payout/history`
- **Method:** GET
- **Access:** Authenticated User
- **Controller:** `getWithdrawalHistory`
- **Purpose:** Retrieve the logged-in user's withdrawal history.

### 5.4 Get All Withdrawals

- **Endpoint:** `/api/payout/admin/withdrawals`
- **Method:** GET
- **Access:** Admin Only
- **Controller:** `getAllWithdrawals`
- **Purpose:** Retrieve withdrawal requests for administrative review.

### 5.5 Approve Withdrawal

- **Endpoint:** `/api/payout/admin/withdrawals/:withdrawalId/approve`
- **Method:** PATCH
- **Access:** Admin Only
- **Controller:** `approveWithdrawal`
- **Purpose:** Approve a withdrawal request.

### 5.6 Reject Withdrawal

- **Endpoint:** `/api/payout/admin/withdrawals/:withdrawalId/reject`
- **Method:** PATCH
- **Access:** Admin Only
- **Controller:** `rejectWithdrawal`
- **Purpose:** Reject a withdrawal request and refund reserved VEs according to the withdrawal workflow.

---

## 6. Admin APIs

All admin endpoints require JWT authentication and administrator authorization.

### 6.1 Get Dashboard Statistics

- **Endpoint:** `/api/admin/dashboard`
- **Method:** GET
- **Controller:** `getDashboardStats`
- **Purpose:** Retrieve dashboard statistics.

### 6.2 Get All Users

- **Endpoint:** `/api/admin/users`
- **Method:** GET
- **Controller:** `getAllUsers`
- **Purpose:** Retrieve registered users.

### 6.3 Get All Withdrawals

- **Endpoint:** `/api/admin/withdrawals`
- **Method:** GET
- **Controller:** `getAllWithdrawals`
- **Purpose:** Retrieve all withdrawal requests.

### 6.4 Approve Withdrawal

- **Endpoint:** `/api/admin/withdrawals/:withdrawalId/approve`
- **Method:** PATCH
- **Controller:** `approveWithdrawal`
- **Purpose:** Approve a withdrawal request.

### 6.5 Reject Withdrawal

- **Endpoint:** `/api/admin/withdrawals/:withdrawalId/reject`
- **Method:** PATCH
- **Controller:** `rejectWithdrawal`
- **Purpose:** Reject a withdrawal request and refund reserved VEs.

### 6.6 Get User Details

- **Endpoint:** `/api/admin/users/:userId`
- **Method:** GET
- **Controller:** `getUserDetails`
- **Purpose:** Retrieve details of a specific user.

### 6.7 Get User Transactions

- **Endpoint:** `/api/admin/users/:userId/transactions`
- **Method:** GET
- **Controller:** `getUserTransactions`
- **Purpose:** Retrieve a specific user's transaction history.

### 6.8 Get User Withdrawals

- **Endpoint:** `/api/admin/users/:userId/withdrawals`
- **Method:** GET
- **Controller:** `getUserWithdrawals`
- **Purpose:** Retrieve a specific user's withdrawal history.

### 6.9 Get User Redemptions

- **Endpoint:** `/api/admin/users/:userId/redemptions`
- **Method:** GET
- **Controller:** `getUserRedemptions`
- **Purpose:** Retrieve a specific user's redemption history.

### 6.10 Update User Status

- **Endpoint:** `/api/admin/users/:userId/status`
- **Method:** PATCH
- **Controller:** `updateUserBlockStatus`
- **Purpose:** Block or unblock a user.

### 6.11 Credit User Wallet

- **Endpoint:** `/api/admin/users/:userId/wallet/credit`
- **Method:** PATCH
- **Controller:** `creditUserWallet`
- **Purpose:** Add VEs to a user's wallet and record the transaction.

### 6.12 Debit User Wallet

- **Endpoint:** `/api/admin/users/:userId/wallet/debit`
- **Method:** PATCH
- **Controller:** `debitUserWallet`
- **Purpose:** Deduct VEs from a user's wallet and record the transaction.

---

## 7. Withdrawal Statuses

The withdrawal workflow supports these statuses:

| Status | Description |
|---|---|
| PENDING | Waiting for admin review |
| PROCESSING | Processing status supported by the model |
| APPROVED | Approved by an administrator |
| REJECTED | Rejected by an administrator |
| CANCELLED | Cancelled withdrawal |

Rejected withdrawals follow the refund workflow, which restores the reserved VEs and records a credit transaction.

---

## 8. Database Design

The application uses MongoDB as its database and Mongoose as its ODM.

### 8.1 User Model

**Collection:** `users`

Stores account details, authentication information, wallet balance, and access permissions.

| Field | Data Type | Description |
|---|---|---|
| name | String | User name |
| email | String | Unique email address |
| password | String | Hashed password |
| role | String | USER or ADMIN |
| walletBalance | Number | Current wallet balance |
| totalRewards | Number | Total rewards earned |
| isBlocked | Boolean | Account block status |
| createdAt | Date | Account creation time |
| updatedAt | Date | Last update time |

### 8.2 Transaction Model

**Collection:** `transactions`

Stores wallet credit and debit operations.

| Field | Data Type | Description |
|---|---|---|
| userId | ObjectId | Associated user |
| type | String | CREDIT or DEBIT |
| amount | Number | Transaction amount in VEs |
| description | String | Transaction description |
| createdAt | Date | Transaction creation time |
| updatedAt | Date | Last update time |

The transaction model also supports additional ledger information used by wallet operations.

### 8.3 Reward Model

**Collection:** `rewards`

Stores available vouchers and products.

| Field | Data Type | Description |
|---|---|---|
| title | String | Reward name |
| description | String | Reward description |
| rewardType | String | VOUCHER or PRODUCT |
| pointsRequired | Number | Required VEs |
| stock | Number | Available quantity |
| isActive | Boolean | Availability status |
| createdAt | Date | Creation time |
| updatedAt | Date | Last update time |

### 8.4 Redemption Model

**Collection:** `redemptions`

Stores user reward redemption records.

| Field | Data Type | Description |
|---|---|---|
| userId | ObjectId | Associated user |
| rewardId | ObjectId | Associated reward |
| rewardTitle | String | Redeemed reward name |
| rewardType | String | VOUCHER or PRODUCT |
| pointsSpent | Number | VEs spent |
| status | String | SUCCESS or CANCELLED |
| createdAt | Date | Creation time |
| updatedAt | Date | Last update time |

### 8.5 Withdrawal Model

**Collection:** `withdrawals`

Stores withdrawal requests and their administrative processing information.

The model supports user references, payout information, withdrawal status, idempotency, and administrative review details.

Supported statuses include PENDING, PROCESSING, APPROVED, REJECTED, and CANCELLED.

---

## 9. Security

The application implements the following security measures:

- Password hashing.
- JWT-based authentication.
- Role-based administrator authorization.
- Protected user and admin routes.
- User-specific wallet access.
- Backend validation of wallet and withdrawal operations.
- Sufficient-balance checks before deductions.
- Idempotency handling for withdrawal requests.
- Environment variables for database credentials and JWT secrets.
- Sensitive `.env` files are excluded from Git.

---

## 10. API Testing

The APIs can be tested using Postman.

The Postman collection included in the repository is:

`VELOOP-Rewards-Postman-Collection.json`

It contains the available API requests organized into testing areas such as authentication, wallet operations, rewards, payouts, and administration.

### Testing Areas

- User registration and login.
- Wallet balance and transaction history.
- Reward retrieval and redemption.
- Payout options and withdrawal requests.
- Admin dashboard and user management.
- Withdrawal approval and rejection.
- Authentication and authorization checks.
- Invalid input and insufficient-balance handling.

---

## 11. Database Connection

**Database:** MongoDB  
**ODM:** Mongoose

The database connection is configured in `backend/db.js`.

The MongoDB connection string is stored in an environment variable:

```env
MONGO_URI=your_mongodb_connection_string
```

The application also uses environment variables for the server port and JWT secret.

Database credentials and secrets must never be committed to a public repository.

---

## 12. Important Project Note

VELoop Rewards is an academic demonstration project.

VEs are virtual reward points and do not represent real money.

Withdrawal requests are recorded for demonstration and administrative review. Admin approval updates the withdrawal status but does not transfer actual money through UPI or a bank.

---

## 13. Project Links

**Frontend:**  
https://veloop-rewards-wallet-nu.vercel.app/

**Backend:**  
https://veloop-rewards-wallet-2oo8.onrender.com/

**GitHub Repository:**  
https://github.com/gousiya51/VELOOP-Rewards-Wallet
