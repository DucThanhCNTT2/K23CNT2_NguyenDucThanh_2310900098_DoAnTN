import { Request, Response } from 'express';
import { Supplier } from '../models/Supplier.model';

//1 Thêm nhà cung cấp mới
export const createSupplier = async (req: Request, res: Response) => {
    try{
        const { name, contactName, phone, email, address } = req.body;
        if (!name || !phone) {
            return res.status(400).json({ message: 'Vui lòng nhập tên nhà cung cấp và số điện thoại!' });
        }
        
        const supplier = new Supplier ({ name, contactName, phone, email, address });
        await supplier.save();

        res.status(201).json({ message: 'Thêm nhà cung cấp thành công!', supplier });
    }catch (error: any){
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

//2 Lấy danh sách nhà cung cấp
export const getSuppliers = async (req: Request, res: Response) => {
    try{
        const { search } = req.query;
        const query: any = {};
        if ( search ) {
            query.$or = [
                {name: {$regex: search, $options: 'i'}},
                {phone: {$regex: search, $options: 'i'}},
            ];
        }

        const suppliers = await Supplier.find(query).sort({createdAt: -1});
        res.status(200).json(suppliers);
    }catch (error: any) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
}

//3 Cập nhật nhà cung cấp
export const updateSupplier = async ( req: Request, res: Response) => {
    try{
        const {id} = req.params;
        const updated = await Supplier.findByIdAndUpdate(id, req.body, {new: true});
        if(!updated) {
            return res.status(404).json({ message: 'Không tìm thấy nhà cung cấp!' });
        }
        res.status(200).json({ message: 'Cập nhật nhà cung cấp thành công!', supplier: updated });
    }catch (error: any) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
}

//4 Xóa NCC
export const deleteSupplier = async (req: Request, res: Response) => {
    try{
        const {id} = req.params;
        const deleted = await Supplier.findByIdAndDelete(id);
        if(!deleted) {
            return res.status(404).json({ message: 'Không tìm thấy nhà cung cấp!' });
        }
        res.status(200).json({ message: 'Xóa nhà cung cấp thành công!' });
    }catch (error: any) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
}