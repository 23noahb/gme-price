// Simple test endpoint to verify Vercel deployment works
// Access at: /api/test

module.exports = (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'Vercel API is working!',
    timestamp: new Date().toISOString()
  });
};
