import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { Plus, Edit3, Trash2 } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import type { Category, Product, Supplier } from '../../types';
import { AdminLayout } from '../../components/AdminLayout';
import type { AdminNotice } from '../../components/AdminLayout';
import { resolveProductImage, getProductPlaceholder } from '../../utils/imageFallback';

const formatVND = (n: number) => `${(n || 0).toLocaleString('vi-VN')}đ`;
const getApiErrorMessage = (err: unknown, fallback: string) =>
  axios.isAxiosError<{ message?: string }>(err)
    ? err.response?.data?.message || fallback
    : fallback;

export const AdminProductsPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [notice, setNotice] = useState<AdminNotice | null>(null);

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editCategoryId, setEditCategoryId] = useState('');
  const [editSupplierId, setEditSupplierId] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editStock, setEditStock] = useState('0');
  const [editDescription, setEditDescription] = useState('');
  const [editImagesText, setEditImagesText] = useState('');
  const [editSelectedImages, setEditSelectedImages] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('0');
  const [description, setDescription] = useState('');
  const [imagesText, setImagesText] = useState('');
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [productSearch, setProductSearch] = useState('');

  const loadData = useCallback(async () => {
    const [prodRes, catRes, supRes] = await Promise.all([
      axiosClient.get('/products').catch(() => ({ data: [] })),
      axiosClient.get('/categories').catch(() => ({ data: [] })),
      axiosClient.get('/suppliers').catch(() => ({ data: [] })),
    ]);
    const prods = Array.isArray(prodRes.data) ? prodRes.data : prodRes.data.products || [];
    const cats = Array.isArray(catRes.data) ? catRes.data : catRes.data.categories || [];
    const sups = Array.isArray(supRes.data) ? supRes.data : supRes.data.suppliers || [];
    setProducts(prods);
    setCategories(cats);
    setSuppliers(sups);
    setCategoryId((current) => current || cats[0]?._id || '');
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadData();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadData]);

  const resetForm = () => {
    setEditingProduct(null);
    setEditModalOpen(false);
    setEditName('');
    setEditCategoryId('');
    setEditSupplierId('');
    setEditPrice('');
    setEditStock('0');
    setEditDescription('');
    setEditImagesText('');
    setEditSelectedImages([]);
    setName('');
    setSupplierId('');
    setPrice('');
    setStock('0');
    setDescription('');
    setImagesText('');
    setSelectedImages([]);
    if (categories[0]?._id) setCategoryId(categories[0]._id);
  };

  const handleEdit = (p: Product) => {
    setEditingProduct(p);
    setEditModalOpen(true);
    setEditName(p.name);
    setEditCategoryId(
      typeof p.categoryId === 'object' && p.categoryId ? p.categoryId._id : p.categoryId || ''
    );
    setEditSupplierId(
      typeof p.supplierId === 'object' && p.supplierId ? p.supplierId._id : p.supplierId || ''
    );
    setEditPrice(String(p.price));
    setEditStock(String(p.stock));
    setEditDescription(p.description || '');
    setEditImagesText((p.images || []).join('\n'));
    setEditSelectedImages([]);
  };

  const handleImageFiles = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    const oversized = files.find((file) => file.size > 2 * 1024 * 1024);
    if (oversized) {
      setNotice({ type: 'error', text: 'Mỗi ảnh tải lên không được vượt quá 2MB.' });
      event.target.value = '';
      return;
    }

    const dataUrls = await Promise.all(
      files.map(
        (file) =>
          new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh'));
            reader.readAsDataURL(file);
          })
      )
    );
    setSelectedImages((current) => [...current, ...dataUrls]);
  };

  const handleEditImageFiles = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    const oversized = files.find((file) => file.size > 2 * 1024 * 1024);
    if (oversized) {
      setNotice({ type: 'error', text: 'Mỗi ảnh tải lên không được vượt quá 2MB.' });
      event.target.value = '';
      return;
    }

    const dataUrls = await Promise.all(
      files.map(
        (file) =>
          new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh'));
            reader.readAsDataURL(file);
          })
      )
    );
    setEditSelectedImages((current) => [...current, ...dataUrls]);
  };

  const handleSubmitProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const images = imagesText
      .split(/\r?\n/)
      .map((u) => u.trim())
      .filter(Boolean);
    const combinedImages = [...images, ...selectedImages]
      .filter((url, index, list) => list.indexOf(url) === index);

    const payload = {
      name: name.trim(),
      categoryId: categoryId || undefined,
      supplierId: supplierId || undefined,
      price: Number(price),
      stock: Number(stock),
      description: description.trim() || undefined,
      images: combinedImages,
    };

    try {
      await axiosClient.post('/products', payload);
      setNotice({ type: 'success', text: 'Đã thêm sản phẩm mới!' });
      resetForm();
      loadData();
    } catch (err: unknown) {
      setNotice({ type: 'error', text: getApiErrorMessage(err, 'Lưu sản phẩm thất bại') });
    }
  };

  const handleUpdateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    const images = editImagesText
      .split(/\r?\n/)
      .map((url) => url.trim())
      .filter(Boolean);
    const combinedImages = [...images, ...editSelectedImages]
      .filter((url, index, list) => list.indexOf(url) === index);

    try {
      await axiosClient.put(`/products/${editingProduct._id}`, {
        name: editName.trim(),
        categoryId: editCategoryId || undefined,
        supplierId: editSupplierId || null,
        price: Number(editPrice),
        stock: Number(editStock),
        description: editDescription.trim() || undefined,
        images: combinedImages,
      });
      setNotice({ type: 'success', text: 'Đã cập nhật sản phẩm!' });
      resetForm();
      loadData();
    } catch (err: unknown) {
      setNotice({ type: 'error', text: getApiErrorMessage(err, 'Cập nhật sản phẩm thất bại') });
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await axiosClient.delete(`/products/${id}`);
      setNotice({ type: 'success', text: 'Đã xóa sản phẩm!' });
      loadData();
    } catch (err: unknown) {
      setNotice({ type: 'error', text: getApiErrorMessage(err, 'Xóa sản phẩm thất bại') });
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    try {
      await axiosClient.post('/categories', {
        name: catName.trim(),
        description: catDesc.trim() || undefined,
      });
      setCatName('');
      setCatDesc('');
      setNotice({ type: 'success', text: 'Đã thêm danh mục mới!' });
      loadData();
    } catch (err: unknown) {
      setNotice({ type: 'error', text: getApiErrorMessage(err, 'Thêm danh mục thất bại') });
    }
  };

  const handleDeleteCategory = async (id: string) => {
    try {
      await axiosClient.delete(`/categories/${id}`);
      setNotice({ type: 'success', text: 'Đã xóa danh mục!' });
      await loadData();
    } catch (err: unknown) {
      setNotice({ type: 'error', text: getApiErrorMessage(err, 'Xóa danh mục thất bại') });
    }
  };

  const normalizedProductSearch = productSearch
    .trim()
    .normalize('NFC')
    .toLocaleLowerCase('vi-VN');
  const filteredProducts = products.filter((product) =>
    product.name.normalize('NFC').toLocaleLowerCase('vi-VN').includes(normalizedProductSearch)
  );

  return (
    <AdminLayout notice={notice} onClearNotice={() => setNotice(null)}>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-6">
          <form
            onSubmit={handleSubmitProduct}
            className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h1 className="font-bold text-base text-stone-900">
                Thêm sản phẩm
              </h1>
            </div>

            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tên sản phẩm *"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />

            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
            >
              <option value="">-- Chọn danh mục --</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
            >
              <option value="">-- Chọn nhà cung cấp --</option>
              {suppliers.map((supplier) => (
                <option key={supplier._id} value={supplier._id}>
                  {supplier.name} — {supplier.phone}
                </option>
              ))}
            </select>

            <input
              type="number"
              required
              min={0}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Giá bán (đ) *"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />

            <input
              type="number"
              required
              min={0}
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              placeholder="Tồn kho *"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />

            <textarea
              rows={3}
              value={imagesText}
              onChange={(e) => setImagesText(e.target.value)}
              placeholder="Link ảnh (mỗi dòng 1 URL hoặc /images/...)"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />

            <div className="space-y-2">
              <label className="block text-sm font-semibold text-stone-700">
                Chọn tệp ảnh từ máy
              </label>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageFiles}
                className="w-full text-xs text-stone-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-orange-100 file:text-orange-700 file:font-semibold hover:file:bg-orange-200"
              />
              <p className="text-xs text-stone-500">Có thể chọn nhiều ảnh, mỗi ảnh tối đa 2MB.</p>

              {selectedImages.length > 0 && (
                <div className="grid grid-cols-4 gap-2">
                  {selectedImages.map((image, index) => (
                    <div
                      key={`${index}-${image.slice(0, 24)}`}
                      className="relative aspect-square rounded-lg border border-stone-200 p-1 bg-white"
                    >
                      <img
                        src={image}
                        alt={`Ảnh đã chọn ${index + 1}`}
                        className="w-full h-full object-contain"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedImages((current) =>
                            current.filter((_, itemIndex) => itemIndex !== index)
                          )
                        }
                        className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-orange-600 text-white text-xs font-bold cursor-pointer"
                        aria-label="Xóa ảnh đã chọn"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả sản phẩm"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold text-sm cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Thêm sản phẩm
            </button>
          </form>

          <form
            onSubmit={handleAddCategory}
            className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3"
          >
            <h2 className="font-bold text-sm text-stone-900">Thêm danh mục</h2>
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Tên danh mục *"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
            <input
              type="text"
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Mô tả"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs cursor-pointer"
            >
              Tạo danh mục
            </button>
          </form>

        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
          <h2 className="font-bold text-lg text-stone-900">
            Danh sách sản phẩm ({filteredProducts.length}/{products.length})
          </h2>
          <input
            type="search"
            value={productSearch}
            onChange={(e) => setProductSearch(e.target.value)}
            placeholder="Tìm kiếm sản phẩm theo tên..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
          />
          <div className="divide-y divide-stone-100 max-h-[65vh] overflow-y-auto pr-2">
            {filteredProducts.map((p) => (
              <div key={p._id} className="py-3.5 flex items-center justify-between gap-4 text-sm">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={resolveProductImage(p.images, p.name)}
                    alt={p.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = getProductPlaceholder(p.name);
                    }}
                    className="w-14 h-14 object-contain rounded-xl border border-stone-100 p-1 bg-white shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-bold text-stone-900 truncate">{p.name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="font-bold text-orange-600">{formatVND(p.price)}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          p.stock <= 5
                            ? 'bg-amber-300 text-stone-900'
                            : 'bg-stone-100 text-stone-700'
                        }`}
                      >
                        Tồn: {p.stock}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleEdit(p)}
                    className="p-2 rounded-lg border border-stone-200 hover:border-orange-400 text-stone-700 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteProduct(p._id)}
                    className="p-2 rounded-lg border border-stone-200 hover:border-amber-500 text-orange-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {!filteredProducts.length && (
              <p className="py-8 text-center text-sm text-stone-500">
                Không tìm thấy sản phẩm phù hợp.
              </p>
            )}
          </div>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
            <h2 className="font-bold text-lg text-stone-900">
              Danh sách danh mục ({categories.length})
            </h2>
            <div className="max-h-48 overflow-y-auto divide-y divide-stone-100 pr-1">
              {categories.map((category) => (
                <div key={category._id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-stone-900 truncate">{category.name}</p>
                    {category.description && (
                      <p className="text-xs text-stone-500 truncate">{category.description}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(category._id)}
                    className="p-1.5 rounded-lg border border-stone-200 hover:border-red-400 text-red-600 cursor-pointer shrink-0"
                    aria-label={`Xóa danh mục ${category.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {!categories.length && (
                <p className="py-4 text-xs text-stone-500">Chưa có danh mục nào.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {editModalOpen && editingProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-product-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) resetForm();
          }}
        >
          <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-stone-200">
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b border-stone-100 bg-white">
              <div>
                <p className="text-xs font-semibold text-orange-600 uppercase">Chỉnh sửa</p>
                <h2 id="edit-product-title" className="text-lg font-bold text-stone-900">
                  {editingProduct.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={resetForm}
                className="w-9 h-9 rounded-lg border border-stone-200 hover:border-amber-500 text-stone-700 cursor-pointer"
                aria-label="Đóng cửa sổ sửa sản phẩm"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleUpdateProduct} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-stone-700 mb-1">Tên sản phẩm *</label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-stone-700 mb-1">Danh mục</label>
                  <select
                    value={editCategoryId}
                    onChange={(e) => setEditCategoryId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
                  >
                    <option value="">-- Chọn danh mục --</option>
                    {categories.map((category) => (
                      <option key={category._id} value={category._id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-stone-700 mb-1">Nhà cung cấp</label>
                  <select
                    value={editSupplierId}
                    onChange={(e) => setEditSupplierId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
                  >
                    <option value="">-- Chọn nhà cung cấp --</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier._id} value={supplier._id}>
                        {supplier.name} — {supplier.phone}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-stone-700 mb-1">Tồn kho *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={editStock}
                    onChange={(e) => setEditStock(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-stone-700 mb-1">Giá bán *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-1">Mô tả</label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-semibold text-stone-700">Đường dẫn ảnh</label>
                <textarea
                  rows={3}
                  value={editImagesText}
                  onChange={(e) => setEditImagesText(e.target.value)}
                  placeholder="Mỗi dòng một URL ảnh"
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                />

                <label className="block text-sm font-semibold text-stone-700 mt-3">
                  Chọn tệp ảnh từ máy
                </label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleEditImageFiles}
                  className="w-full text-xs text-stone-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-orange-100 file:text-orange-700 file:font-semibold"
                />

                {editSelectedImages.length > 0 && (
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    {editSelectedImages.map((image, index) => (
                      <div key={`${index}-${image.slice(0, 24)}`} className="relative aspect-square rounded-lg border border-stone-200 p-1 bg-white">
                        <img src={image} alt={`Ảnh mới ${index + 1}`} className="w-full h-full object-contain" />
                        <button
                          type="button"
                          onClick={() =>
                            setEditSelectedImages((current) =>
                              current.filter((_, itemIndex) => itemIndex !== index)
                            )
                          }
                          className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-orange-600 text-white text-xs font-bold cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-5 py-2.5 rounded-xl border border-stone-300 text-stone-700 text-sm font-bold hover:bg-stone-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 text-sm font-bold cursor-pointer"
                >
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};