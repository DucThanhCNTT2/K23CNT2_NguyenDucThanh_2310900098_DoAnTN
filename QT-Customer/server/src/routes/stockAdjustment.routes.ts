import { Router } from 'express';
import { 
  createStockAdjustment, 
  getStockAdjustments 
} from '../controllers/stockAdjustment.controller';
import { verifyToken, requireRole } from '../middlewares/auth.middleware';

const router = Router();

router.get('/', verifyToken, requireRole(['admin', 'staff']), getStockAdjustments);
router.post('/', verifyToken, requireRole(['admin', 'staff']), createStockAdjustment);

export default router;