import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { HomePage } from './pages/users/HomePage';
import { LoginPage } from './pages/users/LoginPage';
import { RegisterPage } from './pages/users/RegisterPage';
import { ProductDetailPage } from './pages/users/ProductDetailPage';
import { CartPage } from './pages/users/CartPage';
import { ProfilePage } from './pages/users/ProfilePage';
import { CheckoutPage } from './pages/users/CheckoutPage';
import { AdminRoute } from './components/AdminRoute';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminProductsPage } from './pages/admin/AdminProductsPage';
import { AdminInventoryPage } from './pages/admin/AdminInventoryPage';
import { AdminSuppliersPage } from './pages/admin/AdminSuppliersPage';
import { AdminVouchersPage } from './pages/admin/AdminVouchersPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { StaffRoute } from './components/StaffRoute';
import { StaffPosPage } from './pages/staff/StaffPosPage';
import { StaffShiftsPage } from './pages/staff/StaffShiftsPage';
import { StaffInventoryPage } from './pages/staff/StaffInventoryPage';

export function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/products/:id" element={<ProductDetailPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminOverviewPage />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/products"
              element={
                <AdminRoute>
                  <AdminProductsPage />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/inventory"
              element={
                <AdminRoute>
                  <AdminInventoryPage />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/suppliers"
              element={
                <AdminRoute>
                  <AdminSuppliersPage />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/vouchers"
              element={
                <AdminRoute>
                  <AdminVouchersPage />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <AdminRoute>
                  <AdminUsersPage />
                </AdminRoute>
              }
            />
            <Route
              path="/staff"
              element={
                <StaffRoute>
                  <StaffPosPage />
                </StaffRoute>
              }
            />
            <Route
              path="/staff/shifts"
              element={
                <StaffRoute>
                  <StaffShiftsPage />
                </StaffRoute>
              }
            />
            <Route
              path="/staff/inventory"
              element={
                <StaffRoute>
                  <StaffInventoryPage />
                </StaffRoute>
              }
            />
            <Route
              path="/staff/purchase-orders"
              element={<Navigate to="/staff/inventory" replace />}
            />
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;