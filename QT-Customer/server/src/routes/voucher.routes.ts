import { Router } from 'express';
import { createVoucher, getVouchers, validateVoucher, updateVoucher, deleteVoucher } from '../controllers/voucher.controller';
import { verifyToken, requireRole } from '../middlewares/auth.middleware';

const router = Router();

router.post('/validate', verifyToken, validateVoucher);
router.get('/', verifyToken, getVouchers);
router.post('/', verifyToken, requireRole(['admin']), createVoucher);
router.put('/:id', verifyToken, requireRole(['admin']), updateVoucher);
router.delete('/:id', verifyToken, requireRole(['admin']), deleteVoucher);

export default router;