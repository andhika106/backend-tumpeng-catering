
const express = require('express');
const router = express.Router();

const menuController = require('../controllers/menuController');
const calendarController = require('../controllers/calendarController');
const customerController = require('../controllers/customerController');
const orderController = require('../controllers/orderController');
const reviewController = require('../controllers/reviewController');
const authController = require('../controllers/authController');
const adminController = require('../controllers/adminController');

const {
    authenticateUser,
    requireAdmin
} = require('../middleware/authMiddleware');

// ==========================================
// MENU
// ==========================================

router.get('/menus', menuController.getMenus);

// ==========================================
// CALENDAR
// ==========================================

router.get('/calendar', calendarController.getCalendar);

// ==========================================
// CUSTOMER
// ==========================================

router.post('/customers/verify', customerController.verifyCustomer);

// ==========================================
// ORDER
// ==========================================

router.post('/orders', orderController.createOrder);
router.patch('/orders/:id/status', orderController.updateOrderStatus);

// ==========================================
// REVIEW
// ==========================================

router.get('/reviews', reviewController.getReviews);
router.post('/reviews', reviewController.createReview);

// ==========================================
// AUTH
// ==========================================

router.post('/auth/request-otp', authController.requestOtp);
router.post('/auth/verify-otp', authController.verifyOtp);
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);

router.get(
    '/auth/me',
    authenticateUser,
    authController.getMe
);

router.post('/auth/logout', authController.logout);

// ==========================================
// ADMIN - DASHBOARD
// ==========================================

router.get(
    '/admin/stats',
    authenticateUser,
    requireAdmin,
    adminController.getStats
);

// ==========================================
// ADMIN - ORDERS
// ==========================================

router.get(
    '/admin/orders',
    authenticateUser,
    requireAdmin,
    adminController.getOrders
);

router.patch(
    '/admin/orders/:id',
    authenticateUser,
    requireAdmin,
    adminController.updateOrder
);

// ==========================================
// ADMIN - MENUS
// ==========================================

router.post(
    '/admin/menus',
    authenticateUser,
    requireAdmin,
    menuController.createMenu
);

router.patch(
    '/admin/menus/:id',
    authenticateUser,
    requireAdmin,
    menuController.updateMenu
);

router.delete(
    '/admin/menus/:id',
    authenticateUser,
    requireAdmin,
    menuController.deleteMenu
);

// ==========================================
// ADMIN - CALENDAR
// ==========================================

router.put(
    '/admin/calendar/:date',
    authenticateUser,
    requireAdmin,
    calendarController.updateCalendarOverride
);

// ==========================================
// ADMIN - REVIEWS
// ==========================================

router.get(
    '/admin/reviews',
    authenticateUser,
    requireAdmin,
    reviewController.getAdminReviews
);

router.patch(
    '/admin/reviews/:id/visibility',
    authenticateUser,
    requireAdmin,
    reviewController.updateReviewVisibility
);

// ==========================================
// ADMIN - CUSTOMERS
// ==========================================

router.get(
    '/admin/customers',
    authenticateUser,
    requireAdmin,
    adminController.getCustomers
);

module.exports = router;
