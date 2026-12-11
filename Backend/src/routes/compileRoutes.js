const express = require('express');
const { handleCompile } = require('../controllers/compileController');

const router = express.Router();

router.post('/compile', handleCompile);

module.exports = router;
