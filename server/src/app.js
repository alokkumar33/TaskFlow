
import express from 'express'
import cors from 'cors'
import morgan from 'morgan'

import taskRoutes from './routes/taskRoutes.js'
import notificationRoutes from './routes/notificationRoutes.js'

import {
  notFound,
  errorHandler,
} from './middleware/errorHandler.js'

const app = express()

// Allow the React frontend to communicate with the backend
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  })
)

// Parse incoming JSON request bodies
app.use(express.json())

// Log HTTP requests during development
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'))
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' })
})

// Task API routes
app.use('/api/tasks', taskRoutes)

// Notification API routes
app.use('/api/notifications', notificationRoutes)

// Handle unknown routes
app.use(notFound)

// Central error handler (must be last)
app.use(errorHandler)

export default app
