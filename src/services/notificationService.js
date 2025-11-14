const User = require("../models/User");
const { defaultApp } = require("../config/firebase");

const sendMatchNotification = async (userId, matchedUserId) => {
  // Mock Firebase push notification
  console.log(
    `Mock notification: New match for user ${userId} with ${matchedUserId}`
  );

  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        success: true,
        notificationId: `mock_notification_${Date.now()}`,
      });
    }, 500);
  });
};

const sendMessageNotification = async (matchId, senderId, message) => {
  console.log(
    `Mock message notification for match ${matchId} from ${senderId}`
  );

  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        success: true,
        notificationId: `mock_message_${Date.now()}`,
      });
    }, 500);
  });
};

// const pushNotification = async (notificationBody) => {
//   try {
//     const user = await User.findById(notificationBody?.user);
//     if (!user?.notificationEnabled) {
//       return true;
//     }

//     const tokens = Array.isArray(user.fcm) ? user.fcm : [user.fcm];

//     const message = {
//       tokens: tokens,
//       notification: {
//         title: notificationBody.title,
//         body: notificationBody.description,
//       },
//       data: {},
//       apns: {
//         payload: {
//           aps: {
//             sound: "default", // Sound for iOS
//             badge: user?.notificationCount || 1,
//           },
//         },
//       },
//       android: {
//         notification: {
//           sound: "default", // Sound for Android
//           priority: "high", // Ensure priority for Android
//         },
//       },
//     };

//     await defaultApp.messaging().sendEachForMulticast(message);
//   } catch (error) {
//     console.log(
//       "FCM token is invalid, removing token from user profile:",
//       notificationBody.user,
//       error
//     );
//     return true;
//   }
// };

module.exports = {
  sendMatchNotification,
  sendMessageNotification,
//   pushNotification
};
