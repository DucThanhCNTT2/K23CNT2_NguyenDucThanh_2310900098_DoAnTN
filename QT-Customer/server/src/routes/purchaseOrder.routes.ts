import { Router } from 'express';
import { 
  createPurchaseOrder, 
  getPurchaseOrders, 
  getPurchaseOrderById 
} from '../controllers/purchaseOrder.controller';
import { verifyToken, requireRole } from '../middlewares/auth.middleware';

const router = Router();

//Các thao tác nhập kho yêu cầu đăng nhập và có quyền admin/staff
router.post('/', verifyToken, requireRole(['admin', 'staff']), createPurchaseOrder);
router.get('/', verifyToken, requireRole(['admin', 'staff']), getPurchaseOrders);
router.get('/:id', verifyToken, requireRole(['admin', 'staff']), getPurchaseOrderById);

export default router;