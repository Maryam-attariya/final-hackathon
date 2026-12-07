const Notification = require('../models/Notification');
const { emitToUser } = require('../config/socket');

// Stores the notification in MongoDB, then pushes it live over Socket.IO.
async function notifyUser(userId, { type = 'info', title, message, booking }) {
  if (!userId) return null;
  const doc = await Notification.create({ user: userId, type, title, message, booking });
  const unreadCount = await Notification.countDocuments({ user: userId, isRead: false });
  emitToUser(userId, 'notification:new', { notification: doc, unreadCount });
  return doc;
}

module.exports = { notifyUser };
