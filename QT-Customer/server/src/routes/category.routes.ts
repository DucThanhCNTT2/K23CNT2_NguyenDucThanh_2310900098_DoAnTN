import { Router } from 'express';
import {
    createCategory,
    getCategory,
    updateCategory,
    deleteCategory
} from '../controllers/category.controller';

const router = Router();

router.post('/', createCategory);
router.get('/', getCategory);
router.put('/:id', updateCategory);
router.delete('/:id', deleteCategory);

export default router;