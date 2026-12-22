import { Schema, model, Document } from 'mongoose';

export interface IOrderItem {
  productId: Schema.Types.ObjectId;
  quantity: number;
  price: number;
}

export interface IOrder extends Document {
  userId?: Schema.Types.ObjectId;
  orderItems: IOrderItem[];
  shippingAddress?: {
    fullName: string;
    phone: string;
    address: string;
  };
  totalPrice: number;       // Tổng tiền hàng trước giảm giá
  discountAmount: number;   // Số tiền được giảm từ voucher
  finalPrice: number;       // Tổng tiền cuối cùng phải thanh toán (totalPrice - discountAmount)
  voucherId?: Schema.Types.ObjectId; // Voucher đã áp dụng (nếu có)
  paymentMethod: string;
  paymentStatus: 'Pending' | 'Paid';
  orderStatus: 'Pending' | 'Processing' | 'Shipping' | 'Delivered' | 'Cancelled';
  createdAt: Date;
  updatedAt: Date;
}

const orderSchema = new Schema<IOrder>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: false },
    orderItems: [
      {
        productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
        quantity: { type: Number, required: true, min: 1 },
        price: { type: Number, required: true },
      },
    ],
    shippingAddress: {
      fullName: { type: String },
      phone: { type: String },
      address: { type: String },
    },
    totalPrice: { type: Number, required: true },
    discountAmount: { type: Number, default: 0 },
    finalPrice: { type: Number, required: true },
    voucherId: { type: Schema.Types.ObjectId, ref: 'Voucher' },
    paymentMethod: { type: String, default: 'COD' },
    paymentStatus: { 
      type: String, 
      enum: ['Pending', 'Paid'], 
      default: 'Pending' 
    },
    orderStatus: { 
      type: String, 
      enum: ['Pending', 'Processing', 'Shipping', 'Delivered', 'Cancelled'], 
      default: 'Pending' 
    },
  },
  { timestamps: true }
);

export const Order = model<IOrder>('Order', orderSchema);