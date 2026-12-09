import { LocalNotifications } from '@capacitor/local-notifications'
import { isNative } from './native'

export interface ReminderText {
  title: string
  body: string
}

/**
 * Local notifications, for the daily challenge reminder. The app uses
 * @capacitor/local-notifications; the web has none (a PWA can't schedule
 * them reliably).
 */
export interface Notifications {
  /** Replaces any earlier reminder with one at `at`. */
  scheduleDailyReminder(at: Date, text: ReminderText): Promise<void>
  cancelDailyReminder(): Promise<void>
}

const DAILY_REMINDER_ID = 1

const none: Notifications = {
  async scheduleDailyReminder() {},
  async cancelDailyReminder() {},
}

/** Asks for permission the first time a reminder is scheduled (Android 13+, iOS). */
async function allowed() {
  const { display } = await LocalNotifications.checkPermissions()
  if (display === 'granted') return true
  if (display === 'denied') return false
  return (await LocalNotifications.requestPermissions()).display === 'granted'
}

const local: Notifications = {
  async scheduleDailyReminder(at, { title, body }) {
    try {
      if (!(await allowed())) return
      await LocalNotifications.cancel({ notifications: [{ id: DAILY_REMINDER_ID }] })
      await LocalNotifications.schedule({
        notifications: [
          {
            id: DAILY_REMINDER_ID,
            title,
            body,
            // Inexact, so Android never sends the player to the exact-alarm settings.
            schedule: { at, allowWhileIdle: true },
            isExactNotification: false,
            smallIcon: 'ic_stat_pofik',
            iconColor: '#46a04c',
          },
        ],
      })
    } catch {
      // A missed reminder is fine; the title screen still offers the daily.
    }
  },
  async cancelDailyReminder() {
    try {
      await LocalNotifications.cancel({ notifications: [{ id: DAILY_REMINDER_ID }] })
    } catch {
      // Nothing scheduled.
    }
  },
}

export const notifications: Notifications = isNative ? local : none
