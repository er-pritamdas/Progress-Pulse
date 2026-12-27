import { Router } from "express";
import { verifyToken } from "../../middlewares/JwtAuthorization.middleware.js";
import {
  getReminders,
  createReminder,
  updateReminder,
  deleteReminder,
  sendTestReminder,
} from "../../controllers/User-controllers/reminder.controller.js";

const router = Router();

router.use(verifyToken);

router.route("/").get(getReminders).post(createReminder);
router.route("/:id").patch(updateReminder).delete(deleteReminder);
router.route("/:id/test-email").post(sendTestReminder);

export default router;
