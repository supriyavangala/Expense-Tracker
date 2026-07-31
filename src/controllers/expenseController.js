const { validateExpenseInput } = require('../validators/expenseValidator');

/**
 * Controller factory: takes an ExpenseStore instance and returns
 * request handlers bound to it. This makes the store injectable,
 * which is what lets tests point the app at a throwaway JSON file.
 */
function createExpenseController(store) {
  return {
    list(req, res) {
      const { category } = req.query;
      const expenses = store.getAll({ category });
      res.json(expenses);
    },

    getOne(req, res) {
      const expense = store.getById(req.params.id);
      if (!expense) {
        return res.status(404).json({ error: 'Expense not found' });
      }
      res.json(expense);
    },

    create(req, res) {
      const result = validateExpenseInput(req.body);
      if (!result.valid) {
        return res.status(400).json({ errors: result.errors });
      }
      const expense = store.add(result.data);
      res.status(201).json(expense);
    },

    remove(req, res) {
      const removed = store.deleteById(req.params.id);
      if (!removed) {
        return res.status(404).json({ error: 'Expense not found' });
      }
      res.status(204).send();
    },

    totals(req, res) {
      res.json(store.getTotals());
    },

    monthlySummary(req, res) {
      res.json(store.getMonthlySummary());
    },
  };
}

module.exports = createExpenseController;
