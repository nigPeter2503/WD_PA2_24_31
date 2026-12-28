import { ConfigError } from './config.js';
import { runReminderCommand } from './reminders.js';

try {
  await runReminderCommand();
} catch (error) {
  console.error(error instanceof ConfigError ? error.message : 'The reminder command could not finish.');
  process.exitCode = 1;
}
