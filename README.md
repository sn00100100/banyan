# Banyan

Banyan is a relationship tracker. You add the people in your life (contacts), log the favors you give and receive, and Banyan gives each relationship a bond score that grows through five stages:

```
Seed -> Sprout -> Tree -> Grove -> Banyan
```

It also suggests who to reach out to next, with ideas based on the weather, local events and upcoming holidays.

---

## Team Members
* Senaehk Nou
* Yixu Chen
* Allen Chau
* Kevin Qi

---

## Deployment URL

https://banyan-p5kf.onrender.com

Note: the free hosting tier sleeps after about 15 minutes with no traffic. The first request after that can take about 1 minute.

---

## Features

- **Sign up and log in**: passwords are hashed, and login returns a token.
- **Contacts**: add, view, edit and delete the people you track.
- **Favors**: log favors given or received, sized small, medium or large.
- **Bond score**: a 0 to 100 score and a growth stage for each contact. The score drops if you don't keep in touch.
- **"You owe" flag**: shows when you have received more favors than you have given.
- **Follow-ups**: lists contacts you planned to check in with today or earlier.
- **Suggestions**: who to contact next, with a weather idea, a local event and the next holiday.
- **Live updates**: changes appear on screen without a page refresh, even across browser tabs.
- **Admin page**: admins manage users and change how the bond score is calculated.

---

## Tech Stack

| Part | Tool |
|---|---|
| Runtime | Node.js |
| Web framework | Express |
| Database | MongoDB Atlas |
| Database library | Mongoose |
| Login tokens | JSON Web Tokens (JWT) |
| Password hashing | bcrypt |
| Live updates | Socket.IO |
| Frontend | HTML, JavaScript and Bootstrap (in `public/`) |
| Hosting | Render |

---

## APIs Used

| API | Type | What it is used for |
|---|---|---|
| Banyan REST API | Private (needs a JWT) | Our own API: users, contacts, favors, bond scores, suggestions |
| Open-Meteo | Public (no key) | Weather forecast for a contact's city |
| Ticketmaster Discovery | Public (needs an API key) | Local events in a contact's city |
| Nager.Date | Public (no key) | Upcoming public holidays by country |

---

## Database and Data Model

The app uses **MongoDB Atlas**, a cloud-hosted MongoDB database. Data lives in 4 collections:

| Collection | What it holds | Main fields |
|---|---|---|
| User | People who log in | `name`, `email` (unique), `role` (`user` or `admin`), `passwordHash` |
| Contact | People a user tracks | `owner`, `name`, `relationship`, `city`, `birthday`, `followUpAt`, `bondScore`, `stage`, `owes`, `lastInteractionAt` |
| Favor | One favor between a user and a contact | `owner`, `contact`, `direction` (`given` or `received`), `size` (`small`, `medium`, `large`), `note`, `occurredAt` |
| ScoringWeights | Admin settings for the bond score | `small` (default 1), `medium` (3), `large` (5), `decayPerWeek` (2) |

How they connect:

```
User --owns--> Contact --has--> Favor
```

---

## Authentication and Authorization

### Authentication (who are you?)

1. On register, the password is hashed with bcrypt. The real password is never stored.
2. On login, the server checks the password and returns a JWT that lasts 7 days.
3. The frontend sends the token with every request in this header:
   ```
   Authorization: Bearer <token>
   ```
4. Missing or invalid token: the server returns **401 Unauthorized**.

### Authorization (what are you allowed to do?)

Every user has one role:

| Role | Can do |
|---|---|
| `user` | Manage only their own account, contacts and favors |
| `admin` | Everything a user can, plus manage all users and change scoring weights |

Three middleware functions (code that runs before the route handler) enforce this:

| Middleware | What it checks | If it fails |
|---|---|---|
| `verifyToken` | The JWT is present and valid | 401 Unauthorized |
| `requireRole('admin')` | The user is an admin | 403 Forbidden |
| `requireOwnership` | The contact or favor belongs to the user | 404 Not Found |

---

## Environment Variables

Create a file named `.env` in the project root (the same folder as `server.js`). Never commit this file.

```
JWT_SECRET=<replace with a long random secret>
MONGODB_URI=<replace with your MongoDB Atlas connection string>
ADMIN_EMAIL=<replace with the admin login email>
ADMIN_PASSWORD=<replace with the admin login password>
TICKETMASTER_API_KEY=<replace with your Ticketmaster API key>
```

| Variable | What it is for |
|---|---|
| `JWT_SECRET` | Signs and checks login tokens |
| `MONGODB_URI` | Connects to the database |
| `ADMIN_EMAIL` | Email for the first admin account |
| `ADMIN_PASSWORD` | Password for the first admin account |
| `TICKETMASTER_API_KEY` | Allows calls to the Ticketmaster API |
| `PORT` (optional) | Server port. Defaults to `5000` |

---

## Run It Locally

You need: Node.js, a MongoDB Atlas database and a Ticketmaster API key.

