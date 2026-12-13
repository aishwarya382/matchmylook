import mongoose from 'mongoose';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let lastDbError = null;

/**
 * Return current Mongoose connection status without exposing credentials.
 */
export const getDbStatus = () => {
  const readyState = mongoose.connection.readyState;
  return {
    connected: readyState === 1,
    readyState,
    state: READY_STATE_LABELS[readyState] || 'unknown',
    host: readyState === 1 ? mongoose.connection.host : null,
    ...(readyState !== 1 && lastDbError ? { error: lastDbError } : {}),
  };
};

/**
 * Produce a human-readable diagnostic message for MongoDB connection failures.
 */
const classifyMongoError = (err) => {
  const msg = String(err?.message || '');
  const code = String(err?.code || '');

  if (
    code === 'ENOTFOUND' ||
    code === 'ESERVFAIL' ||
    code === 'ETIMEOUT' ||
    /querySrv|getaddrinfo|ENOTFOUND/i.test(msg)
  ) {
    return (
      'MongoDB DNS/SRV lookup failed. Check your cluster hostname in MONGO_URI, ' +
      'ensure DNS resolves _mongodb._tcp records, or try a local/Docker MongoDB URI.'
    );
  }

  if (
    err?.code === 18 ||
    err?.code === 8000 ||
    /auth|Authentication failed|bad auth/i.test(msg)
  ) {
    return (
      'MongoDB authentication failed. Verify the username and URL-encoded password ' +
      'in server/.env MONGO_URI (Atlas > Database Access).'
    );
  }

  if (/whitelist|not whitelisted/i.test(msg)) {
    return (
      'MongoDB Atlas rejected the connection. Verify your IP is allowed in ' +
      'Atlas > Network Access AND that outbound TCP port 27017 is not blocked by your firewall/ISP.'
    );
  }

  if (
    err?.name === 'MongoServerSelectionError' ||
    /ECONNREFUSED|ETIMEDOUT|Could not connect to any servers|Server selection timed out/i.test(msg)
  ) {
    return (
      'MongoDB connection timed out (outbound TCP port 27017 may be blocked by your network/firewall, ' +
      'your IP may not be whitelisted in Atlas Network Access, or local MongoDB is not running).'
    );
  }

  return `MongoDB connection failed: ${msg}`;
};

/**
 * Connect to MongoDB using MONGO_URI from environment variables.
 */
const connectDB = async () => {
  const uri = process.env.MONGO_URI?.trim();
  if (!uri || uri.includes('<USER>') || uri.includes('<URL_ENCODED_PASSWORD>')) {
    throw new Error(
      'MONGO_URI is missing or still uses placeholders in server/.env.'
    );
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 8000,
    });
    lastDbError = null;
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (err) {
    const message = classifyMongoError(err);
    lastDbError = message;
    const friendlyError = new Error(message);
    friendlyError.cause = err;
    throw friendlyError;
  }
};

export default connectDB;
