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