import { Request, Response } from 'express';
import { Voucher } from '../models/Voucher.model';
import { User } from '../models/User.model';

const findCustomerByIdentifier = async (identifier?: unknown, legacyCustomerId?: unknown) => {
    const normalizedIdentifier = typeof identifier === 'string' ? identifier.trim() : '';

    if (normalizedIdentifier) {
        const customer = await User.findOne({
            $or: [
                { phone: normalizedIdentifier },
                { email: normalizedIdentifier.toLowerCase() },
            ],
        });
        if (customer) return customer;
    }

    if (typeof legacyCustomerId === 'string' && /^[0-9a-fA-F]{24}$/.test(legacyCustomerId)) {
        return User.findById(legacyCustomerId);
    }

    return null;
};

//1 Tạo voucher mới
export const createVoucher = async (req: Request, res: Response) => {
    try{
        const {code, description, discountType, discountValue,
            minOrderValue, maxDiscountAmount, startDate,
            endDate, usageLimit, targetRole, isActive,
        } = req.body;

        const normalizedCode = code?.toUpperCase().trim();
        if (!normalizedCode) {
            return res.status(400).json({ message: 'Vui lòng nhập mã voucher!' });
        }
        if (!['fixed', 'percentage'].includes(discountType)) {
            return res.status(400).json({ message: 'Loại giảm giá không hợp lệ!' });
        }
        if (targetRole !== undefined && !['all', 'member'].includes(targetRole)) {
            return res.status(400).json({ message: 'Đối tượng sử dụng voucher không hợp lệ!' });
        }
        if (!Number.isFinite(Number(discountValue)) || Number(discountValue) < 0) {
            return res.status(400).json({ message: 'Giá trị giảm giá không hợp lệ!' });
        }
        if (discountType === 'percentage' && Number(discountValue) > 100) {
            return res.status(400).json({ message: 'Giá trị giảm theo phần trăm không được vượt quá 100%!' });
        }
        if (!Number.isFinite(Number(usageLimit)) || Number(usageLimit) < 1) {
            return res.status(400).json({ message: 'Giới hạn lượt sử dụng không hợp lệ!' });
        }
        if (!startDate || !endDate || Number.isNaN(new Date(startDate).getTime()) || Number.isNaN(new Date(endDate).getTime())) {
            return res.status(400).json({ message: 'Thời gian hiệu lực voucher không hợp lệ!' });
        }
        if (new Date(endDate).getTime() <= new Date(startDate).getTime()) {
            return res.status(400).json({ message: 'Ngày kết thúc phải sau ngày bắt đầu!' });
        }

        const existing = await Voucher.findOne({ code: normalizedCode });
        if (existing) {
            return res.status(400).json({ message: 'Mã voucher này đã tồn tại!' });
        }

        const voucher = new Voucher({
            code: normalizedCode,
            description: typeof description === 'string' && description.trim()
                ? description.trim()
                : `Voucher ${normalizedCode}`,
            discountType,
            discountValue: Number(discountValue),
            minOrderValue: Number(minOrderValue || 0),
            maxDiscountAmount: maxDiscountAmount !== undefined && maxDiscountAmount !== ''
                ? Number(maxDiscountAmount)
                : undefined,
            startDate: new Date(startDate),
            endDate: new Date(endDate),
            usageLimit: Number(usageLimit),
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
        const { code, orderTotal = 0, customerId, customerIdentifier } = req.body;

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
            const customer = await findCustomerByIdentifier(customerIdentifier, customerId);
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
        if (updateData.targetRole !== undefined && !['all', 'member'].includes(updateData.targetRole)) {
            return res.status(400).json({ message: 'Đối tượng sử dụng voucher không hợp lệ!' });
        }
        if (updateData.discountType !== undefined && !['fixed', 'percentage'].includes(updateData.discountType)) {
            return res.status(400).json({ message: 'Loại giảm giá không hợp lệ!' });
        }
        if (updateData.discountValue !== undefined) {
            updateData.discountValue = Number(updateData.discountValue);
            if (!Number.isFinite(updateData.discountValue) || updateData.discountValue < 0) {
                return res.status(400).json({ message: 'Giá trị giảm giá không hợp lệ!' });
            }
            if (updateData.discountType === 'percentage' && updateData.discountValue > 100) {
                return res.status(400).json({ message: 'Giá trị giảm theo phần trăm không được vượt quá 100%!' });
            }
        }
        if (updateData.usageLimit !== undefined) {
            updateData.usageLimit = Number(updateData.usageLimit);
            if (!Number.isInteger(updateData.usageLimit) || updateData.usageLimit < 1) {
                return res.status(400).json({ message: 'Giới hạn lượt sử dụng không hợp lệ!' });
            }
        }
        if (updateData.minOrderValue !== undefined) {
            updateData.minOrderValue = Number(updateData.minOrderValue);
            if (!Number.isFinite(updateData.minOrderValue) || updateData.minOrderValue < 0) {
                return res.status(400).json({ message: 'Giá trị đơn tối thiểu không hợp lệ!' });
            }
        }
        if (updateData.startDate !== undefined) {
            updateData.startDate = new Date(updateData.startDate);
            if (Number.isNaN(updateData.startDate.getTime())) {
                return res.status(400).json({ message: 'Ngày bắt đầu không hợp lệ!' });
            }
        }
        if (updateData.endDate !== undefined) {
            updateData.endDate = new Date(updateData.endDate);
            if (Number.isNaN(updateData.endDate.getTime())) {
                return res.status(400).json({ message: 'Ngày kết thúc không hợp lệ!' });
            }
        }
        if (updateData.startDate && updateData.endDate && updateData.endDate <= updateData.startDate) {
            return res.status(400).json({ message: 'Ngày kết thúc phải sau ngày bắt đầu!' });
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