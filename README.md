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

## Application Screenshots

### 1. Dashboard

The dashboard provides an overview of webhook endpoints, incoming requests, delivery statistics, and recent activity.

![TraceBox Dashboard](docs/screenshots/dashboard.png)

### 2. Webhook Endpoints

View and manage webhook endpoints, including their receiving URLs and forwarding configuration.

![TraceBox Endpoints](docs/screenshots/endpoints.png)

### 3. Request Overview

Inspect captured webhook requests, their forwarding status, and delivery information.

![TraceBox Request Overview](docs/screenshots/request-overview.png)

### 4. Request Payload

View the captured request payload and inspect the JSON data received by TraceBox.

![TraceBox Request Payload](docs/screenshots/request-payload.png)

### 5. Retry Attempts

Review delivery attempts, failed deliveries, automatic retries, and manual replays.

![TraceBox Retry Attempts](docs/screenshots/retry-attempts.png)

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
├── docs/
│   └── screenshots/
│       ├── dashboard.png
│       ├── endpoints.png
│       ├── request-overview.png
│       ├── request-payload.png
│       └── retry-attempts.png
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

## AI Development Experience — Code0

Code0 was used as an AI-assisted development tool during the Frigga Cloud Software Developer Intern assessment. It helped analyse the project structure, understand implementation workflows, and identify testing and security considerations.

The following five activities were performed using Code0:

### Activity 1: Frontend Dependency Analysis

- **Files inspected:** `client/package.json`
- **Task:** Analyse frontend dependencies and development tools.
- **Code0 assistance:** Explained the roles of React, React Router, Axios, Socket.IO Client, Vite, and Tailwind CSS.
- **Independent verification:** Verified the reported package information against the actual package file using Node.js.
- **Outcome:** Improved understanding of the frontend technology stack and dependency structure.

### Activity 2: Backend Dependency Analysis

- **Files inspected:** `server/package.json`
- **Task:** Understand backend dependencies and execution scripts.
- **Code0 assistance:** Analysed Express, Mongoose, Axios, Socket.IO, JWT, bcrypt, Helmet, and other backend dependencies.
- **Independent verification:** Checked dependencies, development dependencies, and scripts directly using Node.js.
- **Outcome:** Improved understanding of backend package responsibilities and application setup.

### Activity 3: Incoming Webhook Workflow Analysis

- **Files inspected:** Webhook routes, controllers, retry services, Socket.IO services, and Request and Endpoint models.
- **Task:** Understand how incoming webhook requests are received, validated, stored, and processed.
- **Code0 assistance:** Explained endpoint validation, idempotency handling, MongoDB persistence, real-time notifications, forwarding orchestration, automatic retries, and manual replay.
- **Independent verification:** Reviewed the retry implementation, including retry limits, exponential backoff, and replay behaviour.
- **Outcome:** Gained a clearer understanding of the complete incoming webhook processing lifecycle.

### Activity 4: Webhook Forwarding and Security Analysis

- **Files inspected:** `forwardingService.js`, `retryService.js`, `ssrfGuard.js`, and related security utilities.
- **Task:** Understand webhook forwarding, destination validation, retryable failures, and security controls.
- **Code0 assistance:** Analysed Axios forwarding, SSRF protection, DNS validation, response handling, retry classification, and header sanitisation.
- **Independent verification:** Checked the actual source-file locations and reviewed the forwarding and retry implementations.
- **Outcome:** Improved understanding of forwarding security and identified potential areas for additional security review.

### Activity 5: Testing and Error Handling Analysis

- **Files inspected:** Backend services, webhook controllers, SSRF utilities, frontend pages, package files, and existing README documentation.
- **Task:** Analyse existing automated testing, error propagation, frontend error states, and testing gaps.
- **Code0 assistance:** Identified the absence of automated test files and test scripts, and highlighted missing automated coverage for retry logic, SSRF validation, idempotency, rate limiting, and delivery-attempt persistence.
- **Independent verification:** Compared the findings with the documented manual testing approach and reviewed the referenced source files.
- **Outcome:** Identified opportunities to improve reliability through automated unit tests, integration tests, and clearer frontend error handling.

### Responsible AI Usage and Verification

- Code0 was used for source-code analysis and technical understanding.
- Dependency information and retry behaviour were independently checked against the implementation.
- Existing manual testing was distinguished from automated testing.
- No source-code modifications were made as part of these five Code0 analysis activities.
- Potential security issues were treated as review observations rather than confirmed vulnerabilities without further testing.
- Final verification and development decisions remained the developer's responsibility.
