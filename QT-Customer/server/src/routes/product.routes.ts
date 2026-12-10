import { Router } from 'express';
import {
    createProduct,
    getProducts,
    getProductById,
    updateProduct,
    deleteProduct
} from '../controllers/product.controller';
import { requireRole, verifyToken } from '../middlewares/auth.middleware';

const router = Router();

router.post('/', verifyToken, requireRole(['admin', 'staff']), createProduct);
router.get('/', getProducts);
router.get('/:id', getProductById);
router.put('/:id', verifyToken, requireRole(['admin', 'staff']), updateProduct);
router.delete('/:id', verifyToken, requireRole(['admin']), deleteProduct);

export default router;