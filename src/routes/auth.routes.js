const router = require('express').Router();
const auth   = require('../middleware/auth.middleware');
const ctrl   = require('../controllers/auth.controller');

// Public
router.post('/login',    ctrl.login);
router.post('/register', ctrl.register);
router.post('/refresh',  ctrl.refresh);
router.post('/logout',   ctrl.logout);

// Protected
router.get('/me',                  auth, ctrl.me);
router.patch('/profile',           auth, ctrl.updateProfile);
router.patch('/change-password',   auth, ctrl.changePassword);

module.exports = router;
