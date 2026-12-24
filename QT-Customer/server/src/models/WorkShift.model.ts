import { Schema, model, Document } from 'mongoose';

export interface IWorkShift extends Document {
  staffId: Schema.Types.ObjectId;     // Nhân viên trực ca
  startTime: Date;                    // Thời gian bắt đầu ca
  endTime?: Date;                     // Thời gian kết thúc ca
  startCash: number;                  // Tiền mặt đầu ca (tiền lẻ thối)
  expectedCash?: number;              // Tiền mặt dự kiến trong hệ thống
  actualCash?: number;                // Tiền mặt thực tế đếm được khi chốt ca
  revenue: number;                    // Tổng doanh thu trong ca
  difference?: number;                // Doanh thu ca - tiền mặt thực tế
  note?: string;                      // Ghi chú chênh lệch
  status: 'Open' | 'Closed';          // Trạng thái ca làm việc
  createdAt: Date;
  updatedAt: Date;
}

const workShiftSchema = new Schema<IWorkShift>(
  {
    staffId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    startTime: { type: Date, default: Date.now },
    endTime: { type: Date },
    startCash: { type: Number, required: true, default: 0 },
    expectedCash: { type: Number, default: 0 },
    actualCash: { type: Number, default: 0 },
    revenue: { type: Number, default: 0 },
    difference: { type: Number, default: 0 },
    note: { type: String },
    status: { type: String, enum: ['Open', 'Closed'], default: 'Open' },
  },
  { timestamps: true }
);

export const WorkShift = model<IWorkShift>('WorkShift', workShiftSchema);