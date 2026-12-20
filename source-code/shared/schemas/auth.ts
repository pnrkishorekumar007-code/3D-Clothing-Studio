import { z } from "zod";
import {
  DISPLAY_NAME_MAX_LENGTH,
  EMAIL_MAX_LENGTH,
  PASSWORD_MAX_CHARACTERS,
  PASSWORD_MAX_UTF8_BYTES,
  PASSWORD_MIN_LENGTH,
} from "../constants/limits";

export const emailSchema = z
  .string()
  .trim()
  .max(EMAIL_MAX_LENGTH, "Email is too long.")
  .pipe(z.email("Enter a valid email address."))
  .transform((value) => value.toLowerCase());

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, "Display name is required.")
  .max(
    DISPLAY_NAME_MAX_LENGTH,
    `Display name must be ${DISPLAY_NAME_MAX_LENGTH} characters or fewer.`,
  );

export const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`)
  .max(PASSWORD_MAX_CHARACTERS, `Password must be ${PASSWORD_MAX_CHARACTERS} characters or fewer.`)
  .refine((value) => new TextEncoder().encode(value).length <= PASSWORD_MAX_UTF8_BYTES, {
    message: "Password is too long.",
  })
  .refine((value) => value.trim().length > 0, {
    message: "Password must not be blank.",
  });

export const registerInputSchema = z.object({
  displayName: displayNameSchema,
  email: emailSchema,
  password: newPasswordSchema,
});

export const loginInputSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required.").max(256, "Password is too long."),
});

export const updateMeInputSchema = z.object({
  displayName: displayNameSchema,
});

export const updatePreferencesInputSchema = z.object({
  themePreference: z.enum(["light", "dark"], {
    message: "Theme preference must be light or dark.",
  }),
});

export const changePasswordInputSchema = z.object({
  currentPassword: z
    .string()
    .min(1, "Current password is required.")
    .max(256, "Password is too long."),
  newPassword: newPasswordSchema,
});

export type RegisterInput = z.infer<typeof registerInputSchema>;
export type LoginInput = z.infer<typeof loginInputSchema>;
export type UpdateMeInput = z.infer<typeof updateMeInputSchema>;
export type UpdatePreferencesInput = z.infer<typeof updatePreferencesInputSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordInputSchema>;
