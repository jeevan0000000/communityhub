# 🏘️ CommunityHub — Smart Community Operating System

A full-stack production-quality web application for managing apartments and residential communities. Built with Node.js, Express, MongoDB, Socket.IO, and Vanilla JavaScript.

---

## 📁 Project Structure

```
communityhub/
├── backend/
│   ├── config/
│   │   └── db.js                  # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js      # Registration, OTP, login
│   │   ├── visitorController.js   # Visitor CRUD + real-time
│   │   ├── complaintController.js # Complaints management
│   │   ├── paymentController.js   # Billing & payments
│   │   ├── notificationController.js
│   │   └── adminController.js     # Admin stats & residents
│   ├── middleware/
│   │   └── auth.js                # JWT protect + authorize
│   ├── models/
│   │   ├── User.js                # Resident / Security / Admin
│   │   ├── Visitor.js             # Visitor logs + audit trail
│   │   ├── Complaint.js           # Community complaints
│   │   ├── Payment.js             # Monthly billing
│   │   └── Notification.js        # Real-time notifications
│   ├── routes/
│   │   ├── auth.js
│   │   ├── visitors.js
│   │   ├── complaints.js
│   │   ├── payments.js
│   │   ├── notifications.js
│   │   └── admin.js
│   ├── utils/
│   │   ├── jwt.js                 # Token generation
│   │   ├── email.js               # Nodemailer OTP
│   │   └── seedAdmin.js           # Auto-seed admin user
│   ├── server.js                  # Express + Socket.IO server
│   ├── package.json
│   └── .env.example
│
└── frontend/
    ├── css/
    │   ├── main.css               # Full design system
    │   └── landing.css            # Landing page styles
    ├── js/
    │   ├── api.js                 # API client + helpers
    │   ├── ui.js                  # Toast, modal, sidebar, socket
    │   └── dashboard-shared.js    # Shared sidebar/topbar builders
    ├── pages/
    │   ├── resident-dashboard.html
    │   ├── resident-visitors.html
    │   ├── resident-complaints.html
    │   ├── resident-maintenance.html
    │   ├── security-dashboard.html
    │   ├── security-add-visitor.html
    │   ├── security-visitors.html
    │   ├── admin-dashboard.html
    │   ├── admin-residents.html
    │   ├── admin-visitors.html
    │   ├── admin-complaints.html
    │   ├── admin-maintenance.html
    │   ├── admin-analytics.html
    │   └── profile.html
    └── index.html                 # Landing + Login/Register
```

---

## ⚡ Quick Start

### Prerequisites
- Node.js v18+
- MongoDB (local or MongoDB Atlas)
- Gmail account (for OTP emails, or use any SMTP)

---

### 1. Clone / Extract the project

```bash
cd communityhub
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/communityhub

JWT_SECRET=your_super_secret_key_change_this
JWT_EXPIRE=7d

# Email (Gmail — enable App Password in Google Account)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_16_char_app_password
EMAIL_FROM=CommunityHub <your_email@gmail.com>

# Admin (auto-created on first start)
ADMIN_EMAIL=admin@communityhub.com
ADMIN_PASSWORD=Admin@123456
ADMIN_NAME=System Admin
```

> **Gmail App Password**: Google Account → Security → 2-Step Verification → App passwords

### 4. Start MongoDB

```bash
# Local MongoDB
mongod

# OR use MongoDB Atlas connection string in MONGODB_URI
```

### 5. Start the server

```bash
# Development (auto-restart)
npm run dev

# Production
npm start
```

Server runs at: **http://localhost:5000**

---

## 🔐 Default Credentials

| Role     | Email                        | Password       |
|----------|------------------------------|----------------|
| Admin    | admin@communityhub.com       | Admin@123456   |

Residents and Security **self-register** via the landing page with email OTP verification.

---

## 🎭 User Roles & Access

### 🏠 Resident
- View dashboard with visitor stats, complaints, billing
- See pending visitor popup with approve/reject
- Full visitor history with search and filter
- Raise & track complaints (Open → Assigned → In Progress → Resolved)
- View current month bill, pay (simulated), download receipt, payment history

### 🛡️ Security Guard
- Add visitors with flat number and purpose
- Real-time notification sent to resident via Socket.IO
- See live today's log with approval status updates
- Full visitor history with filters

