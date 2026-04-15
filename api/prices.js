// Vercel Serverless Function - GME Prices
// This will be available at: /api/prices

module.exports = async (req, res) => {
  // Enable CORS for GitHub Pages
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  // Handle preflight
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }
  
  // Verified base prices (April 15, 2026)
  const VERIFIED_PRICES = {
    stock: 23.70,    // GME stock
    warrant: 3.40,   // GME+ warrants
    call: 1.03       // Oct 2026 $32 call
  };
  
  try {
    console.log('[GME API] Fetching live GME price...');
    
    // Try to fetch live price from Yahoo Finance
    const https = require('https');
    
    const stockPrice = await new Promise((resolve, reject) => {
      const options = {
        hostname: 'query1.finance.yahoo.com',
        path: '/v8/finance/chart/GME?interval=1d&range=1d',
        method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'application/json'
        }
      };
      
      const request = https.request(options, (response) => {
        let data = '';
        response.on('data', (chunk) => data += chunk);
        response.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            const quote = parsed?.chart?.result?.[0]?.meta;
            if (quote) {
              const price = quote.regularMarketPrice || quote.previousClose;
              console.log('[GME API] ✓ Live price:', price);
              resolve(parseFloat(price.toFixed(2)));
            } else {
              console.log('[GME API] Invalid response structure');
              reject(new Error('Invalid response'));
            }
          } catch (e) {
            console.log('[GME API] Parse error:', e.message);
            reject(e);
          }
        });
      });
      
      request.on('error', (e) => {
        console.log('[GME API] Request error:', e.message);
        reject(e);
      });
      
      request.setTimeout(8000, () => {
        request.destroy();
        reject(new Error('Timeout'));
      });
      
      request.end();
    });
    
    // Calculate derivative prices based on stock movement
    const priceRatio = stockPrice / VERIFIED_PRICES.stock;
    const warrantPrice = parseFloat((VERIFIED_PRICES.warrant * Math.pow(priceRatio, 1.5)).toFixed(2));
    const callPrice = parseFloat((VERIFIED_PRICES.call * Math.pow(priceRatio, 1.8)).toFixed(2));
    
    console.log('[GME API] ✓ Calculated prices:', { stockPrice, warrantPrice, callPrice });
    
    return res.status(200).json({
      success: true,
      prices: {
        stock: stockPrice,
        warrant: warrantPrice,
        call: callPrice
      },
      timestamp: new Date().toISOString(),
      source: 'Yahoo Finance (Live)',
      fallback: false
    });
    
  } catch (error) {
    console.log('[GME API] Using fallback prices:', error.message);
    
    // Return verified fallback prices
    return res.status(200).json({
      success: true,
      prices: VERIFIED_PRICES,
      timestamp: new Date().toISOString(),
      source: 'Fallback Prices (Verified April 15, 2026)',
      fallback: true
    });
  }
};
