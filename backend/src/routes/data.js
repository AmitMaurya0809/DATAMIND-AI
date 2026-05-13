const express = require('express');
const router  = express.Router();
const { getSchema } = require('../services/sqlService');

// GET /api/data/schema?sessionId=xxx&dataSource=csv
router.get('/schema', async (req, res) => {
  const { sessionId = 'demo', dataSource = 'demo' } = req.query;
  try {
    const schema = await getSchema(
      dataSource === 'csv' ? sessionId : 'demo',
      dataSource
    );
    res.json({ schema });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
