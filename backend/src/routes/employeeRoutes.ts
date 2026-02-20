import { Router } from 'express';
import { getEmployees, getEmployee, createEmployee, updateEmployee, deleteEmployee } from '../controllers/employeeController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate);
router.get('/', getEmployees);
router.get('/:id', getEmployee);
router.post('/', authorize('company_admin', 'manager', 'super_admin'), createEmployee);
router.put('/:id', authorize('company_admin', 'manager', 'super_admin'), updateEmployee);
router.delete('/:id', authorize('company_admin', 'super_admin'), deleteEmployee);

export default router;
