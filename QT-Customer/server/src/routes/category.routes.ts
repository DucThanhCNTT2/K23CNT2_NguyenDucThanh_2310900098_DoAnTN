import { Router } from 'express';
import {
    createCategory,
    getCategory,
    updateCategory,
    deleteCategory
} from '../controllers/category.controller';
import { requireRole, verifyToken } from '../middlewares/auth.middleware';

const router = Router();

router.post('/', verifyToken, requireRole(['admin', 'staff']), createCategory);
router.get('/', getCategory);
router.put('/:id', verifyToken, requireRole(['admin', 'staff']), updateCategory);
router.delete('/:id', verifyToken, requireRole(['admin']), deleteCategory);

export default router;