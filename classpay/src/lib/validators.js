import { z } from 'zod'

export const signUpSchema = z
  .object({
    fullName: z.string().min(2, 'Enter your name'),
    email: z.string().email('Enter a valid email'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export const signInSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Enter your password'),
})

export const forgotPasswordSchema = z.object({
  email: z.string().email('Enter a valid email'),
})

export const resetPasswordSchema = z
  .object({
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export const onboardingSchema = z.object({
  centerName: z.string().min(2, 'Enter your learning center name'),
  ownerName: z.string().min(2, 'Enter the owner name'),
  phone: z.string().min(5, 'Enter a valid phone number'),
  currency: z.string().min(1),
  language: z.enum(['uz', 'en']),
})

export const studentSchema = z.object({
  fullName: z.string().min(2, 'Enter the student full name'),
  phone: z.string().optional().or(z.literal('')),
  parentName: z.string().optional().or(z.literal('')),
  parentPhone: z.string().optional().or(z.literal('')),
  groupId: z.string().optional().or(z.literal('')),
  monthlyTuition: z.coerce.number().min(0, 'Tuition cannot be negative'),
  enrollmentDate: z.string().min(1, 'Select an enrollment date'),
  notes: z.string().optional().or(z.literal('')),
})

export const groupSchema = z.object({
  name: z.string().min(2, 'Enter a group name'),
  teacherName: z.string().optional().or(z.literal('')),
  subject: z.string().optional().or(z.literal('')),
  monthlyTuition: z.coerce.number().min(0, 'Tuition cannot be negative'),
  schedule: z.string().optional().or(z.literal('')),
  capacity: z.coerce.number().int().min(0).optional(),
})

export const paymentSchema = z.object({
  studentId: z.string().min(1, 'Select a student'),
  period: z.string().min(1, 'Select a period'),
  amount: z.coerce.number().positive('Amount must be greater than zero'),
  paymentDate: z.string().min(1, 'Select a date'),
  paymentMethod: z.enum(['cash', 'bank_transfer', 'card', 'other']),
  note: z.string().optional().or(z.literal('')),
})

export const settingsOrgSchema = z.object({
  name: z.string().min(2, 'Enter your learning center name'),
  phone: z.string().optional().or(z.literal('')),
  currency: z.string().min(1),
  language: z.enum(['uz', 'en']),
  monthlyTuitionDefault: z.coerce.number().min(0),
  reminderTemplate: z.string().min(5, 'Template is too short'),
})

export const profileSchema = z.object({
  fullName: z.string().min(2, 'Enter your name'),
  phone: z.string().optional().or(z.literal('')),
})
