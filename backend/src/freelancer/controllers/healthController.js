import { getDbStatus } from '../config/db.js';
import { sendSuccess } from '../utils/apiResponse.js';

export function getHealth(_req, res) {
  return sendSuccess(
    res,
    {
      service: 'briefready-freelancer-api',
      status: 'ok',
      database: getDbStatus(),
      timestamp: new Date().toISOString(),
    },
    'Freelancer API is running'
  );
}
