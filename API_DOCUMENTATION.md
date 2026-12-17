:::writing{variant="document" id="73184"}
# VELoop Rewards – API Documentation

## 1. Introduction

This document describes the REST APIs available in the VELoop Rewards Wallet Management System.

**Base URL:** `http://localhost:5000`

**Content-Type:** `application/json`

## 2. User Authentication APIs

### 2.1 Register User

- **Endpoint:** `/api/users/register`
- **Method:** POST
- **Controller:** `registerUser`
- **Purpose:** Register a new user account.

### 2.2 Login User

- **Endpoint:** `/api/users/login`
- **Method:** POST
- **Controller:** `loginUser`
- **Purpose:** Authenticate an existing user and log in.

:::
## 3. Wallet APIs

All wallet endpoints require JWT authentication.

**Authorization Header:**
`Authorization: Bearer <JWT_TOKEN>`

### 3.1 Get Wallet Balance

- **Endpoint:** `/api/wallet/`
- **Method:** GET
- **Authentication:** Required
- **Controller:** `getWalletBalance`
- **Purpose:** Retrieve the logged-in user's wallet balance.

### 3.2 Debit Wallet

- **Endpoint:** `/api/wallet/debit`
- **Method:** POST
- **Authentication:** Required
- **Controller:** `debitRewards`
- **Purpose:** Debit VEs from the logged-in user's wallet.

### 3.3 Get Transaction History

- **Endpoint:** `/api/wallet/transactions`
- **Method:** GET
- **Authentication:** Required
- **Controller:** `getTransactionHistory`
- **Purpose:** Retrieve the logged-in user's wallet transaction history.
## 4. Rewards APIs

All rewards endpoints require JWT authentication.

**Authorization Header:**
`Authorization: Bearer <JWT_TOKEN>`

### 4.1 Get Available Rewards

- **Endpoint:** `/api/rewards/`
- **Method:** GET
- **Authentication:** Required
- **Controller:** `getRewards`
- **Purpose:** Retrieve the list of available rewards.

### 4.2 Redeem a Reward

- **Endpoint:** `/api/rewards/redeem`
- **Method:** POST
- **Authentication:** Required
- **Controller:** `redeemReward`
- **Purpose:** Redeem a reward using the user's available VEs.

### 4.3 Get My Redemptions

- **Endpoint:** `/api/rewards/my-redemptions`
- **Method:** GET
- **Authentication:** Required
- **Controller:** `getMyRedemptions`
- **Purpose:** Retrieve the logged-in user's redemption history.

## 5. Payout and Withdrawal APIs

All payout endpoints require JWT authentication.

**Authorization Header:**
`Authorization: Bearer <JWT_TOKEN>`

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
- **Purpose:** Submit a withdrawal request using the selected payout option.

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
- **Purpose:** Retrieve all users' withdrawal requests.

### 5.5 Approve Withdrawal

- **Endpoint:** `/api/payout/admin/withdrawals/:withdrawalId/approve`
- **Method:** PATCH
- **Access:** Admin Only
- **Controller:** `approveWithdrawal`
- **Purpose:** Approve a withdrawal request using its ID.

### 5.6 Reject Withdrawal

- **Endpoint:** `/api/payout/admin/withdrawals/:withdrawalId/reject`
- **Method:** PATCH
- **Access:** Admin Only
- **Controller:** `rejectWithdrawal`
- **Purpose:** Reject a withdrawal request using its ID. The backend refunds the reserved VEs according to the withdrawal flow.

## 6. Admin APIs

All admin endpoints require JWT authentication and admin authorization.

**Authorization Header:**

`Authorization: Bearer <ADMIN_JWT_TOKEN>`

### 6.1 Get Dashboard Statistics

- **Endpoint:** `/api/admin/dashboard`
- **Method:** GET
- **Controller:** `getDashboardStats`
- **Purpose:** Retrieve dashboard statistics, including users, withdrawals, redemptions, and wallet activity.

### 6.2 Get All Users

- **Endpoint:** `/api/admin/users`
- **Method:** GET
- **Controller:** `getAllUsers`
- **Purpose:** Retrieve the list of registered users.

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
- **Purpose:** Reject a withdrawal request and refund the reserved VEs according to the withdrawal flow.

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
- **Purpose:** Add VEs to a user's wallet.

