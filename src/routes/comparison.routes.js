import express from "express";
import { compareProducts } from "../controllers/comparison.controller.js";
import { heavyTimeout, quickTimeout } from "../middlewares/timeout.middleware.js";

const router = express.Router();

// POST /api/v1/comparison/compare - Apply heavy timeout for comparison operations
router.post("/compare", heavyTimeout, compareProducts);

// GET /api/v1/comparison/test - Apply quick timeout for test endpoint
router.get("/test", quickTimeout, (req, res) => {
  res.json({
    success: true,
    message: "Comparison API is working!",
    timestamp: new Date().toISOString(),
    timeout: {
      comparison: "150 seconds",
      test: "10 seconds"
    }
  });
});

export default router;
