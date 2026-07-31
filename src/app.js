const express = require('express');
const path = require('path');
const ExpenseStore = require('./data/store');
const createExpenseRouter = require('./routes/expenses');

/**
 * Builds and returns an Express app.
 * dataFile lets callers (tests) point the store at a scratch file
 * instead of the real data/expenses.json.
 */
function createApp({ dataFile } = {}) {
  const app = express();
  app.use(express.json());

  const filePath = dataFile || path.join(__dirname, 'data', 'expenses.json');
  const store = new ExpenseStore(filePath);

  app.get('/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/expenses', createExpenseRouter(store));

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // Central error handler (e.g. malformed JSON bodies)
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Malformed JSON in request body' });
    }
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  app.locals.store = store; // exposed for tests that want direct access

  return app;
}

module.exports = createApp;
