import Reminder from "../../models/User-models/reminder.model.js";
import RegisteredUsers from "../../models/User-models/registeredUser.model.js";
import asyncHandler from "../../utils/asyncHandler.js";
import { ApiError } from "../../utils/ApiError.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { sendReminderEmail } from "../../utils/reminderScheduler.js";

export const getReminders = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const reminders = await Reminder.find({ userId }).sort({ createdAt: -1 });

  const formatted = reminders.map((r) => ({
    ...r.toObject(),
    id: r._id.toString(),
  }));

  return res.status(200).json(
    new ApiResponse(200, formatted, "Reminders fetched successfully")
  );
});

export const createReminder = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const {
    tracker = "health",
    title,
    frequency = "Daily",
    time = "09:00",
    dayOfWeek = "Monday",
    dayOfMonth = 1,
    date = "",
    timezone = "Asia/Kolkata",
    notes = "",
    enabled = true,
    emailDelivery = true,
  } = req.body;

  if (!title || !title.trim()) {
    throw new ApiError(400, "Reminder title is required");
  }

  const reminder = await Reminder.create({
    userId,
    tracker,
    title: title.trim(),
    frequency,
    time,
    dayOfWeek,
    dayOfMonth: Number(dayOfMonth) || 1,
    date,
    timezone,
    notes: notes.trim(),
    enabled: Boolean(enabled),
    emailDelivery: Boolean(emailDelivery),
  });

  return res.status(201).json(
    new ApiResponse(
      201,
      { ...reminder.toObject(), id: reminder._id.toString() },
      "Reminder scheduled successfully"
    )
  );
});

export const updateReminder = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { id } = req.params;

  const allowedFields = [
    "tracker",
    "title",
    "frequency",
    "time",
    "dayOfWeek",
    "dayOfMonth",
    "date",
    "timezone",
    "notes",
    "enabled",
    "emailDelivery",
  ];

  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] =
        field === "title" || field === "notes"
          ? String(req.body[field]).trim()
          : field === "dayOfMonth"
          ? Number(req.body[field]) || 1
          : req.body[field];
    }
  }

  const updated = await Reminder.findOneAndUpdate(
    { _id: id, userId },
    updates,
    { new: true }
  );

  if (!updated) {
    throw new ApiError(404, "Reminder not found");
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      { ...updated.toObject(), id: updated._id.toString() },
      "Reminder updated successfully"
    )
  );
});

export const deleteReminder = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { id } = req.params;

  const deleted = await Reminder.findOneAndDelete({ _id: id, userId });
  if (!deleted) {
    throw new ApiError(404, "Reminder not found");
  }

  return res.status(200).json(
    new ApiResponse(200, { id }, "Reminder deleted successfully")
  );
});

export const sendTestReminder = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { id } = req.params;

  const reminder = await Reminder.findOne({ _id: id, userId });
  if (!reminder) {
    throw new ApiError(404, "Reminder not found");
  }

  const user = await RegisteredUsers.findById(userId).select("username fullName email");
  if (!user?.email) {
    throw new ApiError(400, "No registered email address found for your account");
  }

  await sendReminderEmail(user, reminder, true);

  return res.status(200).json(
    new ApiResponse(200, { email: user.email }, `Test reminder email sent to ${user.email}`)
  );
});
