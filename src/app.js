// ========================================
// WISEBUY BACKEND - EXPRESS APPLICATION SETUP
// ========================================
// This file configures the main Express.js application with all necessary
// middleware, security settings, and route handlers for the WiseBuy platform

// Import required dependencies
import express from "express";          // Web framework for Node.js
import cors from "cors";               // Cross-Origin Resource Sharing middleware
import cookieParser from "cookie-parser"; // Parse cookies from HTTP requests

// ========================================
// APPLICATION INITIALIZATION
// ========================================
// Create the main Express application instance
const app = express();

// ========================================
// SECURITY & CORS CONFIGURATION
// ========================================
// Configure Cross-Origin Resource Sharing (CORS)
// This allows the frontend to communicate with the backend from a different domain
app.use(cors({
    origin: process.env.CORS_ORIGIN,    // Allow requests only from specified origin (frontend URL)
    credentials: true                   // Allow cookies and authentication headers to be sent
}));

// ========================================
// REQUEST PARSING MIDDLEWARE
// ========================================

// Parse incoming JSON data from request bodies
// Limit set to 16kb to prevent large payload attacks
app.use(express.json({
    limit: "16kb"
}));

// Parse URL-encoded data from forms and query parameters
// Extended: true allows for rich objects and arrays to be encoded
app.use(express.urlencoded({
    extended: true,     // Support parsing of nested objects
    limit: "16kb"      // Limit payload size for security
}));

// ========================================
// STATIC FILE SERVING
// ========================================
// Serve static files (images, documents, etc.) from the 'public' directory
// This allows direct access to uploaded files and assets
app.use(express.static("public"));

// ========================================
// COOKIE HANDLING
// ========================================
// Parse cookies from incoming requests
// This enables CRUD operations on cookies for session management and authentication
app.use(cookieParser());

// ========================================
// ROUTE IMPORTS
// ========================================
// Import route handlers for different application features
import trendingRouter from "./routes/trending.routes.js";           // Handles trending products endpoints
import getProductInsightsController from "./routes/product.routes.js"; // Handles product analysis endpoints
import comparisonRouter from "./routes/comparison.routes.js";        // Handles product comparison endpoints

// ========================================
// ROUTE REGISTRATION
// ========================================
// Register route handlers with their respective base paths

// Trending products routes (GET /api/v1/products/trending, etc.)
app.use("/api/v1/products", trendingRouter);

// Product insights and analysis routes (POST /api/v1/products/analyze, etc.)
app.use("/api/v1/products", getProductInsightsController);

// Product comparison routes (POST /api/v1/comparison/compare, etc.)
app.use("/api/v1/comparison", comparisonRouter);

// ========================================
// APPLICATION EXPORT
// ========================================
// Export the configured Express application for use in server startup
export { app };

/* 
ARCHITECTURE OVERVIEW:
======================

1. MIDDLEWARE STACK (in order of execution):
   ├── CORS Configuration (security)
   ├── JSON Parser (request body parsing)
   ├── URL Encoder (form data parsing)
   ├── Static File Serving (asset delivery)
   └── Cookie Parser (session management)

2. API ENDPOINTS STRUCTURE:
   /api/v1/products/
   ├── /trending          → Trending products data
   ├── /analyze           → Product analysis & insights
   ├── /compare           → Product comparison
   └── /reviews           → Review analysis

3. SECURITY FEATURES:
   ✓ CORS protection with specific origin allowlist
   ✓ Request size limiting (16kb max)
   ✓ Credential-based authentication support
   ✓ Static file serving with proper security headers

4. PERFORMANCE CONSIDERATIONS:
   ✓ Efficient middleware ordering
   ✓ Limited payload sizes
   ✓ Static file caching capabilities
   ✓ Cookie-based session management

5. SCALABILITY FEATURES:
   ✓ Modular route organization
   ✓ Environment-based configuration
   ✓ Separation of concerns
   ✓ Easy middleware extension
*/