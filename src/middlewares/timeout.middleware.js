/**
 * Timeout Middleware for WiseBuy Backend
 * 
 * This middleware sets appropriate timeouts for different types of requests
 * to prevent long-running operations from blocking the server
 */

/**
 * Create timeout middleware with custom timeout duration
 * @param {number} timeoutMs - Timeout in milliseconds
 * @returns {Function} Express middleware function
 */
export const createTimeoutMiddleware = (timeoutMs) => {
  return (req, res, next) => {
    // Set timeout for the request
    req.setTimeout(timeoutMs, () => {
      if (!res.headersSent) {
        console.error(`⏰ Request timeout after ${timeoutMs}ms for ${req.method} ${req.path}`);
        res.status(408).json({
          success: false,
          error: 'Request timed out',
          message: `Operation took longer than ${timeoutMs / 1000} seconds. Please try again.`,
          timestamp: new Date().toISOString()
        });
      }
    });

    // Set timeout for the response
    res.setTimeout(timeoutMs, () => {
      if (!res.headersSent) {
        console.error(`⏰ Response timeout after ${timeoutMs}ms for ${req.method} ${req.path}`);
        res.status(408).json({
          success: false,
          error: 'Response timed out',
          message: `Server took longer than ${timeoutMs / 1000} seconds to respond. Please try again.`,
          timestamp: new Date().toISOString()
        });
      }
    });

    next();
  };
};

/**
 * Predefined timeout middlewares for different operations
 */

// Standard operations (product info, trending) - 60 seconds
export const standardTimeout = createTimeoutMiddleware(60000);

// Heavy operations (comparison, analysis) - 2.5 minutes
export const heavyTimeout = createTimeoutMiddleware(150000);

// Quick operations (test endpoints, health checks) - 10 seconds
export const quickTimeout = createTimeoutMiddleware(10000);

/**
 * Adaptive timeout middleware that sets timeout based on request type
 */
export const adaptiveTimeout = (req, res, next) => {
  const path = req.path;
  const method = req.method;
  
  let timeoutMs = 60000; // Default 60 seconds
  
  // Heavy operations
  if (path.includes('/comparison') || path.includes('/analyze')) {
    timeoutMs = 150000; // 2.5 minutes
  }
  // Quick operations
  else if (path.includes('/test') || path.includes('/health')) {
    timeoutMs = 10000; // 10 seconds
  }
  // Standard operations
  else {
    timeoutMs = 60000; // 1 minute
  }
  
  console.log(`⏱️ Setting ${timeoutMs / 1000}s timeout for ${method} ${path}`);
  
  return createTimeoutMiddleware(timeoutMs)(req, res, next);
};
