const { scheduleLowStockJob } = require('./lowStockJob');
const { scheduleCleanupJob } = require('./cleanupJob');

const tasks = [];

function startJobs() {
  if (tasks.length > 0) return;
  tasks.push(scheduleLowStockJob(), scheduleCleanupJob());
  console.log('[Jobs] Registered scheduled jobs (Asia/Kolkata)');
}

function stopJobs() {
  for (const task of tasks) {
    task.stop();
  }
  tasks.length = 0;
  console.log('[Jobs] Stopped scheduled jobs');
}

module.exports = {
  startJobs,
  stopJobs,
};
