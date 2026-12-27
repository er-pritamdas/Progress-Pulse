import asyncHandler from "../../utils/asyncHandler.js";
import { ApiError } from "../../utils/ApiError.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import StockTrade from "../../models/Investment-models/stockTrade.model.js";
import MutualFund from "../../models/Investment-models/mutualFund.model.js";
import FixedDeposit from "../../models/Investment-models/fixedDeposit.model.js";
import RecurringDeposit from "../../models/Investment-models/recurringDeposit.model.js";
import Salary from "../../models/Investment-models/salary.model.js";
import InvestmentPlan from "../../models/Investment-models/investmentPlan.model.js";
import nodemailer from "nodemailer";
import XLSX from "xlsx";
import logger from "../../utils/Logging.js";

const inRange = (val, startDate, endDate) => {
  if (!startDate && !endDate) return true;
  if (!val) return true;
  const d = new Date(val).toISOString().split("T")[0];
  if (startDate && d < startDate) return false;
  if (endDate && d > endDate) return false;
  return true;
};

export const exportInvestmentDataToEmail = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const userEmail = req.user.email;
  const username = req.user.username;
  const { startDate, endDate } = req.body || {};

  if (!userEmail) {
    throw new ApiError(400, "No registered email address found for user");
  }

  logger.info(
    `Starting Investment Data Export for user '${username}' (${userEmail}) [${startDate || "All"} to ${endDate || "All"}]`
  );

  const [stocks, mutualFunds, fixedDeposits, recurringDeposits, salaries, plans] = await Promise.all([
    StockTrade.find({ userId }).sort({ createdAt: -1 }).lean(),
    MutualFund.find({ userId }).sort({ createdAt: -1 }).lean(),
    FixedDeposit.find({ userId }).sort({ createdAt: -1 }).lean(),
    RecurringDeposit.find({ userId }).sort({ createdAt: -1 }).lean(),
    Salary.find({ userId }).sort({ month: -1, createdAt: -1 }).lean(),
    InvestmentPlan.find({ userId }).sort({ order: 1, createdAt: -1 }).lean(),
  ]);

  // --- Sheet 1: Stock Trades ---
  const stockRows = stocks
    .filter((s) => inRange(s.buyDate || s.createdAt, startDate, endDate))
    .map((s) => ({
      Symbol: s.symbol || s.stockName || "",
      Name: s.stockName || s.name || "",
      Status: s.status || "Holding",
      Quantity: Number(s.quantity) || 0,
      "Buy Price (₹)": Number(s.buyPrice) || 0,
      "Current / Sell Price (₹)": Number(s.sellPrice || s.currentPrice || s.buyPrice) || 0,
      "Buy Date": s.buyDate ? new Date(s.buyDate).toISOString().split("T")[0] : "",
      "Sell Date": s.sellDate ? new Date(s.sellDate).toISOString().split("T")[0] : "",
      Notes: s.notes || "",
    }));

  // --- Sheet 2: Mutual Funds ---
  const mfRows = mutualFunds.map((mf) => ({
    "Fund Name": mf.fundName || mf.name || "",
    Category: mf.category || "",
    "Investment Type": mf.investmentType || "SIP",
    "Invested Amount (₹)": Number(mf.investedAmount) || 0,
    "Current Value (₹)": Number(mf.currentValue) || 0,
    "SIP Count": Array.isArray(mf.sips) ? mf.sips.length : 0,
    Notes: mf.notes || "",
  }));

  // --- Sheet 3: Fixed Deposits ---
  const fdRows = fixedDeposits
    .filter((fd) => inRange(fd.startDate || fd.createdAt, startDate, endDate))
    .map((fd) => ({
      "Bank / Institution": fd.bankName || fd.name || "",
      "Principal (₹)": Number(fd.principalAmount || fd.amount) || 0,
      "Interest Rate (%)": Number(fd.interestRate) || 0,
      "Maturity Amount (₹)": Number(fd.maturityAmount) || 0,
      "Start Date": fd.startDate ? new Date(fd.startDate).toISOString().split("T")[0] : "",
      "Maturity Date": fd.maturityDate ? new Date(fd.maturityDate).toISOString().split("T")[0] : "",
      Status: fd.status || "Active",
    }));

  // --- Sheet 4: Recurring Deposits ---
  const rdRows = recurringDeposits
    .filter((rd) => inRange(rd.startDate || rd.createdAt, startDate, endDate))
    .map((rd) => ({
      "Bank / Institution": rd.bankName || rd.name || "",
      "Monthly Installment (₹)": Number(rd.monthlyAmount || rd.installmentAmount) || 0,
      "Interest Rate (%)": Number(rd.interestRate) || 0,
      "Total Deposited (₹)": Number(rd.totalDeposited || rd.investedAmount) || 0,
      "Maturity Amount (₹)": Number(rd.maturityAmount) || 0,
      "Start Date": rd.startDate ? new Date(rd.startDate).toISOString().split("T")[0] : "",
      "Maturity Date": rd.maturityDate ? new Date(rd.maturityDate).toISOString().split("T")[0] : "",
      Status: rd.status || "Active",
    }));

  // --- Sheet 5: Salary & Payslips ---
  const salaryRows = salaries
    .filter((sal) => {
      if (!startDate && !endDate) return true;
      const monthDate = sal.month ? `${sal.month}-01` : null;
      return inRange(monthDate || sal.createdAt, startDate, endDate);
    })
    .map((sal) => ({
      Month: sal.month || "",
      Company: sal.company || "",
      "Basic (₹)": Number(sal.basicSalary) || 0,
      "HRA (₹)": Number(sal.hra) || 0,
      "Flexi / Extras (₹)": Number(sal.flexi) || 0,
      "Bonus (₹)": Number(sal.bonus) || 0,
      "Gross (₹)": Number(sal.gross) || 0,
      "Employer PF (₹)": Number(sal.erPf) || 0,
      "Taxes (₹)": Number(sal.taxes) || 0,
      "In Hand (₹)": Number(sal.inHand) || 0,
      "CTC (₹)": Number(sal.ctc) || 0,
      "Payslip Link": sal.payslipLink || "",
      Notes: sal.notes || "",
    }));

  // --- Sheet 6: Financial Planners ---
  const planRows = plans.map((p, idx) => ({
    Order: (p.order ?? idx) + 1,
    Goal: p.title || "",
    Category: p.category || "",
    "Target Amount (₹)": Number(p.targetAmount) || 0,
    "Target Date": p.targetDate ? new Date(p.targetDate).toISOString().split("T")[0] : "",
    "Allocated Sources": Array.isArray(p.allocations) ? p.allocations.length : 0,
    Notes: p.notes || "",
  }));

  // Build Workbook
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(stockRows.length ? stockRows : [{ Message: "No stock trades found" }]),
    "Stock Trades"
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(mfRows.length ? mfRows : [{ Message: "No mutual funds found" }]),
    "Mutual Funds"
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(fdRows.length ? fdRows : [{ Message: "No fixed deposits found" }]),
    "Fixed Deposits"
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(rdRows.length ? rdRows : [{ Message: "No recurring deposits found" }]),
    "Recurring Deposits"
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(salaryRows.length ? salaryRows : [{ Message: "No salary records found" }]),
    "Salary & Payslips"
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(planRows.length ? planRows : [{ Message: "No financial plans found" }]),
    "Financial Planners"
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
    subject: `📈 Progress Pulse - Exported Investment Tracker Data ${rangeTitle}`.trim(),
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #121212; color: #ffffff; padding: 20px;">
        <div style="max-width: 600px; margin: auto; background-color: #1e1e1e; padding: 30px; border-radius: 10px; box-shadow: 0 0 10px rgba(0,0,0,0.5);">
          <h2 style="color: #00DFA2; text-align: center;">Investment Tracker Data Export</h2>
          <p style="font-size: 16px; color: #cccccc;">Hi <strong>${username}</strong>,</p>
          <p style="font-size: 16px; color: #cccccc;">Your requested Investment Tracker export ${rangeTitle} is attached below. The workbook contains 6 sheets:</p>
          <ul style="color: #00DFA2; line-height: 1.8; font-size: 15px;">
            <li><strong>Sheet 1: Stock Trades</strong> - Equity holdings and realized trades.</li>
            <li><strong>Sheet 2: Mutual Funds</strong> - SIPs, invested capital, and current value.</li>
            <li><strong>Sheet 3: Fixed Deposits</strong> - Principals, interest rates, and maturity details.</li>
            <li><strong>Sheet 4: Recurring Deposits</strong> - Monthly installments and maturity targets.</li>
            <li><strong>Sheet 5: Salary &amp; Payslips</strong> - Compensation breakdown and payslip links.</li>
            <li><strong>Sheet 6: Financial Planners</strong> - Life goals and earmarked allocations.</li>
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
        filename: `Investment_Tracker_Export_${dateRangeStr}.xlsx`,
        content: excelBuffer,
        contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      },
    ],
  };

  try {
    await transporter.sendMail(mailOptions);
    logger.info(`Investment export email sent successfully to '${userEmail}'`);
    return res
      .status(200)
      .json(new ApiResponse(200, {}, `Investment export sent successfully to ${userEmail}`));
  } catch (error) {
    logger.error(`Failed to send investment export email to '${userEmail}': ${error.message}`);
    throw new ApiError(500, `Failed to send export email: ${error.message}`);
  }
});
