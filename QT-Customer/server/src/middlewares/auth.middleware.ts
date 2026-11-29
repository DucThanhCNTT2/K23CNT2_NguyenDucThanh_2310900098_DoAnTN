import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'b6e69bdb1ad40a0d8f27bd9679f4412602c2e525ae1f427f447421b2a4462e49fe8cc4a0bf6cd33fd765ac727fc766bff33ac9a3f0bc1df3b6b40acd5c5f3862';

export interface AuthRequest extends Request {
    user?: {
        id: string;
        role: string;
    };
}

//1 Middleware kiểm tra đăng nhập
export const verifyToken = (req: AuthRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Không tìm thấy token, vui lòng đăng nhập' });
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, JWT_SECRET) as { id: string; role: string };
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({ message: 'Token không hợp lệ hoặc đã hết hạn!' });
    }
};

//2 Middleware kiểm tra quyền truy cập
export const requireRole = (role: string[]) => {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
        if (!req.user || !role.includes(req.user.role)) {
            return res.status(403).json({ message: 'Bạn không có quyền truy cập!' });
        }
        next();
    };
};