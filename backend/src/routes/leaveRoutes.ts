import { Router } from 'express';
import { getLeaves, applyLeave, updateLeave } from '../controllers/leaveController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate);
router.get('/', getLeaves);
router.post('/', applyLeave);
router.put('/:id', authorize('company_admin', 'manager', 'super_admin'), updateLeave);

export default router;
