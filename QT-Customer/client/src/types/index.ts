export type UserRole = 'member' | 'staff' | 'admin' | 'customer';

export interface User {
  _id?: string;
  id?: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  role: UserRole;
  loyaltyPoints?: number;
}

export interface Category {
  _id: string;
  name: string;
  slug?: string;
  description?: string;
}

export interface Product {
  _id: string;
  name: string;
  slug?: string;
  categoryId?: Category | string;
  price: number;
  originalPrice?: number;
  stock: number;
  unit?: string;
  images?: string[];
  description?: string;
  isFeatured?: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItem {
  productId?: {
    _id: string;
    name: string;
    images?: string[];
    price?: number;
  } | string;
  quantity: number;
  price: number;
}

export interface Order {
  _id: string;
  userId?: string | { name?: string; phone?: string };
  orderItems: OrderItem[];
  shippingAddress?: {
    fullName?: string;
    phone?: string;
    address?: string;
  } | string;
  totalPrice: number;
  discountAmount?: number;
  finalPrice: number;
  paymentMethod?: string;
  paymentStatus?: 'Pending' | 'Paid';
  orderStatus: 'Pending' | 'Processing' | 'Shipping' | 'Delivered' | 'Cancelled';
  createdAt: string;
}

export interface Supplier {
  _id: string;
  name: string;
  contactName?: string;
  phone: string;
  email?: string;
  address?: string;
}

export interface Voucher {
  _id: string;
  code: string;
  discountType: 'fixed' | 'percentage';
  discountValue: number;
  maxDiscountAmount?: number;
  minOrderValue: number;
  usageLimit: number;
  usedCount: number;
  targetRole?: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface AdminUserItem {
  _id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  role: UserRole;
  loyaltyPoints?: number;
  createdAt?: string;
}