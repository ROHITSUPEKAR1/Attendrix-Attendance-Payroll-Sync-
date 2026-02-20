import { Router } from 'express';
import { checkIn, checkOut, getAttendance, updateAttendance, getTodayAttendance } from '../controllers/attendanceController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate);
router.post('/checkin', checkIn);
router.post('/checkout', checkOut);
router.get('/', getAttendance);
router.get('/today', getTodayAttendance);
router.put('/:id', authorize('company_admin', 'manager', 'super_admin'), updateAttendance);

export default router;
