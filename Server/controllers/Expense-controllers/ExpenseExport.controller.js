import asyncHandler from "../../utils/asyncHandler.js";
import { ApiError } from "../../utils/ApiError.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import ExpenseTransaction from "../../models/Expense-models/expenseTransaction.model.js";
import PaymentSource from "../../models/Expense-models/paymentSource.model.js";
import ExpenseCategory from "../../models/Expense-models/expenseCategory.model.js";
import MonthlyBudget from "../../models/Expense-models/monthlyBudget.model.js";
import nodemailer from "nodemailer";
import XLSX from "xlsx";
import logger from "../../utils/Logging.js";

export const exportExpenseDataToEmail = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const userEmail = req.user.email;
  const username = req.user.username;
  const { startDate, endDate } = req.body || {};

  if (!userEmail) {
    throw new ApiError(400, "No registered email address found for user");
  }

  logger.info(
    `Starting Expense Data Export for user '${username}' (${userEmail}) [${startDate || "All"} to ${endDate || "All"}]`
  );

  // 1. Fetch Transactions within date range
  const txQuery = { userId };
  if (startDate || endDate) {
    txQuery.date = {};
    if (startDate) txQuery.date.$gte = new Date(`${startDate}T00:00:00.000Z`);
    if (endDate) txQuery.date.$lte = new Date(`${endDate}T23:59:59.999Z`);
  }

  const [transactions, sources, categories, budgets] = await Promise.all([
    ExpenseTransaction.find(txQuery)
      .sort({ date: -1 })
      .populate("sourceId", "name type")
      .populate("targetSourceId", "name type")
      .populate("categoryId", "name subCategories")
      .lean(),
    PaymentSource.find({ userId }).sort({ createdAt: 1 }).lean(),
    ExpenseCategory.find({ userId }).sort({ month: -1, order: 1 }).lean(),
    MonthlyBudget.find({ userId }).sort({ month: -1 }).lean(),
  ]);

  // Build subCategory lookup map
  const subCatMap = new Map();
  categories.forEach((cat) => {
    (cat.subCategories || []).forEach((sub) => {
      subCatMap.set(String(sub._id), sub.name);
    });
  });

  // --- Sheet 1: Transactions ---
  const transactionRows = transactions.map((t) => {
    const srcName = t.sourceId?.name || "";
    const trgName = t.targetSourceId?.name || "";
    const catName = t.categoryId?.name || "";
    const subCatName = t.subCategoryId ? subCatMap.get(String(t.subCategoryId)) || "" : "";

    return {
      Date: t.date ? new Date(t.date).toISOString().split("T")[0] : "",
      Description: t.description || "",
      Type: t.type || "Debit",
      Source: srcName,
      "Target / Category": t.type === "Transfer" ? `To: ${trgName}` : catName,
      "Sub Category": subCatName,
      "Amount (₹)": Number(t.amount) || 0,
      Reimbursable: t.isReimbursable ? "Yes" : "No",
      Notes: t.info || "",
    };
  });

  // --- Sheet 2: Payment Sources ---
  const sourceRows = sources.map((s) => ({
    Name: s.name || "",
    Type: s.type || "Bank",
    "Balance (₹)": Number(s.balance) || 0,
    "Card Due (₹)": s.type === "Card" && Number(s.balance) < 0 ? Math.abs(Number(s.balance)) : 0,
    "Card Limit (₹)": s.type === "Card" ? Number(s.limit) || 0 : "",
  }));

  // --- Sheet 3: Category Budgets ---
  const budgetRows = [];
  categories.forEach((cat) => {
    const subs = cat.subCategories || [];
    if (subs.length === 0) {
      budgetRows.push({
        Month: cat.month || "All",
        Category: cat.name || "",
        "Sub Category": "-",
        "Budget (₹)": 0,
      });
    } else {
      subs.forEach((sub) => {
        budgetRows.push({
          Month: sub.month || cat.month || "All",
          Category: cat.name || "",
          "Sub Category": sub.name || "",
          "Budget (₹)": Number(sub.budget) || 0,
        });
      });
    }
  });

  // --- Sheet 4: Monthly Salaries ---
  const salaryRows = budgets.map((b) => ({
    Month: b.month || "",
    "Monthly Salary (₹)": Number(b.salary) || 0,
  }));

  // Build Workbook
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(
      transactionRows.length ? transactionRows : [{ Message: "No transactions found for selected range" }]
    ),
    "Transactions"
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(
      sourceRows.length ? sourceRows : [{ Message: "No payment sources found" }]
    ),
    "Payment Sources"
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(
      budgetRows.length ? budgetRows : [{ Message: "No category budgets found" }]
    ),
    "Category Budgets"
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(
      salaryRows.length ? salaryRows : [{ Message: "No monthly salary records found" }]
    ),
    "Monthly Salaries"
  );

  const excelBuffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  const currentDate = new Date().toISOString().split("T")[0];
  const rangeTitle = startDate && endDate ? `(${startDate} to ${endDate})` : "";
  const dateRangeStr = startDate && endDate ? `${startDate}_to_${endDate}` : currentDate;

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: userEmail,
    subject: `💳 Progress Pulse - Exported Expense Tracker Data ${rangeTitle}`.trim(),
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #121212; color: #ffffff; padding: 20px;">
        <div style="max-width: 600px; margin: auto; background-color: #1e1e1e; padding: 30px; border-radius: 10px; box-shadow: 0 0 10px rgba(0,0,0,0.5);">
          <h2 style="color: #00DFA2; text-align: center;">Expense Tracker Data Export</h2>
          <p style="font-size: 16px; color: #cccccc;">Hi <strong>${username}</strong>,</p>
          <p style="font-size: 16px; color: #cccccc;">Your requested Expense Tracker export ${rangeTitle} is attached below. The workbook contains 4 sheets:</p>
          <ul style="color: #00DFA2; line-height: 1.8; font-size: 15px;">
            <li><strong>Sheet 1: Transactions</strong> - Credits, Debits, Transfers, and Reimbursables.</li>
            <li><strong>Sheet 2: Payment Sources</strong> - Bank balances, wallets, and credit card dues/limits.</li>
            <li><strong>Sheet 3: Category Budgets</strong> - Monthly category and subcategory budget allocations.</li>
            <li><strong>Sheet 4: Monthly Salaries</strong> - Recorded monthly salary figures.</li>
          </ul>
          <p style="font-size: 14px; color: #aaaaaa; margin-top: 20px;">If you didn't request this export, please secure your account.</p>
          <hr style="margin: 30px 0; border-color: #333;" />
          <p style="font-size: 12px; color: #555555; text-align: center;">
            &copy; ${new Date().getFullYear()} Progress Pulse. All rights reserved.
          </p>
        </div>
      </div>
    `,
    attachments: [
      {
        filename: `Expense_Tracker_Export_${dateRangeStr}.xlsx`,
        content: excelBuffer,
        contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      },
    ],
  };

  try {
    await transporter.sendMail(mailOptions);
    logger.info(`Expense export email sent successfully to '${userEmail}'`);
    return res
      .status(200)
      .json(new ApiResponse(200, {}, `Expense export sent successfully to ${userEmail}`));
  } catch (error) {
    logger.error(`Failed to send expense export email to '${userEmail}': ${error.message}`);
    throw new ApiError(500, `Failed to send export email: ${error.message}`);
  }
});
