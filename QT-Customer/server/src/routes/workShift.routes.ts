import { Router } from 'express';
import { openShift, closeShift, getCurrentShift, getShifts} from '../controllers/workShift.controller';
import { verifyToken, requireRole } from '../middlewares/auth.middleware';

const router = Router();

router.post('/open', verifyToken, requireRole(['admin', 'staff']), openShift);
router.put('/:id/close', verifyToken, requireRole(['admin', 'staff']), closeShift);
router.get('/current', verifyToken, requireRole(['admin', 'staff']), getCurrentShift);
router.get('/', verifyToken, requireRole(['admin', 'staff']), getShifts);

export default router;