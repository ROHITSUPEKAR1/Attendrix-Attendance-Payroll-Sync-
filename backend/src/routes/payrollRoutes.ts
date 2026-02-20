import { Router } from 'express';
import { getPayroll, generatePayroll, getPayrollById } from '../controllers/payrollController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate);
router.get('/', getPayroll);
router.get('/:id', getPayrollById);
router.post('/generate', authorize('company_admin', 'super_admin'), generatePayroll);

export default router;
