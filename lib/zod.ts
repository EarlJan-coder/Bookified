import { z } from 'zod';

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const ACCEPTED_PDF_TYPE = ["application/pdf"];

export const UploadSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  author: z.string().min(1, 'Author is required').max(100),
  persona: z.string().min(1, 'Please select a voice'),
  pdfFile: z
    .any()
    .refine((file) => file instanceof File, 'PDF file is required')
    .refine((file) => file?.size <= MAX_FILE_SIZE, `Max file size is 50MB.`)
    .refine(
      (file) => ACCEPTED_PDF_TYPE.includes(file?.type),
      "Only .pdf format is supported."
    ),
  coverImage: z
    .any()
    .optional()
    .refine((file) => !file || file instanceof File, 'Invalid image file')
    .refine((file) => !file || file?.size <= 5 * 1024 * 1024, `Max image size is 5MB.`)
    .refine(
      (file) => !file || ACCEPTED_IMAGE_TYPES.includes(file?.type),
      "Only .jpg, .jpeg, .png and .webp formats are supported."
    ),
});
