import { Schema, model, Document } from 'mongoose';

export interface IPurchaseItem {
  productId: Schema.Types.ObjectId;
  quantity: number;
  importPrice: number; // Giá nhập
}

export interface IPurchaseOrder extends Document {
  supplierId: Schema.Types.ObjectId; // Nhà cung cấp
  staffId: Schema.Types.ObjectId;    // Nhân viên thực hiện nhập kho
  items: IPurchaseItem[];
  totalAmount: number;
  note?: string;
  createdAt: Date;
  updatedAt: Date;
}

const purchaseOrderSchema = new Schema<IPurchaseOrder>(
  {
    supplierId: { type: Schema.Types.ObjectId, ref: 'Supplier', required: true },
    staffId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    items: [
      {
        productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
        quantity: { type: Number, required: true, min: 1 },
        importPrice: { type: Number, required: true, min: 0 },
      },
    ],
    totalAmount: { type: Number, required: true },
    note: { type: String },
  },
  { timestamps: true }
);

export const PurchaseOrder = model<IPurchaseOrder>('PurchaseOrder', purchaseOrderSchema);