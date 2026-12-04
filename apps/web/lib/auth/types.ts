export type AuthActionState = {
  errors?: Record<string, string>;
  message?: string;
  success?: boolean;
  submission?: number;
  retryAt?: number;
  destination?: string;
};