### 6.12 Debit User Wallet

- **Endpoint:** `/api/admin/users/:userId/wallet/debit`
- **Method:** PATCH
- **Controller:** `debitUserWallet`
- **Purpose:** Deduct VEs from a user's wallet.

## 7. General API Information

- All API requests and responses use JSON where applicable.
- Protected endpoints require a valid JWT token.
- Admin endpoints require admin authorization.
- The backend validates wallet and withdrawal operations.
- The local development backend uses port 5000 by default.

## 8. Important Note

This project demonstrates wallet and withdrawal management. Withdrawal approval is an administrative status update and does not perform an actual external bank or UPI money transfer.

## Withdrawal API Details

### 1. Get Payout Options

**Endpoint:** `GET /api/payout/options`

**Authentication:** JWT required.

Returns the payout methods and available withdrawal options.

### 2. Create Withdrawal Request

**Endpoint:** `POST /api/payout/withdraw`

**Authentication:** JWT required.

**Headers:**
```http
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json
Idempotency-Key: withdraw-test-001
```

**Request body:**
```json
{
  "method": "UPI",
  "optionId": "upi_10",
  "payoutDetails": {
    "upiId": "example@okaxis"
  }
}
```

**Success response:** HTTP `201 Created`

Returns the created withdrawal, its initial `PENDING` status, and the updated wallet balance.

**Validation:**
- Method, option ID, and payout details are required.
- A valid Idempotency-Key header is required (8–100 characters).
- The selected payout option must be enabled.
- A valid UPI ID is required.
- The wallet must have sufficient VEs.
- Duplicate requests return the existing withdrawal.

### 3. Get Withdrawal History

**Endpoint:** `GET /api/payout/history`

**Authentication:** JWT required.

Returns the logged-in
## 5. Payout and Withdrawal APIs

All user payout APIs require a valid JWT token.

### 5.1 Get Payout Options

**Endpoint:** `GET /api/payout/options`

**Headers:**
- `Authorization: Bearer <JWT_TOKEN>`

**Success Response:** `200 OK`

Returns the configured payout methods and available payout options.

### 5.2 Create Withdrawal Request

**Endpoint:** `POST /api/payout/withdraw`

**Headers:**
- `Authorization: Bearer <JWT_TOKEN>`
- `Idempotency-Key: <unique-key>` (8–100 characters)

**Request Body:**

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

Returns the created withdrawal, confirmation message and updated wallet balance.

**Important validations:**
- Method, option ID and payout details are required.
- The idempotency key must be valid.
- The payout option must be enabled.
- The UPI ID must have a valid format.
- The user must have sufficient wallet balance.
- Duplicate requests return the existing withdrawal.

The wallet deduction, withdrawal creation and debit transaction are performed within a MongoDB transaction.

### 5.3 Get User Withdrawal History

**Endpoint:** `GET /api/payout/history`

**Headers:**
- `Authorization: Bearer <JWT_TOKEN>`

**Success Response:** `200 OK`

Returns the logged-in user's withdrawal records, sorted by newest first.

### 5.4 Get All Withdrawals (Admin)

**Endpoint:** `GET /api/admin/withdrawals`

**Optional Query Parameter:**
- `status`: PENDING, PROCESSING, APPROVED, REJECTED or CANCELLED.

**Headers:**
- `Authorization: Bearer <ADMIN_JWT_TOKEN>`

Returns withdrawal records with associated user information.

### 5.5 Approve Withdrawal (Admin)

**Endpoint:** `PATCH /api/admin/withdrawals/:withdrawalId/approve`

**Request Body:**

```json
{
  "reviewNote": "Withdrawal approved"
}
```

Changes a PENDING withdrawal to APPROVED.

### 5.6 Reject Withdrawal (Admin)

**Endpoint:** `PATCH /api/admin/withdrawals/:withdrawalId/reject`

**Request Body:**

```json
{
  "rejectionReason": "Invalid payout details"
}
```

Changes a PENDING withdrawal to REJECTED and refunds the required VEs to the user's wallet. A CREDIT transaction is also recorded.

6. Withdrawal Statuses

PENDING – Waiting for admin review.

PROCESSING – Processing status supported by the model.

