import express from "express";
import {
  getProductInfo,
} from "../controllers/productInfo.controller.js";
import { 
  compareProductsController, 
  getDummyComparison 
} from "../controllers/productComparison.controller.js";
import { getAuthenticityFormula } from "../services/authenticityService.js";

const router = express.Router();

// Existing product info route
router.get("/product-info", getProductInfo); 

// Product comparison routes
router.get("/compare", compareProductsController);
router.get("/compare/dummy", getDummyComparison);

// Authenticity formula route
router.get("/authenticity-formula", (req, res) => {
  try {
    const formula = getAuthenticityFormula();
    res.json({
      success: true,
      data: formula
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch authenticity formula",
      error: error.message
    });
  }
});

export default router;
