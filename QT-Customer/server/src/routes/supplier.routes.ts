import { Router } from 'express';
import {
  createSupplier,
  getSuppliers,
  updateSupplier,
  deleteSupplier,
} from '../controllers/supplier.controller';
import { verifyToken, requireRole } from '../middlewares/auth.middleware';

const router = Router();

router.get('/', verifyToken, requireRole(['admin', 'staff']), getSuppliers);
router.post('/', verifyToken, requireRole(['admin', 'staff']), createSupplier);
router.put('/:id', verifyToken, requireRole(['admin']), updateSupplier);
router.delete('/:id', verifyToken, requireRole(['admin']), deleteSupplier);

export default router;