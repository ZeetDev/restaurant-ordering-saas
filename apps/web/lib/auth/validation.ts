import { z } from "zod";

export function authField(form: FormData, name: string) {
  const values = form.getAll(name);
  return values.length === 1 && typeof values[0] === "string" ? values[0] : "";
}

export function validateLiveCredentials(
  input: { email: string; password?: string; name?: string; confirmation?: string },
  kind: "sign-in" | "sign-up" | "recovery" | "password",
  api = false,
) {
  const errors: Record<string, string> = {};
  const nameLimit = api ? 100 : 80;
  if (kind === "sign-up" && (!input.name?.trim() || input.name.trim().length > nameLimit))
    errors.name = input.name?.trim()
      ? "Use " + nameLimit + " characters or fewer."
      : "Enter your name.";
  if (
    kind !== "password" &&
    !z
      .string()
      .email()
      .max(api ? 254 : 120)
      .safeParse(input.email.trim()).success
  )
    errors.email = "Enter a valid email address.";
  if (kind === "recovery") return errors;
  const password = input.password ?? "";
  if (kind === "sign-in") {
    if (!password || password.length > 128)
      errors.password = password ? "Use 128 characters or fewer." : "Enter your password.";
  } else {
    if (
      password.length < (api ? 8 : 12) ||
      password.length > 128 ||
      (!api && (!/[a-z]/i.test(password) || !/\d/.test(password)))
    )
      errors.password = api
        ? "Use 8–128 characters."
        : "Use 12–128 characters with a letter and number.";
    if (!input.confirmation || input.confirmation !== password)
      errors.confirmation = "Passwords must match.";
  }
  return errors;
}

export function validateLocalSignIn(input: { email: string; password: string }) {
  const errors = validateLiveCredentials(input, "sign-in");
  if (/^[a-z0-9][a-z0-9.-]{2,79}$/i.test(input.email.trim())) delete errors.email;
  else if (errors.email) errors.email = "Enter your email address or staff username.";
  return errors;
}
