// ===== הגדרות לו"ז אתר (Firebase project: status-dirot) =====
self.APP_CONFIG = {
  firebase: {
    apiKey: "AIzaSyBPhgqkq7bMC7Gb6O7oJRl77Q0Wb5oeSF0",
    authDomain: "status-dirot.firebaseapp.com",
    projectId: "status-dirot",
    storageBucket: "status-dirot.firebasestorage.app",
    messagingSenderId: "789051480366",
    appId: "1:789051480366:web:9615fc87a22d7fc53102bf"
  },
  // המנהל הראשי — חייב להופיע גם בכללי האבטחה (firestore-loz.rules)
  admins: ["idanamos@gmail.com"],
  // מפתח Web Push: Firebase ← Project settings ← Cloud Messaging ← Web Push certificates ← Generate key pair
  vapidKey: "BA8ngH6mrrKiGuHA1-qFSjhXpYe2LcIGKYhYK4a5Hgwmn_7f6EC47stxosl8s0WUsRfX2qigKVAXErP3fyHuJNo"
};
