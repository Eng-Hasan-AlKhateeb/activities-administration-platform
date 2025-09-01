const express = require('express');
const router = express.Router();
const authenticate = require('../middlewares/authenticate')
const  { viewProfile, editProfile } = require('../controllers/userController')

router.get('/', authenticate, viewProfile);
router.put('/', authenticate, editProfile);

module.exports = router;
