const express = require('express');
const {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} = require('../controllers/notificationController');
const authGuard = require('../middleware/authGuard');

const router = express.Router();

router.get('/', authGuard, getNotifications);
router.patch('/read-all', authGuard, markAllNotificationsRead);
router.patch('/:notifId/read', authGuard, markNotificationRead);

module.exports = router;
