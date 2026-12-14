import { Router } from 'express';
import { ROLES } from '../config/constants.js';
import {
  changeDepartment,
  changeStatus,
  getComplaint,
  listComplaints,
  merge,
  retain,
  submitComplaint,
  trackComplaint,
} from '../controllers/complaint.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { submissionLimiter } from '../middleware/rateLimiters.js';
import { uploadPhoto } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  assignSchema,
  citizenListSchema,
  complaintIdParam,
  createComplaintSchema,
  mergeSchema,
  objectIdParam,
  statusUpdateSchema,
} from '../validators/complaint.validators.js';

const router = Router();
const adminOnly = authorize(ROLES.ADMIN);

router.use(authenticate);

router.post(
  '/',
  authorize(ROLES.CITIZEN),
  submissionLimiter,
  uploadPhoto('photo'),
  validate(createComplaintSchema),
  submitComplaint,
);
router.get('/', validate(citizenListSchema, 'query'), listComplaints);
router.get('/track/:complaintId', validate(complaintIdParam, 'params'), trackComplaint);
router.get('/:id', validate(objectIdParam, 'params'), getComplaint);

router.patch('/:id/status', adminOnly, validate(objectIdParam, 'params'), validate(statusUpdateSchema), changeStatus);
router.patch('/:id/department', adminOnly, validate(objectIdParam, 'params'), validate(assignSchema), changeDepartment);
router.post('/:id/merge', adminOnly, validate(objectIdParam, 'params'), validate(mergeSchema), merge);
router.post('/:id/retain', adminOnly, validate(objectIdParam, 'params'), retain);

export default router;
