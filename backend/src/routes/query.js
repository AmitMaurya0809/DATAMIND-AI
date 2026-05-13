const express    = require('express');
const router     = express.Router();
const controller = require('../controllers/queryController');

// Guard: fail loudly if controller didn't export handleQuery
if (typeof controller.handleQuery !== 'function') {
  throw new Error('[query.js] queryController.handleQuery is not a function — check exports in queryController.js');
}

router.post('/', (req, res) => controller.handleQuery(req, res));

module.exports = router;
