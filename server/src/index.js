import 'dotenv/config'
import connectDB from './config/database.js'
import app from './app.js'
import { startDeadlineReminder } from './jobs/deadlineReminder.js'

const port = process.env.PORT || 3000

const start = async () => {
  try {
    // Connect to MongoDB
    await connectDB()

    // Start deadline reminder scheduler
    startDeadlineReminder()

    // Start Express server
    app.listen(port, () => {
      console.log(`Server running on port ${port}`)
    })

  } catch (error) {
    console.error('Failed to start server:', error.message)
    process.exit(1)
  }
}

start()