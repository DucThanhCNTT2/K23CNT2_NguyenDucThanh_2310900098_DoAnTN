import { Schema, model, Document } from 'mongoose';

export interface IAdjustmentItem {
  productId: Schema.Types.ObjectId;
  quantity: number; // Số lượng điều chỉnh (+ tăng, - giảm)
}

export interface IStockAdjustment extends Document {
  staffId: Schema.Types.ObjectId;     // Nhân viên kiểm kê / điều chỉnh
  items: IAdjustmentItem[];
  reason: string;                     // Lý do: Kiểm kê định kỳ, hàng hỏng, hụt kho, xuất hủy...
  type: 'IN' | 'OUT';                 // IN: Nhập bù/kiểm kê tăng, OUT: Xuất hủy/hỏng
  createdAt: Date;
  updatedAt: Date;
}

const stockAdjustmentSchema = new Schema<IStockAdjustment>(
  {
    staffId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    items: [
      {
        productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
        quantity: { type: Number, required: true },
      },
    ],
    reason: { type: String, required: true },
    type: { type: String, enum: ['IN', 'OUT'], required: true },
  },
  { timestamps: true }
);

export const StockAdjustment = model<IStockAdjustment>('StockAdjustment', stockAdjustmentSchema);