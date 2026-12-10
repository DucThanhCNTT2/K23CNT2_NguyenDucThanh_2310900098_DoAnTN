import { Request, Response } from 'express';
import { Voucher } from '../models/Voucher.model';
import { User } from '../models/User.model';
//1 Tạo voucher mới
export const createVoucher = async (req: Request, res: Response) => {
    try{
        const {code, description, discountType, discountValue,
            minOrderValue, maxDiscountAmount, startDate,
            endDate, usageLimit, targetRole, isActive,
        } = req.body;

        const normalizedCode = code?.toUpperCase().trim();
        const existing = await Voucher.findOne({ code: normalizedCode });
        if (existing) {
            return res.status(400).json({ message: 'Mã voucher này đã tồn tại!' });
        }

        const voucher = new Voucher({
            code: normalizedCode,
            description,
            discountType,
            discountValue,
            minOrderValue,
            maxDiscountAmount,
            startDate,
            endDate,
            usageLimit,
            targetRole: targetRole || 'member',
            isActive: isActive !== undefined ? isActive : true,
        });

        await voucher.save();
        res.status(201).json({ message: 'Tạo voucher thành công!', voucher });
    }catch (error: any) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

//2 Lấy danh sách voucher
export const getVouchers = async (req: Request, res: Response) => {
    try{
        const vouchers = await Voucher.find().sort({ createdAt: -1});
        res.status(200).json(vouchers);
    }catch (error: any) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

//3 Kiểm tra tính hợp lệ và tính số tiền giảm trước khi thanh toán
export const validateVoucher = async (req: Request, res: Response) => {
    try{
        const { code, orderTotal = 0, customerId} = req.body;

        if (!code) {
            return res.status(400).json({ message: 'Vui lòng nhập mã voucher!' });
        }

        const voucher = await Voucher.findOne({ code: code.toUpperCase().trim(), isActive: true});
        if (!voucher) {
            return res.status(404).json({ message: 'Mã voucher không tồn tại hoặc đã ngừng hoạt động!' });
        }

        const now = new Date();
        if (now < voucher.startDate || now > voucher.endDate) {
            return res.status(400).json({ message: 'Mã voucher chưa có hiệu lực hoặc đã hết hạn!' });
        }

        if (voucher.usedCount >= voucher.usageLimit) {
            return res.status(400).json({ message: 'Voucher đã hết lượt sử dụng!' });
        }

        if (Number(orderTotal) < voucher.minOrderValue) {
            return res.status(400).json({
                message: `Đơn hàng tối thiểu phải từ ${voucher.minOrderValue.toLocaleString()}đ để áp dụng voucher!`
            });
        }

        if (voucher.targetRole === 'member') {
            const customer = customerId ? await User.findById(customerId) : null;
            if (!customer || customer.role !== 'member') {
                return res.status(403).json({ message: 'Voucher này chỉ áp dụng cho Hội viên (member)!' });
            }
        }

        let discountAmount = 0;
        if (voucher.discountType === 'fixed') {
            discountAmount = voucher.discountValue;
        }else if (voucher.discountType === 'percentage') {
            discountAmount = (orderTotal * voucher.discountValue) / 100;
            if (voucher.maxDiscountAmount && discountAmount > voucher.maxDiscountAmount) {
                discountAmount = voucher.maxDiscountAmount;
            }
        }

        const finalPrice = Math.max(0, orderTotal - discountAmount);

        res.status(200).json({ valid: true, message: 'Áp dụng voucher hợp lệ!', voucher, discountAmount, finalPrice});
    }catch (error: any) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

//4 Cập nhật voucher
export const updateVoucher = async (req: Request, res: Response) => {
    try{
        const {id} = req.params;
        const updateData = { ...req.body };
        if (updateData.code) {
            updateData.code = updateData.code.toUpperCase().trim();
        }

        const updated = await Voucher.findByIdAndUpdate(id, updateData, { new: true });
        if (!updated) {
            return res.status(404).json({ message: 'Không tìm thấy voucher!' });
        }

        res.status(200).json({ message: 'Cập nhật voucher thành công!', voucher: updated });
    }catch (error: any) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

//5 Xóa Voucher
export const deleteVoucher = async (req: Request, res: Response) => {
    try{
        const {id} = req.params;
        const deleted = await Voucher.findByIdAndDelete(id);
        if (!deleted) {
            return res.status(404).json({ message: 'Không tìm thấy voucher!' });
        }
        res.status(200).json({ message: 'Xóa voucher thành công!' });
    }catch (error: any) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
}