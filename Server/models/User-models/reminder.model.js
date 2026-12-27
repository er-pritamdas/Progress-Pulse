import mongoose from "mongoose";
import dotenv from "dotenv";
import RegisteredUsers from "./registeredUser.model.js";

dotenv.config({ path: "./.env" });

const UserDB = mongoose.connection.useDb(process.env.USER_DB);

const reminderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: RegisteredUsers,
      required: true,
      index: true,
    },
    tracker: {
      type: String,
      enum: ["health", "expense", "investment"],
      required: true,
      default: "health",
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    frequency: {
      type: String,
      enum: ["Daily", "Weekly", "Monthly", "One-Time"],
      required: true,
      default: "Daily",
    },
    time: {
      type: String,
      required: true,
      default: "09:00",
      trim: true,
    },
    dayOfWeek: {
      type: String,
      enum: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
      ],
      default: "Monday",
    },
    dayOfMonth: {
      type: Number,
      min: 1,
      max: 31,
      default: 1,
    },
    date: {
      type: String,
      default: "",
      trim: true,
    },
    timezone: {
      type: String,
      default: "Asia/Kolkata",
      trim: true,
    },
    notes: {
      type: String,
      default: "",
      trim: true,
      maxlength: 300,
    },
    enabled: {
      type: Boolean,
      default: true,
      index: true,
    },
    emailDelivery: {
      type: Boolean,
      default: true,
    },
    lastSentAt: {
      type: Date,
      default: null,
    },
    lastSentKey: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

const Reminder = UserDB.model("Reminder", reminderSchema);

export default Reminder;
