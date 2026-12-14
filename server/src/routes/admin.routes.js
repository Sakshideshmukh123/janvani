import { Router } from 'express';
import { ROLES } from '../config/constants.js';
import {
  analytics,
  clusters,
  dashboard,
  listAllComplaints,
  listDepartments,
  mapData,
  updateDepartment,
} from '../controllers/admin.controller.js';
import { listSmsLog, sendTestSms, smsStatus } from '../controllers/sms.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { smsTestLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import {
  adminListSchema,
  departmentUpdateSchema,
  mapQuerySchema,
  objectIdParam,
} from '../validators/complaint.validators.js';
import { smsLogQuerySchema } from '../validators/sms.validators.js';

const router = Router();

router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/dashboard', dashboard);
router.get('/analytics', analytics);
router.get('/complaints', validate(adminListSchema, 'query'), listAllComplaints);
router.get('/departments', listDepartments);
router.patch('/departments/:id', validate(objectIdParam, 'params'), validate(departmentUpdateSchema), updateDepartment);
router.get('/map', validate(mapQuerySchema, 'query'), mapData);
router.get('/clusters', clusters);
router.get('/sms', smsStatus);
router.get('/sms/log', validate(smsLogQuerySchema, 'query'), listSmsLog);
router.post('/sms/test', smsTestLimiter, sendTestSms);

export default router;
