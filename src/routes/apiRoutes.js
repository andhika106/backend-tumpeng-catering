
const express = require('express');
const router = express.Router();

const menuController = require('../controllers/menuController');
const calendarController = require('../controllers/calendarController');
const customerController = require('../controllers/customerController');
const orderController = require('../controllers/orderController');
const reviewController = require('../controllers/reviewController');
const authController = require('../controllers/authController');
const authenticateUser = require('../middleware/authMiddleware');

// MENU
router.get('/menus', menuController.getMenus);

// CALENDAR
router.get('/calendar', calendarController.getCalendar);

// CUSTOMER
router.post('/customers/verify', customerController.verifyCustomer);

// ORDER
router.post('/orders', orderController.createOrder);
router.patch('/orders/:id/status', orderController.updateOrderStatus);

// REVIEW
router.get('/reviews', reviewController.getReviews);
router.post('/reviews', reviewController.createReview);

// AUTH
router.post('/auth/request-otp', authController.requestOtp);
router.post('/auth/verify-otp', authController.verifyOtp);
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);
router.get('/auth/me', authenticateUser, authController.getMe);
router.post('/auth/logout', authController.logout);

module.exports = router;
