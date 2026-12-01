import { z } from "zod";

const email = z.string().trim().email("Enter a valid email address.").max(320).transform((value) => value.toLowerCase());
const password = z.string().min(8, "Password must be at least 8 characters.").max(72, "Password must be 72 characters or fewer.");

export const signInSchema = z.object({ email, password });

export const signUpSchema = z.object({
  name: z.string().trim().max(80, "Name must be 80 characters or fewer.").optional().transform((value) => value || undefined),
  email,
  password,
  confirmPassword: z.string(),
}).refine((values) => values.password === values.confirmPassword, {
  message: "Passwords do not match.",
  path: ["confirmPassword"],
});

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
