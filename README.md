# VELoop Rewards – Wallet Management System

## 1. Project Overview

VELoop Rewards is a full-stack wallet and rewards management application. It allows users to manage their Virtual Earnings (VEs), explore available rewards, redeem products or vouchers, and submit withdrawal requests.

The project demonstrates backend development concepts including wallet management, transaction tracking, authentication, withdrawal processing, database management, and administrative controls.

**Academic Demonstration:** VEs are virtual demonstration points, not real money. Withdrawal requests are recorded for demonstration and admin review only. No actual UPI or bank transfers are performed.

## 2. Technologies Used

### Frontend
- React.js
- JavaScript
- CSS
- Axios
- Vite

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JSON Web Token (JWT)

## 3. Features

### User Features
- User registration and login
- JWT-based authentication
- Wallet balance management
- Transaction history
- View available rewards
- Redeem products and vouchers using VEs
- View redemption history
- View payout options
- Submit withdrawal requests
- View withdrawal history

### Admin Features
- Admin dashboard and statistics
- View and manage users
- View individual user details and transactions
- Credit or debit user wallet balances
- Block and unblock users
- View withdrawal requests
- Approve or reject withdrawal requests
- Refund VEs for rejected withdrawal requests

## 4. Project Structure

```text
VELOOP-Rewards/
├── backend/
│   ├── src/
│   │   ├── api_routes/
│   │   ├── config/
│   │   ├── data_models/
│   │   ├── logic_controllers/
│   │   └── middleware/
│   ├── app.js
│   ├── db.js
│   └── package.json
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
├── .gitignore
├── package.json
└── README.md
```

## 5. Installation and Setup

### Step 1: Clone the Repository

```bash
git clone https://github.com/gousiya51/VELOOP-Rewards-Wallet.git
cd VELOOP-Rewards-Wallet
```

### Step 2: Backend Setup

```bash
cd backend
npm install
