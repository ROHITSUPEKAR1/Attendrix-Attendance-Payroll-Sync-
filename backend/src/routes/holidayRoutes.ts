import { Router } from 'express';
import { getHolidays, createHoliday, updateHoliday, deleteHoliday } from '../controllers/holidayController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate);
router.get('/', getHolidays);
router.post('/', authorize('company_admin', 'super_admin'), createHoliday);
router.put('/:id', authorize('company_admin', 'super_admin'), updateHoliday);
router.delete('/:id', authorize('company_admin', 'super_admin'), deleteHoliday);

export default router;
