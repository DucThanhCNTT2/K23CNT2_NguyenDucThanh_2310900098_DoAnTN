import { Schema, model, Document } from 'mongoose';

export interface IProduct extends Document {
  name: string;
  slug: string;
  categoryId: Schema.Types.ObjectId;
  supplierId?: Schema.Types.ObjectId;
  price: number;
  stock: number;
  images: string[];
  description?: string;
  isFeatured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    supplierId: { type: Schema.Types.ObjectId, ref: 'Supplier', default: null },
    price: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    images: [{ type: String }],
    description: { type: String },
    isFeatured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Product = model<IProduct>('Product', productSchema);