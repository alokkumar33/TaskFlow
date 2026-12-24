
# TaskFlow – Student Task Management System

A full-stack task management application designed to help students organize their daily activities, manage deadlines, track progress, and receive browser notifications.

## 🚀 Features

- **Task Management:** Create, view, edit, and delete tasks.
- **Priority Management:** Organize tasks by Low, Medium, and High priority.
- **Task Status:** Track tasks as Pending, In Progress, or Completed.
- **Dashboard:** View total tasks and task status statistics.
- **Progress Tracking:** Monitor overall task completion percentage.
- **Task Analytics:** Visualize task distribution using charts.
- **Search and Filter:** Find tasks by title and filter by status.
- **Kanban Board:** View tasks in separate status columns.
- **Deadline Management:** Set due dates for tasks.
- **Custom Reminders:** Schedule date and time-based reminders.
- **Browser Notifications:** Receive push notifications for reminders and deadlines.
- **Responsive UI:** Use the application on desktop and mobile screens.

## 🛠️ Tech Stack

### Frontend
- React.js
- Vite
- Tailwind CSS
- Recharts
- JavaScript

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- Web Push API

### Tools
- Visual Studio Code
- Git and GitHub
- MongoDB Atlas
- Microsoft Edge / Google Chrome

## 📁 Project Structure

```text
TaskFlow/
├── client/
│   ├── public/
│   │   └── sw.js
│   ├── src/
│   │   ├── assets/
│   │   ├── utils/
│   │   │   └── pushNotifications.js
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── jobs/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── app.js
│   │   └── index.js
│   ├── .env.example
│   └── package.json
│
├── database/
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/alokkumar33/TaskFlow.git
```

### 2. Open the Project

```bash
cd TaskFlow/temp
```

### 3. Install Frontend Dependencies

```bash
cd client
npm install
```

### 4. Install Backend Dependencies

Open another terminal:

```bash
cd server
npm install
```

### 5. Configure Environment Variables

Create a `.env` file inside the `server` folder.

Add the following configuration:

```env
PORT=3000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

MONGO_URI=your_mongodb_connection_string

VAPID_PUBLIC_KEY=your_vapid_public_key
VAPID_PRIVATE_KEY=your_vapid_private_key
VAPID_SUBJECT=mailto:your_email@example.com
```

Replace the placeholder values with your own credentials.

**Important:** Never upload your `.env` file or private keys to GitHub.

### 6. Run the Backend

From the server directory:

```bash
npm run dev
```

The backend runs at:

```text
http://localhost:3000
```

### 7. Run the Frontend

Open another terminal:

```bash
cd client
npm run dev
```

Open the application:

```text
http://localhost:5173
```

## 🔗 API Endpoints

### Task APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/tasks` | Get all tasks |
| GET | `/api/tasks/dashboard` | Get dashboard statistics |
| GET | `/api/tasks/:id` | Get a task by ID |
| POST | `/api/tasks` | Create a task |
| PUT | `/api/tasks/:id` | Update a task |
| DELETE | `/api/tasks/:id` | Delete a task |

### Notification APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/notifications/public-key` | Get VAPID public key |
| POST | `/api/notifications/subscribe` | Save push subscription |
| POST | `/api/notifications/test` | Send test notification |

### Health Check

```text
GET /api/health
```

## 🔔 Notification System

TaskFlow uses the browser's Push API and Service Workers to deliver notifications.

The backend uses Web Push and VAPID keys to send notifications to subscribed browsers.

The reminder scheduler checks for scheduled reminders and upcoming deadlines.

To receive notifications:
1. Open TaskFlow in a supported browser.
2. Click **Enable Notifications**.
3. Allow notification permission.
4. Create a task with a custom reminder.
5. Keep the backend server running.

## 📸 Screenshots

### Dashboard
![TaskFlow Dashboard](screenshots/dashboard.png)

### My Tasks
![My Tasks](screenshots/my-tasks.png)

### Kanban Board
![Kanban Board](screenshots/kanban-board.png)


## 🤖 AI-Assisted Development Experience

AI coding assistance was used during development to support implementation, debugging, and understanding of the application.

Development activities included:

- Understanding and improving the React component structure.
- Implementing and debugging task management API integration.
- Working on browser push notifications and reminder functionality.
- Improving dashboard layout and task card styling.
- Reviewing errors and testing application behaviour.

## 🤖 AI-Assisted Development Experience (CodeZero)

I used the CodeZero VS Code extension during TaskFlow development for coding assistance, debugging, implementation guidance, and reviewing existing configurations.

### Specific Development Activities

1. **Backend API Development:** Used CodeZero to generate and review task routes and controller structures for CRUD operations.

2. **Task Validation:** Used CodeZero to help implement and debug validation for task titles, priority levels, status values, and dates.

3. **Dashboard Statistics:** Used CodeZero to work on backend dashboard statistics for total, pending, in-progress, and completed tasks.

4. **Backend Debugging:** Used CodeZero to investigate issues involving ES module imports and exports, MongoDB ObjectId validation, and controller implementation.

5. **Frontend Setup Verification:** Used CodeZero to inspect and verify the React, Vite, and Tailwind CSS configuration.

### Independent Verification

I reviewed the AI-generated suggestions, checked the relevant source code, ran the application, tested API endpoints, verified MongoDB connectivity, and tested task operations and browser notifications.

AI assistance was used as a development aid. I reviewed and tested the implementation rather than relying blindly on generated code.

## 👨‍💻 Author

**Alok Kumar Sahu**

B.Tech – Information Technology

GitHub: [alokkumar33](https://github.com/alokkumar33)

Project Repository: [TaskFlow](https://github.com/alokkumar33/TaskFlow)

---

If you find this project useful, feel free to explore the repository.
