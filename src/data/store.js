const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

/**
 * File-backed store for expenses.
 * Keeps an in-memory array in sync with a JSON file on disk so the
 * data survives server restarts, while reads/writes stay simple.
 */
class ExpenseStore {
  constructor(filePath) {
    this.filePath = filePath;
    this.expenses = this._load();
  }

  _load() {
    try {
      if (!fs.existsSync(this.filePath)) {
        fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
        fs.writeFileSync(this.filePath, '[]', 'utf-8');
        return [];
      }
      const raw = fs.readFileSync(this.filePath, 'utf-8');
      return raw.trim() ? JSON.parse(raw) : [];
    } catch (err) {
      // Corrupt or unreadable file: start fresh rather than crashing the server.
      return [];
    }
  }

  _save() {
    fs.writeFileSync(this.filePath, JSON.stringify(this.expenses, null, 2), 'utf-8');
  }

  getAll({ category } = {}) {
    if (category) {
      return this.expenses.filter(
        (e) => e.category.toLowerCase() === category.toLowerCase()
      );
    }
    return [...this.expenses];
  }

  getById(id) {
    return this.expenses.find((e) => e.id === id);
  }

  add({ title, amount, category, date }) {
    const expense = {
      id: crypto.randomUUID(),
      title,
      amount,
      category,
      date,
    };
    this.expenses.push(expense);
    this._save();
    return expense;
  }

  deleteById(id) {
    const index = this.expenses.findIndex((e) => e.id === id);
    if (index === -1) return null;
    const [removed] = this.expenses.splice(index, 1);
    this._save();
    return removed;
  }

  getTotals() {
    const overall = this.expenses.reduce((sum, e) => sum + e.amount, 0);
    const byCategory = this.expenses.reduce((acc, e) => {
      acc[e.category] = (acc[e.category] || 0) + e.amount;
      return acc;
    }, {});
    return { overall: round2(overall), byCategory: mapValuesRound2(byCategory) };
  }

  getMonthlySummary() {
    // Groups totals by YYYY-MM, derived from each expense's date field.
    const byMonth = this.expenses.reduce((acc, e) => {
      const month = String(e.date).slice(0, 7); // "YYYY-MM-DD" -> "YYYY-MM"
      acc[month] = (acc[month] || 0) + e.amount;
      return acc;
    }, {});
    return mapValuesRound2(byMonth);
  }

  // Test helper: wipe the store back to empty.
  clear() {
    this.expenses = [];
    this._save();
  }
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function mapValuesRound2(obj) {
  return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, round2(v)]));
}

module.exports = ExpenseStore;
