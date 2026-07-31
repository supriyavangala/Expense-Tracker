const express = require('express');

function createExpenseRouter(store) {
  const router = express.Router();
  const controller = require('../controllers/expenseController')(store);

  // Specific routes before the "/:id" catch-all so "total"/"summary"
  // aren't swallowed as an id lookup.
  router.get('/total', controller.totals);
  router.get('/summary/monthly', controller.monthlySummary);

  router.get('/', controller.list);
  router.get('/:id', controller.getOne);
  router.post('/', controller.create);
  router.delete('/:id', controller.remove);

  return router;
}

module.exports = createExpenseRouter;
