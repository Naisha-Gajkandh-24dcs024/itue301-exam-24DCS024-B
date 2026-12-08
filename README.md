# MediSlot — Clinic Appointment Booking System

**Course:** ITUE301: Advanced Web Development Frameworks (CHARUSAT — CSPIT)  
**Set:** Set B  
**Repository:** `itue301-exam-24DCS024-A`

MediSlot is a multi-speciality clinic appointment booking and care-coordination platform. Patients can browse specialists, book conflict-free 30-minute consultation slots (in-person or video at 80% fee), filter and cancel bookings, while doctors can manage availability and advance patients through the consultation lifecycle.

---

## Technology Stack

- **Frontend:** React 18 (Vite), React Router DOM, Context API (`AuthContext`), `@google/model-viewer` (3D `.glb` showcase), CSS3, Fetch API
- **Backend:** Node.js, Express.js, `jsonwebtoken`, `bcrypt`, `node-cache`, Node.js `EventEmitter`
- **Database:** MongoDB with Mongoose ODM

---

## Folder Structure

```text
itue301-exam-24DCS024-A/
├── .env.example
├── .gitignore
├── README.md
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   │   ├── appointmentController.js
│   │   ├── authController.js
│   │   ├── doctorController.js
│   │   └── notificationController.js
│   ├── events/appointmentEvents.js
│   ├── listeners/reminderListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   └── User.js
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   ├── doctorRoutes.js
│   │   └── notificationRoutes.js
│   ├── utils/cache.js
│   ├── package.json
│   ├── seed.js
│   └── server.js
├── postman/
│   └── MediSlot_ITUE301_Collection.json
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── public/models/
    │   ├── medicine-pills.glb
    │   └── stethoscope.glb
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── components/
        │   ├── AppointmentCard.jsx
        │   ├── AppointmentDetailDrawer.jsx
        │   ├── ConsultationEditorModal.jsx
        │   ├── InteractiveModel3D.jsx
        │   ├── NavBar.jsx
        │   ├── NotificationBell.jsx
        │   └── ProtectedRoute.jsx
        ├── context/AuthContext.jsx
        ├── utils/printConsultationSummary.js
        └── pages/
            ├── BookAppointmentPage.jsx
            ├── DoctorPanel.jsx
            ├── HealthRecordsPage.jsx
            ├── LoginPage.jsx
            ├── MyAppointmentsPage.jsx
            └── PatientDashboardPage.jsx
```

---

## Environment Variables

Copy `.env.example` values into `backend/.env` and `frontend/.env` (never commit real `.env` files):

- `MONGO_URI`: MongoDB connection string (e.g. `mongodb://127.0.0.1:27017/medislot`)
- `JWT_SECRET`: Secret key used to sign/verify 1-hour JWT tokens
- `PORT`: Backend server port (`5000`)
- `VITE_API_URL`: Backend base URL for Vite (`http://localhost:5000/api/v1`)

---

## MongoDB Setup, Seeding & Running Locally

### 1. Start MongoDB
Ensure MongoDB Server is running locally on `127.0.0.1:27017`.

### 2. Backend Setup & Startup
```bash
cd backend
npm install
npm run seed    # Seeds 4 doctors (1 unavailable), doctor@medislot.in, and patient@medislot.in
npm start       # Starts Express server via `node server.js` on http://localhost:5000
```

### 3. Frontend Setup & Startup
```bash
cd frontend
npm install
npm run dev     # Starts Vite dev server on http://localhost:5173
```

### Seeded Accounts
- **Patient:** `patient@medislot.in` / `Patient@123`
- **Doctor:** `doctor@medislot.in` / `Doctor@123`

---

