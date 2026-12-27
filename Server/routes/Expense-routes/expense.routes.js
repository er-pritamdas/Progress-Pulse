import { Router } from "express";
import { verifyToken } from "../../middlewares/JwtAuthorization.middleware.js";
import {
    getDashboardData,
    createCategory,
    updateCategory,
    deleteCategory,
    addSubCategory,
    updateSubCategory,
    deleteSubCategory,
    reorderCategories,
    reorderSubCategories,
    createSource,
    updateSource,
    deleteSource,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    updateSalary,
    deleteSalary,
    copyCategoriesFromLastMonth
} from "../../controllers/expense.controller.js";
import { exportExpenseDataToEmail } from "../../controllers/Expense-controllers/ExpenseExport.controller.js";

const router = Router();

// Apply Auth Middleware to all routes
router.use(verifyToken);

// Dashboard Data
router.get("/get-all-data", getDashboardData);

// Salary
router.post("/salary", updateSalary);
router.delete("/salary/:month", deleteSalary);

// Categories
router.post("/category/copy-previous", copyCategoriesFromLastMonth);
router.put("/category/reorder", reorderCategories);

router.route("/category")
    .post(createCategory);

router.route("/category/:id")
    .patch(updateCategory)
    .delete(deleteCategory);

// SubCategories
router.put("/category/:id/subcategory/reorder", reorderSubCategories);

router.route("/category/:id/subcategory")
    .post(addSubCategory);

router.route("/category/:id/subcategory/:subId")
    .patch(updateSubCategory)
    .delete(deleteSubCategory);

// Money Sources
router.route("/source")
    .post(createSource);

router.route("/source/:id")
    .patch(updateSource)
    .delete(deleteSource);

// Transactions
router.route("/transaction")
    .post(addTransaction);

router.route("/transaction/:id")
    .patch(updateTransaction)
    .delete(deleteTransaction);

// Export Expense Data to Email (.xlsx)
router.route("/export")
    .post(exportExpenseDataToEmail);

export default router;
