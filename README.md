# TraceBox – Webhook Inspection & Debugging Platform

TraceBox is a MERN-stack application that helps developers capture, inspect, debug, and forward incoming webhook requests. It provides real-time request monitoring, automatic retries, and manual replay of failed deliveries.

## Features

- **Webhook endpoints:** Create, configure, pause, and manage webhook endpoints.
- **Request inspection:** Inspect HTTP methods, headers, query parameters, and request bodies.
- **Real-time monitoring:** Receive live request updates using Socket.IO.
- **Automatic retries:** Retry transient delivery failures with configurable limits.
- **Manual replay:** Replay previously captured requests.
- **Delivery history:** View individual delivery attempts and their outcomes.
- **Security:** JWT authentication, password hashing, sensitive-header redaction, and SSRF protection.
- **Dashboard:** Monitor request activity and delivery statistics.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt |
| Real-time communication | Socket.IO |
| HTTP forwarding | Axios |

## Architecture

```text
React Frontend
      |
      | REST API / Socket.IO
      v
Node.js + Express Backend
      |
      +---- Authentication & Middleware
      |
      +---- Webhook Controllers
      |
      +---- Forwarding & Retry Services
      |
      +---- MongoDB (Mongoose)
      |
      +---- Destination Webhook URLs
```

## Project Structure

```text
tracebox/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   └── services/
│   ├── .env.example
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   ├── .env.example
│   └── package.json
│
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js 20.19.0 or later
- MongoDB running locally or an accessible MongoDB connection
- npm

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/vaish12345678/tracebox.git
cd tracebox
```

### 2. Configure the backend

```bash
cd server
npm install
```

Create your local environment file:

```powershell
Copy-Item .env.example .env
```

Configure the values in `server/.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/tracebox
JWT_SECRET=your_secure_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
PUBLIC_BASE_URL=http://localhost:5000
MAX_PAYLOAD_SIZE=2mb
FORWARD_TIMEOUT_MS=8000
MAX_RESPONSE_BODY_BYTES=65536
MAX_RETRY_ATTEMPTS=3
RETRY_BASE_DELAY_MS=1000
ALLOW_LOCAL_FORWARDING=false
```

Start the backend:

```bash
npm run dev
```

Backend URL: `http://localhost:5000`

### 3. Configure the frontend

Open another terminal:

```bash
cd client
npm install
```

Create the frontend environment file:

```powershell
Copy-Item .env.example .env
```

Frontend environment values:

```env
VITE_API_URL=http://localhost:5000
VITE_SOCKET_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

Frontend URL: `http://localhost:5173`

## Example Webhook Request

After registering and creating a webhook endpoint, send a POST request to:

```http
POST http://localhost:5000/hooks/YOUR_ENDPOINT_ID
Content-Type: application/json
```

Example body:

```json
{
  "event": "payment.success",
  "paymentId": "PAY-12345",
  "amount": 1500,
  "currency": "INR"
}
```

TraceBox captures the incoming request, stores it, and forwards it to the configured destination.

## Testing and Verification

The following workflows have been manually tested:

| Workflow | Result |
|---|---|
| User registration and login | Passed |
| Webhook endpoint creation | Passed |
| POST request capture | Passed |
| GET, PUT and DELETE request handling | Passed |
| Successful webhook forwarding | Passed |
| Automatic retries for HTTP 500 failures | Passed |
| Manual replay | Passed |
| Real-time request updates | Passed |
| Pausing and reactivating endpoints | Passed |
| Invalid endpoint handling | Passed |
| Sensitive header redaction | Passed |
| SSRF protection for loopback destinations | Passed |
| Frontend production build | Passed |
| Backend dependency security audit | 0 vulnerabilities |
| Frontend dependency security audit | 0 vulnerabilities |

## Security Considerations

- Passwords are hashed using bcrypt.
- Protected API routes use JWT authentication.
- Sensitive headers are redacted before storage and display.
- Private, loopback, and link-local destination addresses are blocked by default.
- Forwarding timeouts and payload limits are configurable.
- Local forwarding is disabled by default.

## Known Limitations

- The application currently requires local setup of MongoDB and the frontend/backend services.
- Delivery retries are limited by the configured retry policy.
- Production deployment, monitoring, and persistent background-job infrastructure require further work.
- Local forwarding is disabled by default for security.

## Developer

**Vaishnavi Ambhore**

- GitHub: https://github.com/vaish12345678
- LinkedIn: https://linkedin.com/in/vaishnavi-ambhore-157131335
- Portfolio: https://vaishnaviiportfolio.netlify.app

## AI Development Experience

This project was developed with AI-assisted tooling as part of the Frigga Cloud Software Developer Intern assessment. Code0 activities, independent verification, and outcomes will be documented here based on actual completed interactions.