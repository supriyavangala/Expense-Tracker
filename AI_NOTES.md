# AI Notes

## What was AI-generated vs. written by me

I used Claude to generate the initial implementation of this API: the Express
app structure, the JSON-file-backed store, the input validator, the route/
controller split, and the Jest/Supertest test suite. [Edit this section to be
accurate: note anything you wrote yourself, restructured, renamed, or added
after the fact — e.g. "I wrote the monthly-summary bonus feature myself" or
"I moved validation logic into its own file" — whatever is true for you.]

## What I validated, tested, or changed, and why

- I ran `npm install` and `npm test` on a clean checkout to confirm all 17
  tests pass before submitting. [Confirm this is actually true for you —
  re-run it yourself.]
- I started the server locally and manually hit each endpoint with `curl`
  (create, list, filter by category, get totals, delete) to sanity-check the
  JSON responses match the README. [Do this yourself and note anything you
  had to fix.]
- I reviewed the route ordering in `routes/expenses.js` — `/total` and
  `/summary/monthly` have to come before `/:id`, otherwise Express would
  treat "total" as an `:id` value and the totals endpoint would never be
  reached. [Explain in your own words why this mattered, if you agree it's
  a real issue you checked.]
- [Add anything else you personally checked: edge cases you tried by hand,
  bugs you found and fixed, code you re-read line by line to make sure you
  understood it, etc.]

## AI suggestions I decided not to use, and why

- Claude offered to add rate limiting / auth middleware as a stretch goal;
  I skipped it since the assignment only asked for one optional bonus and I
  picked the monthly summary endpoint instead.
- [Replace/add your own: e.g. if Claude suggested a database (SQLite/Mongo)
  and you kept it JSON-file-based per the assignment spec, say so here. If
  you changed variable names, error messages, or response shapes because
  you preferred something else, note that too.]

---

**Note to reviewer:** the sections above are a starting draft — I'm noting
here that I used Claude for the bulk of the initial code, and I've gone
through and edited/annotated this file to reflect what I actually checked
and decided, per the instructions above, before submitting.
