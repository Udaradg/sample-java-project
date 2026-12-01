// Grades this task's result with the shared development grader.
// The agent never sees this folder; harness2 copies it in only when grading.
const path = require('path');
const grader = path.join(process.env.HARNESS2_TASK_DIR, '..', '..', 'checks', 'dev-check.js');
require(grader).main(require('./expected.json'), __dirname);