## REST API Endpoints (`/api/v1`)

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public | Register a patient (`bcrypt` hash, role forced to `patient`) |
| `POST` | `/api/v1/auth/login` | Public | Verify password and issue 1h JWT (`{ id, role }`) |
| `GET` | `/api/v1/doctors` | Public | List doctors with fees (`node-cache` 60s TTL, `X-Cache` header) |
| `PATCH` | `/api/v1/doctors/:id` | Doctor | Toggle `isAvailable` and invalidate `doctors:all` cache |
| `POST` | `/api/v1/appointments` | Patient | Book appointment (server fee, clash check, emits `appointment-booked`) |
| `GET` | `/api/v1/appointments/my` | Patient | List logged-in patient's appointments (newest first, populated doctor) |
| `GET` | `/api/v1/appointments/doctor` | Doctor | List clinic appointments for the Doctor Panel |
| `GET` | `/api/v1/appointments/:id` | Owner / Doctor | Fetch full appointment & consultation record |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner | Cancel own `booked` appointment (`403` if not owner) |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor | Advance status: `booked` → `checked-in` → `in-consultation` → `completed` |
| `PUT` | `/api/v1/appointments/:id/consultation` | Doctor | Save consultation notes, medicines, care/precautions & follow-up |
| `GET` | `/api/v1/notifications` | Authenticated | List user notifications and unread count |
| `PATCH` | `/api/v1/notifications/:notifId/read` | Authenticated | Mark a notification as read |
| `PATCH` | `/api/v1/notifications/read-all` | Authenticated | Mark all notifications as read |

### Authentication & Middleware Pipeline
Every request passes through `requestLogger` (`[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]`). Protected routes pass through `authGuard` (verifies `Authorization: Bearer <token>` and attaches `req.user = { id, role }`), and role-restricted routes pass through `authorize(...roles)`. `POST /api/v1/appointments` also runs `validateAppointment` before any database call.

---

## Richardson Maturity Model (Task 3)

MediSlot reaches **Level 2** of the Richardson Maturity Model. It models distinct resource URIs (`/api/v1/doctors`, `/api/v1/appointments`) and uses standard HTTP verbs (`GET`, `POST`, `PATCH`) along with semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without implementing Level 3 HATEOAS hypermedia links.

---

## Lazy-Loading Bundle Size Comparison (Task 2)

| Build Configuration | Main JS Bundle (`index-*.js`) | Lazy `DoctorPanel` Chunk | Notes |
| --- | --- | --- | --- |
| Before `React.lazy` | `[Pending baseline build]` | None | Measure if built with eager import |
| After `React.lazy` + `Suspense` | `1,306.16 kB` (gzip: `371.83 kB`, includes `@google/model-viewer`) | `16.91 kB` (gzip: `4.72 kB`) | Verified via `npm run build` (`DoctorPanel-B6S42EXX.js`) |

---

## Cache Performance Evidence (Task 5b)

Measured in Postman for `GET /api/v1/doctors`:

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| 1 | `[Pending Postman run]` | `[Pending Postman run]` |
| 2 | `[Pending Postman run]` | `[Pending Postman run]` |
| 3 | `[Pending Postman run]` | `[Pending Postman run]` |
| **Average** | **`[Pending]` ms** | **`[Pending]` ms** |

*Interpretation:* `[Add one-sentence interpretation after recording Postman MISS vs HIT averages.]`

---

## Scaling Analysis — 3 Backend Instances (Task 5d)

Running three Express instances behind a load balancer breaks stateful in-memory assumptions: (1) `node-cache` lives in each process's RAM, so invalidating `doctors:all` on one instance leaves stale data on the other two; (2) the in-process `EventEmitter` only notifies listeners on the instance that handled the request and drops queued reminders if that instance restarts; and (3) a read-then-write slot-clash check across instances suffers from a race condition where two concurrent requests both see the slot as free and double-book it. To make the service stateless and horizontally scalable, replace `node-cache` with a shared **Redis** cache, replace the in-process `EventEmitter` with a durable message broker (**BullMQ/Redis** or **RabbitMQ**), and enforce slot uniqueness atomically in MongoDB using a **partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` where `status: { $ne: 'cancelled' }` (or a MongoDB transaction).
