import { Request, Response } from 'express';
import { Category } from '../models/Category.model';

//Hàm tạo slug từ tên danh mục
const createSlug = (str: string) => {
    return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Loại bỏ dấu
    .replace(/[đĐ]/g, 'd') // Thay thế đ và Đ bằng d
    .replace(/([^0-9a-z-\s])/g, '-')
    .replace(/(\s+)/g, '-') // Thay thế khoảng trắng bằng dấu gạch ngang
};

//1 Tạo danh mục mới
export const createCategory = async (req: Request, res: Response) => {
    try {
        const { name, description } = req.body;
        if (!name || !String(name).trim()) {
            return res.status(400).json({ message: 'Vui lòng nhập tên danh mục!' });
        }
        const slug = createSlug(name);

        const existingCategory = await Category.findOne({ slug});
        if (existingCategory) {
            return res.status(400).json({ message: 'Danh mục này đã tồn tại!'});
        }

        const category = new Category({ name, slug, description });
        await category.save();

        res.status(201).json({ message: 'Tạo danh mục thành công!', category});
    } catch (error: any) {
        res.status(500).json({ message: 'Lỗi server!', error: error.message });
    }
};

//2 Lấy danh sách tất cả danh mục
export const getCategory = async (req: Request, res: Response) => {
    try {
        const categories = await Category.find().sort({ createdAt: -1 });
        res.status(200).json(categories);
    } catch (error: any) {
        res.status(500).json({ message: 'Lỗi server!', error: error.message });
    }
};

//3 Cập nhật danh mục
export const updateCategory = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { name, description } = req.body;
        const updateData: any = { description };

        if (name) {
            updateData.name = name;
            updateData.slug = createSlug(name);
        }

        const updatedCategory = await Category.findByIdAndUpdate(id, updateData, { new: true});
        if (!updatedCategory) {
            return res.status(404).json({ message: 'Không tìm thấy danh mục!'});
        }

        res.status(200).json({ message: 'Cập nhật danh mục thành công!', category: updatedCategory });
    } catch (error: any) {
        res.status(500).json({ message: 'Lỗi server!', error: error.message });
    }
};

//4 Xóa danh mục
export const deleteCategory = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const deletedCategory = await Category.findByIdAndDelete(id);
        if (!deletedCategory) {
            return res.status(404).json({ message: 'Không tìm thấy danh mục!'});
        }
        res.status(200).json({ message: 'Xóa danh mục thành công!'});
    } catch (error: any) {
        res.status(500).json({ message: 'Lỗi server!', error: error.message });
    }
};