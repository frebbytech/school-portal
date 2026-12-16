// This file now lives in shared/ and is used by both the admin and the student app.
// It only re-exports it, so every existing import keeps working. Edit the shared copy.
export { default } from "@shared/components/forms/ChangePasswordForm.jsx";
export { MIN_PASSWORD_LENGTH, changePasswordSchema } from "@shared/components/forms/ChangePasswordForm.jsx";
