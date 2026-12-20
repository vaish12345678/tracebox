# TraceBox — Webhook Inspection & Debugging Platform

TraceBox is a MERN-based webhook inspection and debugging platform that allows developers to capture incoming HTTP requests, inspect payloads and headers, forward requests to destination URLs, monitor delivery attempts, and replay failed requests.

It is designed to make webhook integration testing and debugging easier during development.

## Features

- **Webhook Capture:** Receive and inspect incoming HTTP requests.
- **Request Inspection:** View request methods, headers, query parameters, and JSON payloads.
- **Webhook Forwarding:** Forward captured requests to configured destination URLs.
- **Automatic Retries:** Retry failed deliveries with configurable retry attempts.
- **Manual Replay:** Manually replay previously captured requests.
- **Real-Time Updates:** Receive live request updates using Socket.IO.
- **Endpoint Management:** Create, configure, pause, and reactivate webhook endpoints.
- **Authentication:** User registration and login with JWT authentication and bcrypt password hashing.
- **Dashboard:** Monitor webhook activity and delivery statistics.
- **Security:** SSRF protection blocks private, loopback, and link-local IP addresses.
- **Header Redaction:** Protect sensitive headers in captured request information.

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt |
| Real-Time Communication | Socket.IO |
| HTTP Forwarding | Axios |
| Security | Helmet, input validation, SSRF protection |

## Architecture

```text
Developer / External Service
          |
          v
    TraceBox Webhook URL
          |
          v
   Express Backend API
          |
     +----+------+
     |           |
     v           v
  MongoDB    Forwarding Service
                 |
          +------+------+
          |             |
          v             v
      Destination    Retry Logic
          |
          v
     Delivery History

React Frontend <---- Socket.IO ----> Backend
       |
       v
  REST API / JWT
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
│   │   ├── services/
│   │   └── utils/
│   ├── package.json
│   └── .env.example
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   └── server.js
│   ├── package.json
│   └── .env.example
│
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js 22 or a compatible supported version
- npm
- MongoDB running locally or a MongoDB connection URI
- Postman (recommended for testing webhook requests)

## Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd tracebox
```

### 2. Configure the backend

```bash
cd server
npm install
```

Create your environment file:

```bash
cp .env.example .env
```

On Windows PowerShell, use:

```powershell
Copy-Item .env.example .env
```

Configure the following variables in `server/.env`:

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

Generate a secure JWT secret and never commit your actual `.env` file.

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

Create the frontend environment file using the provided `.env.example` and configure its variables as required.

Start the frontend:

```bash
npm run dev
```

Frontend URL: `http://localhost:5173`

## How to Use TraceBox

1. Register an account and log in.
2. Create a webhook endpoint.
3. Configure its destination URL.
4. Copy the generated webhook URL.
5. Send an HTTP request to that URL using Postman or another service.
6. Inspect the captured request in TraceBox.
7. Monitor its forwarding status and delivery attempts.
8. Replay failed requests when needed.

Example webhook request:

```http
POST http://localhost:5000/hooks/YOUR_ENDPOINT_ID
Content-Type: application/json
```

Example JSON payload:

```json
{
  "event": "payment.success",
  "paymentId": "PAY-2026-001",
  "amount": 1500,
  "currency": "INR"
}
```

## Testing and Verification

The following workflows have been manually tested:

| Test | Result |
|---|---|
| User registration and login | Passed |
| MongoDB connection | Passed |
| Endpoint creation | Passed |
| Incoming webhook capture | Passed |
| Successful HTTP forwarding | Passed |
| Automatic retries after HTTP 500 | Passed |
| Manual replay | Passed |
| Successful replay after destination recovery | Passed |
| Real-time request updates | Passed |
| SSRF protection | Passed |

A failed delivery configured with three retries produced four automatic delivery attempts (one initial attempt and three retries). Manual replay attempts were recorded separately.

Frontend and backend dependency audits were also verified with zero reported vulnerabilities after dependency updates. The frontend production build completed successfully.

## Screenshots and Demo

Add screenshots showing:

- Dashboard
- Endpoint management
- Request inspection
- Delivery attempts and retry history
- Successful forwarding
- Real-time request updates

Demo video: Add your demo link here.

## AI-Assisted Development — Code0

Code0 development activities must be documented based on actual usage and independent verification.

For each activity, record:

| Activity | Code0 assistance | Independent verification | Outcome |
|---|---|---|---|
| 1 | Add actual completed activity | What I checked | Verified result |
| 2 | Add actual completed activity | What I checked | Verified result |
| 3 | Add actual completed activity | What I checked | Verified result |

Do not include activities that were not actually performed using Code0.

## Known Limitations

- Local development currently requires a running MongoDB instance or configured MongoDB connection.
- Webhook forwarding depends on the availability of the configured destination service.
- This project is intended as a development and debugging tool; production deployment requires additional operational testing and configuration.

## Author

**Vaishnavi Ambhore**

Computer Engineering Student | Full Stack Developer

- GitHub: https://github.com/vaish12345678
- LinkedIn: https://linkedin.com/in/vaishnavi-ambhore-157131335
- Portfolio: https://vaishnaviiportfolio.netlify.app

---

Built as a practical MERN application for webhook inspection, debugging, and delivery monitoring.
