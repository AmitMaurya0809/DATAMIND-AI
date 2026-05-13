// backend/src/controllers/queryController.js
const { generateSQLAndCharts, translateInsights } = require('../services/llmService');
const { executeSQL, executeKPIs, getSchema }       = require('../services/sqlService');
const ChatMessage = require('../models/ChatMessage');
const ChatSession = require('../models/ChatSession');
const mongoose    = require('mongoose');

const handleQuery = async (req, res) => {
  const {
    query,
    sessionId  = 'demo',
    language   = 'en',
    dataSource = 'demo',
    inputType  = 'text',
  } = req.body;

  if (!query?.trim()) {
    return res.status(400).json({ error: 'Query is required' });
  }

  const io   = req.io;
  const emit = (step, pct, msg) => {
    if (io) io.to(sessionId).emit('progress', { step, pct, message: msg });
  };

  // CSV sessions use the uploaded sessionId; demo uses 'demo'
  const dbSessionId = dataSource === 'csv' ? sessionId : 'demo';

  console.log(`[Query] dataSource=${dataSource} | dbSessionId=${dbSessionId}`);

  try {
    // 1 — Schema
    emit('schema', 10, 'Reading database schema...');
    const schema = await getSchema(dbSessionId, dataSource);

    if (dataSource === 'csv' && schema.includes('not found')) {
      return res.json({
        canAnswer: false,
        error: 'CSV session expired — please upload your file again.',
      });
    }

    // 2 — Chat history (MongoDB optional)
    emit('history', 20, 'Loading conversation context...');
    let chatHistory = [];
    if (mongoose.connection.readyState === 1) {
      try {
        const recent = await ChatMessage
          .find({ sessionId }).sort({ createdAt: -1 }).limit(6).lean();
        chatHistory = recent.reverse().flatMap(m => [
          { role: 'user',  content: m.userMessage },
          { role: 'model', content: JSON.stringify({ sql: m.sqlGenerated, summary: m.summary }) },
        ]);
      } catch { /* MongoDB optional */ }
    }

    // 3 — Generate SQL + charts
    emit('llm', 40, 'Generating SQL and chart config...');
    const llmResult = await generateSQLAndCharts(query, { schema, chatHistory, retries: 2 });

    if (!llmResult.canAnswer) {
      emit('error', 100, 'Cannot answer');
      return res.json({ canAnswer: false, error: llmResult.errorMessage });
    }

    // 4 — Execute SQL
    emit('sql', 60, 'Executing query...');
    const { rows, rowCount, error: sqlError } = await executeSQL(
      llmResult.sql, dbSessionId, dataSource
    );

    if (sqlError) {
      return res.status(400).json({
        canAnswer: false,
        error: `SQL Error: ${sqlError}. Try rephrasing your question.`,
      });
    }

    // 5 — KPIs
    emit('kpi', 70, 'Computing KPIs...');
    const kpiResults = llmResult.kpis?.length
      ? await executeKPIs(llmResult.kpis, dbSessionId, dataSource)
      : [];

    // 6 — Translate (optional)
    emit('translate', 80, 'Preparing insights...');
    let insights = llmResult.insights || [];
    let summary  = llmResult.summary  || '';
    if (language !== 'en') {
      try {
        const t = await translateInsights(insights, summary, language);
        insights = t.insights;
        summary  = t.summary;
      } catch { /* translation optional */ }
    }

    // 7 — Save to MongoDB (optional)
    emit('save', 90, 'Saving...');
    if (mongoose.connection.readyState === 1) {
      ChatMessage.create({
        sessionId, userId: req.body.userId || 'anonymous',
        userMessage: query, language, sqlGenerated: llmResult.sql,
        charts: llmResult.charts, insights, summary,
        rowCount, dataSource, inputType,
      }).catch(() => {});
      ChatSession.findOneAndUpdate(
        { sessionId },
        {
          $set: { lastActivity: new Date(), dataSource },
          $inc: { messageCount: 1 },
          $setOnInsert: { title: query.substring(0, 60) },
        },
        { upsert: true }
      ).catch(() => {});
    }

    emit('done', 100, 'Dashboard ready! ✅');

    return res.json({
      canAnswer: true,
      data: rows, rowCount,
      charts:  llmResult.charts,
      kpis:    kpiResults,
      insights, summary,
      sql:     llmResult.sql,
      suggestedFollowUps: llmResult.suggestedFollowUps || [],
    });

  } catch (err) {
  console.error('[QueryController]', err.message);
  emit('error', 100, 'Error occurred');
  return res.status(500).json({ error: 'Query failed: ' + err.message });
}
};

// Export both ways for maximum compatibility
module.exports = { handleQuery };
module.exports.handleQuery = handleQuery;