**1. Clone the repo**

```bash
git clone <replace with repo URL>
cd banyan
```

Check: you are inside the project folder and `server.js` is listed when you run `ls`.

**2. Install packages**

```bash
npm install
```

Check: a `node_modules/` folder now exists.

**3. Create `.env`**

Follow the Environment Variables section above.

Check: `.env` sits next to `server.js`.

**4. Create the admin account**

```bash
node script/createAdmin.js
```

Check: it prints the admin's `id`, `email` and `role: 'admin'`.

**5. Start the server**

```bash
npm start
```

Check: the terminal shows:

```
Server running on port 5000
MongoDB connected: ...
```

**6. Open the app**

Go to `http://localhost:5000` in your browser.

Check: the login page loads. Register a user and you land on the home page.

---

## API Endpoints

Base URL: `http://localhost:5000` locally, or the deployment URL.

- **Token** = needs the `Authorization: Bearer <token>` header.
- **Admin** = needs a token from an admin account.

### Auth (no token needed)

| Method | Endpoint | What it does |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in and get a JWT |

### My Account (token)

| Method | Endpoint | What it does |
|---|---|---|
| GET | `/api/users/me` | View my account |
| PATCH | `/api/users/me` | Update my account |
| DELETE | `/api/users/me` | Delete my account |

### Contacts (token)

| Method | Endpoint | What it does |
|---|---|---|
| POST | `/api/contacts` | Add a contact |
| GET | `/api/contacts` | List my contacts |
| GET | `/api/contacts/follow-ups` | List contacts due for a follow-up |
| GET | `/api/contacts/:id` | View one contact |
| PATCH | `/api/contacts/:id` | Edit a contact |
| DELETE | `/api/contacts/:id` | Delete a contact |
| GET | `/api/contacts/:id/bond` | Get bond score, stage and owes flag |

### Favors (token)

| Method | Endpoint | What it does |
|---|---|---|
| POST | `/api/favors` | Log a favor |
| GET | `/api/favors` | List my favors |
| GET | `/api/favors/:id` | View one favor |
| PATCH | `/api/favors/:id` | Edit a favor |
| DELETE | `/api/favors/:id` | Delete a favor |

### Outside Data and Suggestions (token)

| Method | Endpoint | What it does |
|---|---|---|
| GET | `/api/weather?city=Chicago` | Weather forecast (Open-Meteo) |
| GET | `/api/events?city=Chicago` | Local events (Ticketmaster). Optional: `startDate`, `endDate` (YYYY-MM-DD), `category` |
| GET | `/api/holidays/next?country=US` | Next public holidays (Nager.Date) |
| GET | `/api/suggestions?country=US` | Who to contact next, with ideas. Optional: `contactId` |

### Admin (admin token)

| Method | Endpoint | What it does |
|---|---|---|
| GET | `/api/admin/users` | List all users |
| PATCH | `/api/admin/users/:id/role` | Change a user's role |
| DELETE | `/api/admin/users/:id` | Delete a user |
| GET | `/api/admin/scoring-weights` | View bond score weights |
| PUT | `/api/admin/scoring-weights` | Change bond score weights |

### Live Updates (Socket.IO)

- Connect with the JWT: `io({ auth: { token } })`.
- Each user receives only their own updates.
- Events sent: `contact:*`, `favor:*`, `bond:updated`.

---

## Project Structure

```
banyan/
|-- server.js          Starts Express and Socket.IO, mounts routes
|-- db.js              Connects to MongoDB
|-- socket.js          Socket.IO setup (JWT check, one room per user)
|-- changeNotifier.js  Sends live updates when data changes
|-- routes/            Maps each URL to a controller
|-- middleware/        verifyToken, requireRole, requireOwnership
|-- controllers/       Checks input, sends status codes
|-- services/          Business logic, database calls, outside API calls
|-- models/            Mongoose schemas (data shapes)
|-- script/            createAdmin, seed, verify
|-- public/            Frontend pages (login, home, contact, admin)
```

How one request travels through the code:

```
Browser -> route -> middleware (token, role, owner) -> controller -> service -> MongoDB -> JSON response
```

---

## Known Limitations

- The free hosting tier sleeps when idle, so the first load can be slow.
- Ticketmaster limits how many requests we can make. Too many at once returns **429 Too Many Requests**.
- **Weather is missing from suggestions on the deployed app.** On Render, Open-Meteo returns **429 Too Many Requests**, even though the same code works locally and our own usage is small (successful results are cached for 30 minutes). Our best guess, not yet confirmed, is that Open-Meteo's free tier has no API key and limits by IP address, and Render's free plan shares outgoing IPs between many apps. Suggestions still return the ranking, reason, event and holiday, because each outside API call is wrapped in `tryOrNull`, so `activity` comes back as `null`. Possible fixes: an Open-Meteo API key, a host with a dedicated outgoing IP, or a backup weather provider.
