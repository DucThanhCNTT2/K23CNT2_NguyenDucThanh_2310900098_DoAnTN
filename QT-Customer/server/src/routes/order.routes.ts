import { Router } from 'express';
import {
  createOrder,
  getAllOrders,
  getMyOrders,
  updateOrderStatus,
} from '../controllers/order.controller';
import { verifyToken, requireRole } from '../middlewares/auth.middleware';

const router = Router();

// Tạo đơn hàng mới (Cả hội viên đặt online lẫn nhân viên tạo hóa đơn POS đều dùng được)
router.post('/', verifyToken, createOrder);

// Hội viên xem lịch sử mua hàng của bản thân
router.get('/my-orders', verifyToken, getMyOrders);

// Admin & Staff xem toàn bộ hóa đơn
router.get('/', verifyToken, requireRole(['admin', 'staff']), getAllOrders);

// Admin & Staff cập nhật trạng thái đơn hàng / hoàn kho nếu hủy
router.put('/:id/status', verifyToken, requireRole(['admin', 'staff']), updateOrderStatus);

export default router;