import { Router } from 'express';
import {
    createUser,
    getUsers,
    updateUserRole,
} from '../controllers/auth.controller';
import { verifyToken, requireRole } from '../middlewares/auth.middleware';

const router = Router();

router.get('/', verifyToken, requireRole(['admin']), getUsers);
router.post('/', verifyToken, requireRole(['admin']), createUser);
router.put('/:id/role', verifyToken, requireRole(['admin']), updateUserRole);

export default router;
