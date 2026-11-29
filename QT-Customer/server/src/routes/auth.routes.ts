import { Router } from 'express';
import { registerCustomer, login, updateProfile } from '../controllers/auth.controller';
import { verifyToken } from '../middlewares/auth.middleware';

const router = Router();

router.post('/register', registerCustomer);
router.post('/login', login);
router.put('/profile', verifyToken, updateProfile);

export default router;