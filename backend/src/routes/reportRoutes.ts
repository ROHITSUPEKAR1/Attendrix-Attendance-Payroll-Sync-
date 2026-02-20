import { Router } from 'express';
import { getAttendanceReport, getLeaveReport, getPayrollReport } from '../controllers/reportController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate);
router.use(authorize('company_admin', 'manager', 'super_admin'));
router.get('/attendance', getAttendanceReport);
router.get('/leave', getLeaveReport);
router.get('/payroll', getPayrollReport);

export default router;
