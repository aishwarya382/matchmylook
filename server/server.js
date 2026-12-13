import dotenv from 'dotenv';
import app from './src/app.js';
import connectDB, { getDbStatus } from './src/config/db.js';
import { configureCloudinary } from './src/config/cloudinary.js';
import { isAiConfigured } from './src/services/aiService.js';

dotenv.config();

const PORT = process.env.PORT || 5000;
const DB_RETRY_INTERVAL_MS = 15000;
let previousError = '';

const attemptDbConnection = async (isRetry = false) => {
  if (getDbStatus().connected) return true;

  if (isRetry) {
    dotenv.config({ override: true });
  }

  try {
    await connectDB();
    previousError = '';
    return true;
  } catch (err) {
    if (!isRetry || err.message !== previousError) {
      previousError = err.message;
      console.error(`Database error: ${err.message}`);
      if (!isRetry) {
        console.warn(
          'API server is listening for /api/health diagnostics. Retrying MongoDB connection every 15s...'
        );
      }
    }
    return false;
  }
};

const startServer = async () => {
  configureCloudinary();

  if (!isAiConfigured()) {
    console.warn(
      'Warning: AI_API_KEY is missing or a placeholder in server/.env. Analyze/regenerate routes will return 503 until configured.'
    );
  }

  app.listen(PORT, () => {
    console.log(`MatchMyLook API running on http://localhost:${PORT}`);
  });

  const connected = await attemptDbConnection(false);
  if (!connected) {
    const timer = setInterval(async () => {
      const ok = await attemptDbConnection(true);
      if (ok) {
        clearInterval(timer);
      }
    }, DB_RETRY_INTERVAL_MS);
  }
};

startServer();
