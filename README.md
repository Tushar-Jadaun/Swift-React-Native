📱 Frontend (React Native + Expo)
User Authentication (Login/Register)
JWT-based session handling
Responsive Mobile UI
Project Management
Task Creation & Tracking
Dashboard Analytics
Loading & Error States
Role-Based Screens
API Integration using Axios/Fetch
⚙️ Backend (Node.js + Express)
REST API Architecture
JWT Authentication & Authorization
Role-Based Access Control (RBAC)
PostgreSQL Database Integration
Input Validation
Secure Password Hashing
Error Handling Middleware
🗄️ Database
PostgreSQL
Relational Schema Design
User ↔ Projects ↔ Tasks Relationships
🛠️ Tech Stack
Frontend
React Native
Expo
TypeScript / JavaScript
Axios
React Navigation
Backend
Node.js
Express.js
PostgreSQL
JWT Authentication
bcrypt
Tools
Git & GitHub
VS Code
Postman
📂 Project Structure
Swift-React-Native/
│
├── client/                 # React Native Frontend
│   ├── components/
│   ├── screens/
│   ├── navigation/
│   ├── services/
│   └── assets/
│
├── server/                 # Backend Server
│   ├── controllers/
│   ├── routes/
│   ├── middleware/
│   ├── models/
│   └── config/
│
├── README.md
└── package.json
⚡ Installation
1️⃣ Clone Repository
git clone https://github.com/Tushar-Jadaun/Swift-React-Native.git
2️⃣ Navigate to Project
cd Swift-React-Native
📦 Install Dependencies
Frontend
cd client
npm install
Backend
cd server
npm install
🔑 Environment Variables

Create a .env file inside the server folder.

PORT=5000

DATABASE_URL=your_postgresql_database_url

JWT_SECRET=your_secret_key
▶️ Running the Project
Start Backend
cd server
npm run dev
Start Frontend
cd client
npx expo start
📡 API Endpoints
Authentication
Method	Endpoint	Description
POST	/api/auth/register	Register User
POST	/api/auth/login	Login User
Projects
Method	Endpoint	Description
GET	/api/projects	Get All Projects
POST	/api/projects	Create Project
Tasks
Method	Endpoint	Description
GET	/api/tasks	Get Tasks
POST	/api/tasks	Create Task
🔒 Authentication Flow
User Registers/Login
Backend Generates JWT Token
Token Stored Securely
Protected Routes Accessed using JWT
📸 Screenshots

Add your app screenshots here

Example:

![Home Screen](./screenshots/home.png)
🌟 Future Improvements
Push Notifications
Real-Time Chat
File Uploads
Dark Mode
Team Collaboration
AI Features Integration
🤝 Contributing
