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

        const normalizedName = typeof name === 'string' ? name.trim() : '';
        const normalizedPhone = typeof phone === 'string' ? phone.trim() : '';
        const normalizedEmail = typeof email === 'string' && email.trim()
            ? email.trim().toLowerCase()
            : undefined;
        const normalizedAddress = typeof address === 'string' && address.trim()
            ? address.trim()
            : undefined;

        if (!normalizedName || !normalizedPhone || typeof password !== 'string' || !password) {
            return res.status(400).json({ message: 'Vui lòng nhập đầy đủ thông tin!' });
        }

        const existingPhone = await User.findOne({ phone: normalizedPhone });
        if (existingPhone) {
            return res.status(400).json({ message: 'Số điện thoại này đã được sử dụng!' });
        }

        if (normalizedEmail) {
            const existingEmail = await User.findOne({ email: normalizedEmail });
            if (existingEmail) {
                return res.status(400).json({ message: 'Email này đã được sử dụng!' });
            }
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newMember = new User({
            name: normalizedName,
            email: normalizedEmail,
            phone: normalizedPhone,
            password: hashedPassword,
            address: normalizedAddress,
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

//4 Quản trị: lấy danh sách tài khoản
export const getUsers = async (_req: AuthRequest, res: Response) => {
    try {
        const users = await User.find().select('-password').sort({ createdAt: -1 });
        return res.status(200).json(users);
    } catch (error: any) {
        return res.status(500).json({ message: 'Lỗi server!', error: error.message });
    }
};

//5 Quản trị: tạo tài khoản nhân viên hoặc hội viên
export const createUser = async (req: AuthRequest, res: Response) => {
    try {
        const { name, phone, email, address, password, role } = req.body;
        const normalizedName = typeof name === 'string' ? name.trim() : '';
        const normalizedPhone = typeof phone === 'string' ? phone.trim() : '';
        const normalizedEmail = typeof email === 'string' && email.trim()
            ? email.trim().toLowerCase()
            : undefined;
        const normalizedAddress = typeof address === 'string' && address.trim()
            ? address.trim()
            : undefined;

        if (!normalizedName || !normalizedPhone || typeof password !== 'string' || password.length < 6) {
            return res.status(400).json({ message: 'Vui lòng nhập đầy đủ thông tin và mật khẩu ít nhất 6 ký tự!' });
        }

        if (!['member', 'staff', 'admin'].includes(role)) {
            return res.status(400).json({ message: 'Vai trò tài khoản không hợp lệ!' });
        }

        if (await User.findOne({ phone: normalizedPhone })) {
            return res.status(400).json({ message: 'Số điện thoại này đã được sử dụng!' });
        }

        if (normalizedEmail && await User.findOne({ email: normalizedEmail })) {
            return res.status(400).json({ message: 'Email này đã được sử dụng!' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({
            name: normalizedName,
            phone: normalizedPhone,
            email: normalizedEmail,
            address: normalizedAddress,
            password: hashedPassword,
            role,
            loyaltyPoints: 0,
        });

        return res.status(201).json({
            message: 'Tạo tài khoản thành công!',
            user: {
                _id: user._id,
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

//6 Quản trị: cập nhật vai trò tài khoản
export const updateUserRole = async (req: AuthRequest, res: Response) => {
    try {
        const { role } = req.body;
        if (!['member', 'staff', 'admin'].includes(role)) {
            return res.status(400).json({ message: 'Vai trò tài khoản không hợp lệ!' });
        }

        const user = await User.findByIdAndUpdate(
            req.params.id,
            { role },
            { new: true, runValidators: true }
        ).select('-password');

        if (!user) {
            return res.status(404).json({ message: 'Không tìm thấy tài khoản!' });
        }

        return res.status(200).json({ message: 'Cập nhật vai trò thành công!', user });
    } catch (error: any) {
        return res.status(500).json({ message: 'Lỗi server!', error: error.message });
    }
};

//7 Quản trị: xóa tài khoản
export const deleteUser = async (req: AuthRequest, res: Response) => {
    try {
        if (req.params.id === req.user?.id) {
            return res.status(400).json({ message: 'Không thể xóa tài khoản đang đăng nhập!' });
        }

        const user = await User.findByIdAndDelete(req.params.id);
        if (!user) {
            return res.status(404).json({ message: 'Không tìm thấy tài khoản!' });
        }

        return res.status(200).json({ message: 'Xóa tài khoản thành công!' });
    } catch (error: any) {
        return res.status(500).json({ message: 'Lỗi server!', error: error.message });
    }
};