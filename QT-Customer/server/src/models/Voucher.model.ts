import { Schema, model, Document } from 'mongoose';

export interface IVoucher extends Document {
  code: string;                 // Mã voucher (ví dụ: QT10K, MEMBER20...)
  description: string;          // Mô tả ưu đãi (ví dụ: Giảm 20% cho hội viên thân thiết)
  discountType: 'percentage' | 'fixed'; // percentage: Giảm theo %, fixed: Giảm số tiền cố định
  discountValue: number;        // Giá trị giảm (VD: 20 nếu là %, hoặc 50000 nếu là VNĐ)
  minOrderValue: number;        // Giá trị đơn hàng tối thiểu để áp dụng
  maxDiscountAmount?: number;   // Mức giảm tối đa (dành cho giảm theo %)
  startDate: Date;              // Ngày bắt đầu có hiệu lực
  endDate: Date;                // Ngày hết hạn
  usageLimit: number;           // Tổng số lượng mã có thể sử dụng
  usedCount: number;            // Số lượng mã đã được sử dụng thực tế
  targetRole: 'all' | 'member'; // Đối tượng áp dụng: 'all' (Tất cả), 'member' (Chỉ hội viên thân thiết)
  isActive: boolean;            // Trạng thái bật/tắt voucher
  createdAt: Date;
  updatedAt: Date;
}

const voucherSchema = new Schema<IVoucher>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    description: { type: String, required: true },
    discountType: { type: String, enum: ['percentage', 'fixed'], required: true },
    discountValue: { type: Number, required: true, min: 0 },
    minOrderValue: { type: Number, default: 0, min: 0 },
    maxDiscountAmount: { type: Number },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    usageLimit: { type: Number, required: true, min: 1 },
    usedCount: { type: Number, default: 0, min: 0 },
    targetRole: { type: String, enum: ['all', 'member'], default: 'member' }, // Mặc định dành cho hội viên
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Voucher = model<IVoucher>('Voucher', voucherSchema);