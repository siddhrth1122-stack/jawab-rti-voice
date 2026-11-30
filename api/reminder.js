// Vercel function for /api/reminder.ics: no logic here (architecture §19.10).
import { handleRequest } from '../server/index.js';
import { readConfig } from '../server/config.js';

export default (req, res) => handleRequest(req, res, readConfig(), console.log, '/api/reminder.ics');
