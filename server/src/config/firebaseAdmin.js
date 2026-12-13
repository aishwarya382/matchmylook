import admin from 'firebase-admin';

let firebaseInitialized = false;

export const isFirebaseAdminConfigured = () => {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim()) return true;
  return Boolean(
    process.env.FIREBASE_PROJECT_ID?.trim() &&
      process.env.FIREBASE_CLIENT_EMAIL?.trim() &&
      process.env.FIREBASE_PRIVATE_KEY?.trim()
  );
};

export const initFirebaseAdmin = () => {
  if (firebaseInitialized || admin.apps.length > 0) {
    firebaseInitialized = true;
    return true;
  }

  if (!isFirebaseAdminConfigured()) {
    return false;
  }

  try {
    if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim()) {
      const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
    } else {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.FIREBASE_PROJECT_ID.trim(),
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL.trim(),
          privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        }),
      });
    }
    firebaseInitialized = true;
    return true;
  } catch (err) {
    console.error('Failed to initialize Firebase Admin:', err.message);
    return false;
  }
};

export const verifyFirebaseIdToken = async (idToken) => {
  if (!initFirebaseAdmin()) {
    const err = new Error('Firebase authentication is not configured on the server.');
    err.statusCode = 503;
    throw err;
  }
  return admin.auth().verifyIdToken(idToken);
};
