import { z } from "zod";

export function authField(form: FormData, name: string) {
  const values = form.getAll(name);
  return values.length === 1 && typeof values[0] === "string" ? values[0] : "";
}

export function validateLiveCredentials(
  input: { email: string; password?: string; name?: string; confirmation?: string },
  kind: "sign-in" | "sign-up" | "recovery" | "password",
) {
  const errors: Record<string, string> = {};
  if (kind === "sign-up" && (!input.name?.trim() || input.name.trim().length > 80))
    errors.name = "Enter your name using 1–80 characters.";
  if (kind !== "password" && !z.string().email().max(120).safeParse(input.email.trim()).success)
    errors.email = "Enter a valid email address.";
  if (kind === "recovery") return errors;
  const password = input.password ?? "";
  if (kind === "sign-in") {
    if (!password || password.length > 128)
      errors.password = "Enter your password using up to 128 characters.";
  } else {
    if (
      password.length < 12 ||
      password.length > 128 ||
      !/[a-z]/i.test(password) ||
      !/\d/.test(password)
    )
      errors.password = "Use 12–128 characters, including a letter and a number.";
    if (!input.confirmation || input.confirmation !== password)
      errors.confirmation = "Enter the same password in both fields.";
  }
  return errors;
}
