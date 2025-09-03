/**
 * Test Script for WiseBuy Comparison API Timeout Handling
 * 
 * This script tests the timeout and error handling improvements
 * for the comparison component and API endpoints.
 */

import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api/v1';

// Test configuration
const TESTS = [
  {
    name: 'Normal Comparison (Dummy Data)',
    payload: {
      product1: 'iPhone 15',
      product2: 'Samsung Galaxy S24',
      useDummyData: true
    },
    expectedTime: '<5s',
    expectedSuccess: true
  },
  {
    name: 'Real Data Comparison (Short)',
    payload: {
      product1: 'iPhone 15',
      product2: 'Samsung S24',
      useDummyData: false
    },
    expectedTime: '30-60s',
    expectedSuccess: true
  },
  {
    name: 'Complex Product Names',
    payload: {
      product1: 'iPhone 15 Pro Max 256GB Natural Titanium',
      product2: 'Samsung Galaxy S24 Ultra 512GB Titanium Black',
      useDummyData: false
    },
    expectedTime: '60-120s',
    expectedSuccess: true
  },
  {
    name: 'API Connection Test',
    endpoint: '/comparison/test',
    method: 'GET',
    expectedTime: '<5s',
    expectedSuccess: true
  }
];

// Test runner function
async function runTests() {
  console.log('🧪 Starting WiseBuy Comparison API Tests...\n');
  
  for (let i = 0; i < TESTS.length; i++) {
    const test = TESTS[i];
    console.log(`${i + 1}. Testing: ${test.name}`);
    console.log(`   Expected: ${test.expectedTime}, Success: ${test.expectedSuccess}`);
    
    const startTime = Date.now();
    
    try {
      let response;
      
      if (test.endpoint) {
        // Test endpoint
        response = await axios.get(`${API_BASE_URL}${test.endpoint}`, {
          timeout: 10000 // 10 second timeout for test endpoint
        });
      } else {
        // Test comparison
        response = await axios.post(`${API_BASE_URL}/comparison/compare`, test.payload, {
          timeout: 150000, // 2.5 minute timeout
          headers: {
            'Content-Type': 'application/json'
          }
        });
      }
      
      const duration = Date.now() - startTime;
      const durationSec = Math.round(duration / 1000);
      
      if (response.data.success) {
        console.log(`   ✅ SUCCESS - Completed in ${durationSec}s`);
        
        if (test.payload && !test.payload.useDummyData) {
          // Check data quality for real comparisons
          const comparison = response.data.data;
          const p1HasData = comparison.product1 && !comparison.product1.error;
          const p2HasData = comparison.product2 && !comparison.product2.error;
          
          console.log(`   📊 Data Quality: Product1=${p1HasData ? '✓' : '✗'}, Product2=${p2HasData ? '✓' : '✗'}`);
        }
      } else {
        console.log(`   ❌ FAILED - Server returned error: ${response.data.message}`);
      }
      
    } catch (error) {
      const duration = Date.now() - startTime;
      const durationSec = Math.round(duration / 1000);
      
      if (error.code === 'ECONNREFUSED') {
        console.log(`   🔌 CONNECTION FAILED - Backend not running (${durationSec}s)`);
      } else if (error.message.includes('timeout') || error.code === 'ECONNABORTED') {
        console.log(`   ⏰ TIMEOUT - Request exceeded ${durationSec}s limit`);
      } else if (error.response) {
        console.log(`   ❌ HTTP ERROR ${error.response.status} - ${error.response.data?.message || error.message} (${durationSec}s)`);
      } else {
        console.log(`   ❌ NETWORK ERROR - ${error.message} (${durationSec}s)`);
      }
    }
    
    console.log(''); // Empty line for readability
    
    // Add delay between tests to avoid rate limiting
    if (i < TESTS.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }
  
  console.log('🏁 Tests completed!');
}

// Performance monitoring function
function monitorApiPerformance() {
  console.log('📊 Starting API Performance Monitor...\n');
  
  const monitor = setInterval(async () => {
    const startTime = Date.now();
    
    try {
      const response = await axios.get(`${API_BASE_URL}/comparison/test`, {
        timeout: 5000
      });
      
      const duration = Date.now() - startTime;
      const timestamp = new Date().toLocaleTimeString();
      
      if (response.data.success) {
        console.log(`[${timestamp}] ✅ API Healthy - Response time: ${duration}ms`);
      } else {
        console.log(`[${timestamp}] ⚠️ API Warning - Unexpected response`);
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      const timestamp = new Date().toLocaleTimeString();
      
      if (error.code === 'ECONNREFUSED') {
        console.log(`[${timestamp}] 🔌 API Down - Backend not running`);
      } else {
        console.log(`[${timestamp}] ❌ API Error - ${error.message} (${duration}ms)`);
      }
    }
  }, 30000); // Check every 30 seconds
  
  // Stop monitoring after 10 minutes
  setTimeout(() => {
    clearInterval(monitor);
    console.log('\n📊 Performance monitoring stopped.');
  }, 600000);
}

// Export for use in other modules
export { runTests, monitorApiPerformance };

// Run tests if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runTests().catch(console.error);
}