### 👑 Admin
- Complete dashboard with Chart.js analytics
- Manage all residents (activate/deactivate)
- View all visitor logs with advanced filters
- Manage all complaints (assign, update status, add notes)
- Monthly billing: view paid/pending, generate bills
- Analytics page with 4 charts (visitor trend, complaint category, status distribution, approval rate)

---

## 🔌 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/send-otp | Send OTP to email |
| POST | /api/auth/register/resident | Register resident |
| POST | /api/auth/register/security | Register security |
| POST | /api/auth/login | Login (all roles) |
| GET | /api/auth/me | Get current user |

### Visitors
| Method | Endpoint | Auth |
|--------|----------|------|
| GET | /api/visitors | All roles |
| POST | /api/visitors | Security only |
| PATCH | /api/visitors/:id/status | Resident/Admin |
| GET | /api/visitors/stats | All roles |

### Complaints
| Method | Endpoint | Auth |
|--------|----------|------|
| GET | /api/complaints | All roles |
| POST | /api/complaints | Resident only |
| PATCH | /api/complaints/:id | Admin only |
| GET | /api/complaints/stats | All roles |

### Payments
| Method | Endpoint | Auth |
|--------|----------|------|
| GET | /api/payments/current | Resident |
| POST | /api/payments/:id/pay | Resident |
| GET | /api/payments/history | Resident |
| GET | /api/payments/admin | Admin |
| POST | /api/payments/generate | Admin |

### Admin
| Method | Endpoint | Auth |
|--------|----------|------|
| GET | /api/admin/stats | Admin |
| GET | /api/admin/residents | Admin |
| PATCH | /api/admin/residents/:id/toggle | Admin |

### Notifications
| Method | Endpoint | Auth |
|--------|----------|------|
| GET | /api/notifications | All roles |
| PATCH | /api/notifications/mark-read | All roles |

---

## 🔴 Real-Time Events (Socket.IO)

| Event | Direction | Description |
|-------|-----------|-------------|
| `join` | Client → Server | Join personal room |
| `visitor_notification` | Server → Resident | New visitor at gate |
| `visitor_decision` | Server → Security | Resident approved/rejected |
| `new_complaint` | Server → Admin | New complaint raised |
| `complaint_update` | Server → Resident | Admin updated complaint |

---

## 🗄️ Database Models

### User
```
name, email, password (bcrypt), role, isVerified, isActive,
otp, otpExpiry, apartmentId, flatNumber, securityId, lastLogin
```

### Visitor
```
visitorName, phone, purpose, flatNumber, addedBy (Security),
residentId, status (pending/approved/rejected),
entryTime, decisionTime, decisionBy, auditLog[]
```

### Complaint
```
title, category, description, raisedBy (Resident),
status (open/assigned/in_progress/resolved),
assignedTo, priority, adminNotes, updates[]
```

### Payment
```
resident, month ("YYYY-MM"), year, amount, status,
paidAt, receiptId, breakdown {maintenance, water, electricity, security}
```

### Notification
```
recipient, type, title, message, isRead, data, link
```

---

## 🎨 Design System

The UI follows a premium SaaS design inspired by AWS Console, Stripe, and Linear:

- **Font**: Inter (body) + Plus Jakarta Sans (display)
- **Colors**: Blue gradient primary, clean neutrals, semantic status colors
- **Components**: Stat cards, data tables, modals, toasts, sidebar nav, notification panel, visitor popup
- **Animations**: Fade-in-up on page load, smooth transitions, bounce popup for visitors
- **Responsive**: Works on mobile (sidebar collapses), tablet, and desktop

---

## 🔒 Security Features

- **JWT** tokens with configurable expiry
- **bcrypt** password hashing (12 rounds)
- **Role-based access control** on all API routes
- **OTP email verification** (10-minute expiry)
- **Admin accounts** never publicly registerable
- **Token auto-invalidation** on expiry or account deactivation

---

## 📝 Notes

- **Email OTP**: If Nodemailer fails (e.g. no SMTP config), check the backend console — the OTP will be logged there for testing
- **Payment simulation**: No real payment gateway; clicking Pay Now marks bill as paid and generates a receipt ID
- **Demo login**: Use the demo buttons on the landing page to pre-fill credentials
