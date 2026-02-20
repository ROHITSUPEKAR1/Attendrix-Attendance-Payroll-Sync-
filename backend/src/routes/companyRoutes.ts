import { Router } from 'express';
import { getCompany, updateCompany } from '../controllers/companyController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate);
router.get('/', getCompany);
router.put('/', authorize('company_admin', 'super_admin'), updateCompany);

export default router;
