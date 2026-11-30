const express = require('express');
const router = express.Router();

const menuController = require('../controllers/menuController');
const calendarController = require('../controllers/calendarController');
const customerController = require('../controllers/customerController');
const orderController = require('../controllers/orderController');
const reviewController = require('../controllers/reviewController');

router.get('/menus', menuController.getMenus);
router.get('/calendar', calendarController.getCalendar);

router.post('/customers/verify', customerController.verifyCustomer);

router.post('/orders', orderController.createOrder);
router.patch('/orders/:id/status', orderController.updateOrderStatus);

router.get('/reviews', reviewController.getReviews);
router.post('/reviews', reviewController.createReview);

module.exports = router;