APPROVED – Admin approved the request.

REJECTED – Admin rejected the request.

CANCELLED – Cancellation status supported by the model.

7. Important Withdrawal Note

This project demonstrates a simulated withdrawal workflow. Admin approval updates the withdrawal status but does not transfer actual money through UPI or a bank.
## 8. Database Models

### 8.1 User Model

**Collection:** `users`

The User model stores account information, authentication details, wallet balance and user access permissions.

| Field | Data Type | Description |
|---|---|---|
| name | String | User's name (required) |
| email | String | User's email (required, unique) |
| password | String | Hashed password |
| role | String | USER or ADMIN (default: USER) |
| walletBalance | Number | Current wallet balance (default: 0) |
| totalRewards | Number | Total rewards earned (default: 0) |
| isBlocked | Boolean | Account block status (default: false) |
| createdAt | Date | Account creation timestamp |
| updatedAt | Date | Last update timestamp |

**Access roles:**
- USER – Regular application user.
- ADMIN – Administrator with management permissions.

The schema uses Mongoose timestamps to automatically maintain creation and update dates.
### 8.2 Transaction Model

**Collection:** `transactions`

The Transaction model records all wallet credit and debit operations.

| Field | Data Type | Description |
|---|---|---|
| userId | ObjectId | Reference to the User collection |
| type | String | CREDIT or DEBIT |
| amount | Number | Transaction amount in VEs |
| description | String | Transaction details |
| createdAt | Date | Transaction creation timestamp |
| updatedAt | Date | Last update timestamp |

**Transaction types:**
- CREDIT – Adds VEs to the user's wallet.
- DEBIT – Deducts VEs from the user's wallet.

Each transaction is linked to a user through `userId`. Mongoose timestamps automatically maintain creation and update dates.
### 8.3 Reward Model

**Collection:** `rewards`

The Reward model stores available vouchers and products in the VELoop Rewards application.

| Field | Data Type | Description |
|---|---|---|
| title | String | Reward name (required) |
| description | String | Reward description (required) |
| rewardType | String | VOUCHER or PRODUCT |
| pointsRequired | Number | VEs required to redeem (minimum 1) |
| stock | Number | Available reward quantity (default: 0) |
| isActive | Boolean | Whether the reward is available (default: true) |
| createdAt | Date | Reward creation timestamp |
| updatedAt | Date | Last update timestamp |

**Reward types:**
- VOUCHER – Digital vouchers.
- PRODUCT – Physical products.

The `isActive` field controls whether a reward is available for redemption. The `stock` field tracks available quantities.
### 8.4 Redemption Model

**Collection:** `redemptions`

The Redemption model stores the history of rewards redeemed by users.

| Field | Data Type | Description |
|---|---|---|
| userId | ObjectId | Reference to the User collection |
| rewardId | ObjectId | Reference to the Reward collection |
| rewardTitle | String | Name of the redeemed reward |
| rewardType | String | VOUCHER or PRODUCT |
| pointsSpent | Number | Number of VEs spent |
| status | String | SUCCESS or CANCELLED |
| createdAt | Date | Redemption creation timestamp |
| updatedAt | Date | Last update timestamp |

**Redemption statuses:**
- SUCCESS – Reward redemption completed successfully.
- CANCELLED – Redemption cancelled.

The model maintains a record of the redeemed reward, its type and the number of VEs spent by the user.
## 9. Database Connection

**Database:** MongoDB

**ODM:** Mongoose

The application connects to MongoDB using Mongoose.

The database connection is configured in `backend/db.js`.

**Environment Variable:**

```env
MONGO_URI=your_mongodb_connection_string
```

**Connection process:**
1. The application reads the MongoDB connection string from the environment variables.
2. Mongoose establishes the database connection.
3. On successful connection, the server logs `MongoDB Connected Successfully`.
4. If the connection fails, the error is logged and thrown.

**Security:** Database credentials are stored in the `.env` file and should never be committed to the public GitHub repository.

## 10. Database Collections

The project uses the following five collections:

| Collection | Purpose |
|---|---|
| users | User accounts, roles and wallet balances |
| transactions | Wallet credit and debit history |
| rewards | Available vouchers and products |
| redemptions | User reward redemption history |
| withdrawals | User payout requests and their statuses |