import nodemailer from "nodemailer";
import Reminder from "../models/User-models/reminder.model.js";
import RegisteredUsers from "../models/User-models/registeredUser.model.js";
import logger from "./Logging.js";

const TRACKER_LABELS = {
  health: { name: "Health Tracker", color: "#3b82f6" },
  expense: { name: "Expense Tracker", color: "#ef4444" },
  investment: { name: "Investment Tracker", color: "#10b981" },
};

const getZonedParts = (date, timeZone) => {
  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: timeZone || "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      weekday: "long",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const map = {};
    parts.forEach((p) => {
      map[p.type] = p.value;
    });
    const hour = map.hour === "24" ? "00" : map.hour;
    return {
      dateStr: `${map.year}-${map.month}-${map.day}`,
      timeStr: `${hour}:${map.minute}`,
      weekday: map.weekday,
      dayOfMonth: Number(map.day),
    };
  } catch (err) {
    return getZonedParts(date, "Asia/Kolkata");
  }
};

export const sendReminderEmail = async (user, reminder, isTest = false) => {
  if (!user?.email) {
    throw new Error("User email not found");
  }
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    throw new Error("Email credentials (EMAIL_USER / EMAIL_PASS) are not configured on the server");
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  const meta = TRACKER_LABELS[reminder.tracker] || TRACKER_LABELS.health;
  const subjectPrefix = isTest ? "[Test] " : "";

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: user.email,
    subject: `${subjectPrefix}⏰ ${meta.name} Reminder: ${reminder.title} - Progress Pulse`,
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #0f172a; color: #f8fafc; padding: 24px;">
        <div style="max-width: 560px; margin: auto; background-color: #1e293b; padding: 28px; border-radius: 16px; border: 1px solid #334155;">
          <div style="display: inline-block; padding: 4px 12px; border-radius: 999px; background-color: ${meta.color}22; color: ${meta.color}; font-size: 12px; font-weight: 700; margin-bottom: 12px;">
            ${meta.name}
          </div>
          <h2 style="margin: 0 0 8px; color: #ffffff; font-size: 22px;">${reminder.title}</h2>
          <p style="margin: 0 0 16px; color: #94a3b8; font-size: 14px;">
            Hi <strong>${user.fullName || user.username}</strong>, this is your scheduled ${reminder.frequency} reminder (${reminder.time}).
          </p>
          ${
            reminder.notes
              ? `<div style="background-color: #0f172a; border-left: 3px solid ${meta.color}; padding: 12px 14px; border-radius: 8px; color: #cbd5e1; font-size: 13px; margin-bottom: 18px;">${reminder.notes}</div>`
              : ""
          }
          <p style="font-size: 12px; color: #64748b; margin-top: 24px; border-top: 1px solid #334155; padding-top: 14px;">
            You can manage or pause this reminder anytime in your Progress Pulse Profile Settings &rarr; Reminders.
          </p>
        </div>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};

let schedulerInterval = null;

export const startReminderScheduler = () => {
  if (schedulerInterval) return;

  const checkAndDispatchReminders = async () => {
    try {
      const now = new Date();
      const dueCandidates = await Reminder.find({
        enabled: true,
        emailDelivery: true,
      }).lean();

      if (!dueCandidates.length) return;

      for (const rem of dueCandidates) {
        const zoned = getZonedParts(now, rem.timezone || "Asia/Kolkata");
        if (zoned.timeStr !== rem.time) continue;

        let frequencyMatches = false;
        if (rem.frequency === "Daily") {
          frequencyMatches = true;
        } else if (rem.frequency === "Weekly") {
          frequencyMatches = zoned.weekday === rem.dayOfWeek;
        } else if (rem.frequency === "Monthly") {
          frequencyMatches = zoned.dayOfMonth === Number(rem.dayOfMonth);
        } else if (rem.frequency === "One-Time") {
          frequencyMatches = zoned.dateStr === rem.date;
        }

        if (!frequencyMatches) continue;

        const slotKey = `${zoned.dateStr}_${zoned.timeStr}`;
        if (rem.lastSentKey === slotKey) continue;

        const user = await RegisteredUsers.findById(rem.userId).select("username fullName email").lean();
        if (!user?.email) continue;

        try {
          await sendReminderEmail(user, rem, false);
          const updateFields = {
            lastSentAt: now,
            lastSentKey: slotKey,
          };
          if (rem.frequency === "One-Time") {
            updateFields.enabled = false;
          }
          await Reminder.findByIdAndUpdate(rem._id, updateFields);
          logger.info(`Sent reminder email '${rem.title}' to ${user.email}`);
        } catch (sendErr) {
          logger.error(`Failed to send scheduled reminder ${rem._id}: ${sendErr.message}`);
        }
      }
    } catch (err) {
      logger.error(`Reminder scheduler tick error: ${err.message}`);
    }
  };

  schedulerInterval = setInterval(checkAndDispatchReminders, 60 * 1000);
  logger.info("⏰ Reminder email scheduler started (60s interval)");
};
