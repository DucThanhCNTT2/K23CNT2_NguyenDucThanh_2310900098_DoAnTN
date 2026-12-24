import { Request, Response } from 'express';
import { Product } from '../models/Product.model';

const createSlug = (str: string) => {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/([^0-9a-z-\s])/g, '')
    .replace(/(\s+)/g, '-');
};

//1 Thêm sản phẩm mới
export const createProduct = async (req: Request, res: Response) => {
    try {
        const { name, categoryId, supplierId, price, stock, images, description, isFeatured } = req.body;
        if (!name || !String(name).trim() || !categoryId) {
            return res.status(400).json({ message: 'Vui lòng nhập tên, danh mục và các thông tin bắt buộc!' });
        }
        if (!Number.isFinite(Number(price)) || Number(price) < 0) {
            return res.status(400).json({ message: 'Giá sản phẩm không hợp lệ!' });
        }
        if (!Number.isInteger(Number(stock)) || Number(stock) < 0) {
            return res.status(400).json({ message: 'Số lượng tồn kho không hợp lệ!' });
        }
        const slug = createSlug(name);

        const existingProduct = await Product.findOne({ slug });
        if (existingProduct) {
            return res.status(400).json({ message: 'Sản phẩm này đã tồn tại!' });
        }

        const product = new Product({
            name,
            slug,
            categoryId,
            supplierId: supplierId || null,
            price,
            stock,
            images,
            description,
            isFeatured,
        });

        await product.save();
        res.status(201).json({ message: 'Tạo sản phẩm thành công!', product })
    }catch (error: any) {
        res.status(500).json({ message: 'Lỗi server!', error: error.message });
    }
};

//2 Lấy danh sách sản phẩm (có lọc và tìm kiếm)
export const getProducts = async (req: Request, res: Response) => {
    try {
        const { categoryId, search } = req.query;
        let query: any = {};

        if (categoryId) {
            query.categoryId = categoryId;
        }

        if (search) {
            query.name = { $regex: search, $options: 'i' };
        }

        const products = await Product.find(query)
            .populate('categoryId', 'name slug')
            .populate('supplierId', 'name phone')
            .sort({ createdAt: -1});
        res.status(200).json(products);
    }catch (error: any) {
        res.status(500).json({ message: 'Lỗi server!', error: error.message });
    }
};

//3 lấy chi tiết sản phẩm theo id
export const getProductById = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const product = await Product.findById(id)
            .populate('categoryId', 'name slug')
            .populate('supplierId', 'name phone');
        if (!product) {
            return res.status(404).json({ message: 'Không tìm thấy sản phẩm!' });
        }
        res.status(200).json(product);
    }catch (error: any) {
        res.status(500).json({ message: 'Lỗi server!', error: error.message });
    }
};

//4 Cập nhật sản phẩm
export const updateProduct = async (req: Request, res: Response) => {
    try {
        const {id} = req.params;
        const { name, categoryId, supplierId, price, stock, images, description, isFeatured } = req.body;

            let updateData: any = { categoryId, supplierId: supplierId || null, price, stock, images, description, isFeatured };
        if (name) {
            updateData.name = name;
            updateData.slug = createSlug(name);
        }
        
        const updatedProduct = await Product.findByIdAndUpdate(id, updateData, { new: true });
        if (!updatedProduct) {
            return res.status(404).json({ message: 'Không tìm thấy sản phẩm!' });
        }

        res.status(200).json({ message: 'Cập nhật sản phẩm thành công!', product: updatedProduct });
    }catch (error: any) {
        res.status(500).json({ message: 'Lỗi server!', error: error.message });
    }
};

//5 Xóa sản phẩm
export const deleteProduct = async (req: Request, res: Response) => {
    try {
        const {id} = req.params;
        const deletedProduct = await Product.findByIdAndDelete(id);
        if (!deletedProduct) {
            return res.status(404).json({ message: 'Không tìm thấy sản phẩm!' });
        }
        res.status(200).json({ message: 'Xóa sản phẩm thành công!' });
    }catch (error: any) {
        res.status(500).json({ message: 'Lỗi server!', error: error.message });
    }
};