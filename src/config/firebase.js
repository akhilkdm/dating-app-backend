const admin = require("firebase-admin");

// const serviceAccountDefault = require("../../firebase.config.json");

// Initialize the default app
const defaultApp = admin.initializeApp({
//   credential: admin.credential.cert(serviceAccountDefault),
});


module.exports = { defaultApp };
