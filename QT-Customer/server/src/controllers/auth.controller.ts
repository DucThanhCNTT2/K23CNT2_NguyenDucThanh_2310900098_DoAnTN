import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.model';
import { AuthRequest } from '../middlewares/auth.middleware';

const JWT_SECRET = process.env.JWT_SECRET || 'b6e69bdb1ad40a0d8f27bd9679f4412602c2e525ae1f427f447421b2a4462e49fe8cc4a0bf6cd33fd765ac727fc766bff33ac9a3f0bc1df3b6b40acd5c5f3862';

//1 Khách đăng ký(dùng sđt)
export const registerCustomer = async (req: Request, res: Response) => {
    try {
        const { name, email, phone, password, address } = req.body;
        
        if ( !phone || !password || !name) {
            return res.status(400).json({ message: 'Vui lòng nhập đầy đủ thông tin!' });
        }

        const existingPhone = await User.findOne({ phone });
        if (existingPhone) {
            return res.status(400).json({ message: 'Số điện thoại này đã được sử dụng!' });
        }
        
        if (email && email.trim() !== '') {
            const existingEmail = await User.findOne({ email: email.trim().toLowerCase() });
            if (existingEmail) {
                return res.status(400).json({ message: 'Email này đã được sử dụng!' });
            }
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newMember = new User({
            name,
            email: email && email.trim() !== '' ? email : undefined,
            phone,
            password: hashedPassword,
            address,
            role: 'member',
            loyaltyPoints: 0,
        });

        await newMember.save();

        res.status(201).json({ message: 'Đăng ký thành công!', 
            user:{ 
            id: newMember._id, 
            name: newMember.name, 
            phone: newMember.phone, 
            email: newMember.email, 
            role: newMember.role,
            }, 
        });
    } catch (error: any) {
        res.status(500).json({ message: 'Lỗi server!', error: error.message });
    }
};

//2 Đăng nhập bằng SĐT hoặc email(nếu có)
export const login = async (req: Request, res: Response) => {
    try {
        const { identifier, password } = req.body;

        if ( !identifier || !password ) {
            return res.status(400).json({ message: 'Vui lòng nhập đầy đủ thông tin!' });
        }

        const normalizedIdentifier = String(identifier).trim();
        const user = await User.findOne({
            $or: [
                { phone: normalizedIdentifier },
                { email: normalizedIdentifier.toLowerCase() }
            ]
        });

        if (!user) {
            return res.status(400).json({ message: 'Tài khoản hoặc mật khẩu không chính xác!' });
        }

        const isMatch = await bcrypt.compare(password, user.password as string);
        if (!isMatch) {
            return res.status(400).json({ message: 'Tài khoản hoặc mật khẩu không chính xác!' });   
        }

        const token = jwt.sign(
            { id: user._id, role: user.role },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.status(200).json({
            message: 'Đăng nhập thành công!',
            token,
            user: {
                id: user._id,
                name: user.name,
                phone: user.phone,
                email: user.email,
                role: user.role,
                loyaltyPoints: user.loyaltyPoints,
            },
        });
    }catch (error: any) {
        res.status(500).json({ message: 'Lỗi server!', error: error.message });
    }
};

//3 Cập nhật thông tin cá nhân
export const updateProfile = async (req: AuthRequest, res: Response) => {
    try {
        const { name, phone, email, address } = req.body;

        if (!name || !String(name).trim() || !phone || !String(phone).trim()) {
            return res.status(400).json({ message: 'Họ tên và số điện thoại không được để trống!' });
        }

        const normalizedPhone = String(phone).trim();
        const normalizedEmail = email && String(email).trim()
            ? String(email).trim().toLowerCase()
            : undefined;

        const existingPhone = await User.findOne({
            phone: normalizedPhone,
            _id: { $ne: req.user?.id },
        });
        if (existingPhone) {
            return res.status(400).json({ message: 'Số điện thoại này đã được sử dụng!' });
        }

        if (normalizedEmail) {
            const existingEmail = await User.findOne({
                email: normalizedEmail,
                _id: { $ne: req.user?.id },
            });
            if (existingEmail) {
                return res.status(400).json({ message: 'Email này đã được sử dụng!' });
            }
        }

        const user = await User.findByIdAndUpdate(
            req.user?.id,
            {
                name: String(name).trim(),
                phone: normalizedPhone,
                email: normalizedEmail,
                address: address ? String(address).trim() || undefined : undefined,
            },
            { new: true, runValidators: true }
        );

        if (!user) {
            return res.status(404).json({ message: 'Không tìm thấy tài khoản!' });
        }

        return res.status(200).json({
            message: 'Cập nhật thông tin thành công!',
            user: {
                id: user._id,
                name: user.name,
                phone: user.phone,
                email: user.email,
                address: user.address,
                role: user.role,
                loyaltyPoints: user.loyaltyPoints,
            },
        });
    } catch (error: any) {
        return res.status(500).json({ message: 'Lỗi server!', error: error.message });
    }
};