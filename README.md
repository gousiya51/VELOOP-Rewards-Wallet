\# VELoop Rewards – Wallet Management System



\## Project Overview



VELoop Rewards is a full-stack wallet and rewards management application. It allows users to manage their Virtual Earnings (VEs), explore rewards, redeem products or vouchers, and submit withdrawal requests.



The project demonstrates backend development concepts including wallet management, transaction tracking, authentication, withdrawal processing, and admin controls.



\## Technologies Used



\### Frontend

\- React.js

\- JavaScript

\- CSS

\- Axios

\- Vite



\### Backend

\- Node.js

\- Express.js

\- MongoDB

\- Mongoose

\- JSON Web Token (JWT)



\## Features



\### User Features

\- User registration and login

\- JWT-based authentication

\- Wallet balance management

\- Transaction history

\- View available rewards

\- Redeem rewards using VEs

\- View redemption history

\- View payout options

\- Submit withdrawal requests

\- View withdrawal history



\### Admin Features

\- Admin dashboard

\- View dashboard statistics

\- Manage users

\- View user details and transactions

\- Credit or debit wallet balances

\- Block and unblock users

\- View withdrawal requests

\- Approve or reject withdrawal requests



\## Project Structure



```text

VELOOP-Rewards/

├── backend/

│   ├── src/

│   │   ├── api\_routes/

│   │   ├── config/

│   │   ├── data\_models/

│   │   ├── logic\_controllers/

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



\## Installation and Setup



\### 1. Clone the Repository



```bash

git clone https://github.com/gousiya51/VELOOP-Rewards-Wallet.git

cd VELOOP-Rewards-Wallet

```



\### 2. Backend Setup



```bash

cd backend

npm install

```



Create a `.env` file inside the backend folder using `.env.example` as a reference.



Configure:



```env

PORT=5000

MONGO\_URI=your\_mongodb\_connection\_string

JWT\_SECRET=your\_jwt\_secret\_here

```



Start the backend:



```bash

npm start

```



\### 3. Frontend Setup



Open another terminal:



```bash

cd frontend

npm install

npm run dev

```



Open the local frontend URL displayed in the terminal.



\## Database



MongoDB is used to store application data.



Main models:

\- User

\- Transaction

\- Reward

\- Redemption

\- Withdrawal



\## Security



\- JWT authentication

\- Protected API routes

\- Environment variables for sensitive configuration

\- Server-side wallet and withdrawal validation

\- Admin authorization for administrative operations



\## Withdrawal Processing



Users submit withdrawal requests using available payout options. The backend validates the request and deducts the required VEs.



Admins can approve or reject requests. Rejected requests are refunded through the wallet transaction system.



\*\*Note:\*\* This project demonstrates withdrawal processing. Approval does not represent an actual external bank or UPI money transfer.



\## Project Repository



GitHub: https://github.com/gousiya51/VELOOP-Rewards-Wallet



\## Developer



\*\*Gousiya Dudekula\*\*



B.Tech – Computer Science and Engineering



Gates Institute of Technology





