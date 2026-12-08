const User = require('../models/User');

const getNotifications = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('notifications');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const notifications = (user.notifications || []).sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
    const unreadCount = notifications.filter((n) => !n.read).length;

    return res.status(200).json({
      success: true,
      notifications,
      unreadCount,
    });
  } catch (err) {
    return next(err);
  }
};

const markNotificationRead = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('notifications');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const notif = user.notifications.id(req.params.notifId);
    if (!notif) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    notif.read = true;
    await user.save();

    return res.status(200).json({
      success: true,
      notification: notif,
    });
  } catch (err) {
    return next(err);
  }
};

const markAllNotificationsRead = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('notifications');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    user.notifications.forEach((n) => {
      n.read = true;
    });
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read.',
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
