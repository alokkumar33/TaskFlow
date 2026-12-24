
import cron from 'node-cron'
import Task from '../models/Task.js'
import PushSubscription from '../models/PushSubscription.js'
import webpush from '../config/webPush.js'

function getDateInIndia(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)

  const values = Object.fromEntries(
    parts.map(part => [part.type, part.value])
  )

  return `${values.year}-${values.month}-${values.day}`
}

function getNextDate(dateString) {
  const date = new Date(`${dateString}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + 1)
  return date.toISOString().slice(0, 10)
}

function getDayRange(dateString) {
  return {
    $gte: new Date(`${dateString}T00:00:00.000Z`),
    $lt: new Date(`${getNextDate(dateString)}T00:00:00.000Z`),
  }
}

// Send notification to all saved browser subscriptions
async function sendPushNotification(task, title, body, reminderKey) {
  const subscriptions = await PushSubscription.find()

  console.log('Saved push subscriptions:', subscriptions.length)

  for (const subscription of subscriptions) {
    if ((subscription.reminderKeys || []).includes(reminderKey)) {
      console.log(`Reminder already sent: ${task.title}`)
      continue
    }

    try {
      await webpush.sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: subscription.keys,
        },
        JSON.stringify({
          title,
          body,
          url: '/',
        })
      )

      await PushSubscription.updateOne(
        { _id: subscription._id },
        {
          $addToSet: {
            reminderKeys: reminderKey,
          },
        }
      )

      console.log(`Notification sent successfully: ${task.title}`)

    } catch (error) {
      console.error(
        `Push notification failed for "${task.title}":`,
        error.statusCode || error.message
      )

      if (error.statusCode === 404 || error.statusCode === 410) {
        await PushSubscription.deleteOne({
          _id: subscription._id,
        })
      }
    }
  }
}

// Existing deadline reminders
async function checkDeadlineReminders() {
  const today = getDateInIndia()
  const tomorrow = getNextDate(today)

  const upcomingTasks = await Task.find({
    dueDate: getDayRange(tomorrow),
    status: { $ne: 'Completed' },
  })

  const dueTodayTasks = await Task.find({
    dueDate: getDayRange(today),
    status: { $ne: 'Completed' },
  })

  const overdueTasks = await Task.find({
    dueDate: {
      $lt: new Date(`${today}T00:00:00.000Z`),
    },
    status: { $ne: 'Completed' },
  })

  console.log('Upcoming tasks:', upcomingTasks.length)
  console.log('Tasks due today:', dueTodayTasks.length)
  console.log('Overdue tasks:', overdueTasks.length)

  for (const task of upcomingTasks) {
    const dueDate = task.dueDate.toISOString().slice(0, 10)

    await sendPushNotification(
      task,
      'Upcoming Deadline',
      `"${task.title}" is due tomorrow.`,
      `${task._id}-upcoming-${dueDate}`
    )
  }

  for (const task of dueTodayTasks) {
    const dueDate = task.dueDate.toISOString().slice(0, 10)

    await sendPushNotification(
      task,
      'Task Due Today',
      `"${task.title}" is due today!`,
      `${task._id}-today-${dueDate}`
    )
  }

  for (const task of overdueTasks) {
    await sendPushNotification(
      task,
      'Overdue Task',
      `"${task.title}" is overdue. Please complete it.`,
      `${task._id}-overdue-${today}`
    )
  }
}

// New custom reminder checker
async function checkCustomReminders() {
  const now = new Date()

  const dueReminders = await Task.find({
    reminderAt: {
      $lte: now,
      $ne: null,
    },
    status: { $ne: 'Completed' },
  })

  console.log('Custom reminders due:', dueReminders.length)

  for (const task of dueReminders) {
    const reminderKey = `${task._id}-custom-${task.reminderAt.getTime()}`

    await sendPushNotification(
      task,
      'Task Reminder',
      `It's time to work on "${task.title}"!`,
      reminderKey
    )
  }
}

// Run both reminder checks
async function checkTaskDeadlines() {
  try {
    console.log('\nChecking task reminders...')
    console.log('Date:', getDateInIndia())

    await checkDeadlineReminders()
    await checkCustomReminders()

    console.log('All reminder checks completed.')

  } catch (error) {
    console.error('Reminder scheduler error:', error)
  }
}

export function startDeadlineReminder() {
  cron.schedule(
    '* * * * *',
    checkTaskDeadlines,
    {
      timezone: 'Asia/Kolkata',
    }
  )

  console.log('Deadline and custom reminder scheduler started.')
}
