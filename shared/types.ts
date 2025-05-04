import { z } from "zod";
import { 
  Product, 
  ProductActiveIngredient, 
  ActiveIngredient 
} from "./schema";

export const productWithActiveIngredientsSchema = z.object({
  id: z.number(),
  code: z.string(),
  name: z.string(),
  sequence: z.number().nullable(),
  registrationNumber: z.string().nullable(), 
  dosageForm: z.string().nullable(),
  categoryId: z.number().nullable(),
  description: z.string().nullable(),
  attributes: z.unknown(),
  status: z.string(),
  createdAt: z.date(),
  createdBy: z.number(),
  activeIngredients: z.array(z.object({
    id: z.number(),
    productId: z.number(),
    activeIngredientId: z.number(),
    quantity: z.number().nullable(),
    unit: z.string().nullable(),
    activeIngredient: z.object({
      id: z.number(),
      name: z.string(),
      code: z.string(),
      casNumber: z.string().nullable(),
      molecularFormula: z.string().nullable(),
      molecularWeight: z.number().nullable(),
      standardId: z.number().nullable(),
      description: z.string().nullable(),
      properties: z.unknown(),
      createdAt: z.date(),
      updatedAt: z.date().nullable(),
    }).optional()
  }))
});

export type ProductWithActiveIngredients = z.infer<typeof productWithActiveIngredientsSchema>;

export const productActiveIngredientSchema = z.object({
  id: z.number(),
  productId: z.number(),
  activeIngredientId: z.number(),
  quantity: z.number().nullable(),
  unit: z.string().nullable(),
  activeIngredient: z.object({
    id: z.number(),
    name: z.string(),
    code: z.string(),
    casNumber: z.string().nullable(),
    molecularFormula: z.string().nullable(),
    molecularWeight: z.number().nullable(),
    standardId: z.number().nullable(),
    description: z.string().nullable(),
    properties: z.unknown(),
    createdAt: z.date(),
    updatedAt: z.date().nullable(),
  }).optional()
});

export type ProductIngredient = z.infer<typeof productActiveIngredientSchema>;

export const productWithAuditSchema = z.object({
  code: z.string().min(1, "Mã sản phẩm là bắt buộc"),
  name: z.string().min(1, "Tên sản phẩm là bắt buộc"),
  status: z.string().optional().default("draft"),
  registrationNumber: z.string().nullable().optional(),
  dosageForm: z.string().nullable().optional(),
  categoryId: z.number().nullable().optional(),
  description: z.string().nullable().optional(),
  researcherId: z.number().nullable().optional(),
  qualityManagerId: z.number().nullable().optional(),
  auditReason: z.string().min(1, "Vui lòng nhập lý do"),
  // Include these two for API compatibility, though we omit them from the UI form
  createdBy: z.number().optional(),
  reason: z.string().optional() // Đây là trường API sử dụng thay cho auditReason
});

export const activeIngredientWithAuditSchema = z.object({
  reason: z.string().min(1, "Vui lòng nhập lý do"),
  ingredient: z.object({
    id: z.number().optional(),
    name: z.string().min(1, "Tên hoạt chất là bắt buộc"),
    code: z.string().min(1, "Mã hoạt chất là bắt buộc"),
    casNumber: z.string().nullable().optional(),
    molecularFormula: z.string().nullable().optional(),
    molecularWeight: z.number().nullable().optional(),
    standardId: z.number().nullable().optional(),
    description: z.string().nullable().optional(),
    properties: z.unknown().optional(),
  })
});

export const productActiveIngredientWithAuditSchema = z.object({
  reason: z.string().min(1, "Vui lòng nhập lý do"),
  activeIngredientId: z.number(),
  quantity: z.number().min(0, "Hàm lượng không thể âm"),
  unit: z.string().min(1, "Đơn vị là bắt buộc")
});