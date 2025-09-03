import { Router } from "express";
import { getTrendingProducts } from "../controllers/trending.controller.js";

const router = Router();

// GET /api/products/trending
router.get("/trending", getTrendingProducts);

export default router;
