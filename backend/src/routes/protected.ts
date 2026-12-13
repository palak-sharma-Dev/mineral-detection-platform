import { Router } from "express";
import { body } from "express-validator";
import { authenticate } from "../middleware/auth";
import { authorize } from "../middleware/role";
import { validateRequest } from "../middleware/validation";
import {
  activateUserController,
  adminDashboardController,
  adminAnalyticsController,
  customerDashboardController,
  deactivateUserController,
  deleteUserController,
  deleteSnapshotController,
  getMeController,
  getSnapshotController,
  getSubscriptionsController,
  getUsersController,
  updateMeController,
} from "../controllers/userController";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.get("/auth/me", authenticate, getMeController);
router.patch(
  "/auth/me",
  authenticate,
  body("name").trim().isLength({ min: 2, max: 80 }).withMessage("Name must be between 2 and 80 characters"),
  body("email").trim().isEmail().withMessage("Valid email is required").normalizeEmail(),
  validateRequest,
  asyncHandler(updateMeController)
);
router.get("/admin/dashboard", authenticate, authorize(["admin"]), adminDashboardController);
router.get("/admin/analytics", authenticate, authorize(["admin"]), adminAnalyticsController);
router.get("/admin/users", authenticate, authorize(["admin"]), getUsersController);
router.patch("/admin/users/:id/activate", authenticate, authorize(["admin"]), activateUserController);
router.patch("/admin/users/:id/deactivate", authenticate, authorize(["admin"]), deactivateUserController);
router.delete("/admin/users/:id", authenticate, authorize(["admin"]), deleteUserController);
router.get("/admin/subscriptions", authenticate, authorize(["admin"]), getSubscriptionsController);
router.get("/snapshots", authenticate, getSnapshotController);
router.delete("/admin/snapshots/:id", authenticate, authorize(["admin"]), deleteSnapshotController);
router.get("/dashboard", authenticate, authorize(["customer", "admin"]), customerDashboardController);

export default router;
