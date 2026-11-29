import { Schema, model, Document } from 'mongoose';

export interface ISupplier extends Document {
  name: string;
  contactName: string;
  phone: string;
  email?: string;
  address?: string;
  createdAt: Date;
  updatedAt: Date;
}

const supplierSchema = new Schema<ISupplier>(
  {
    name: { type: String, required: true },
    contactName: { type: String },
    phone: { type: String, required: true },
    email: { type: String },
    address: { type: String },
  },
  { timestamps: true }
);

export const Supplier = model<ISupplier>('Supplier', supplierSchema);