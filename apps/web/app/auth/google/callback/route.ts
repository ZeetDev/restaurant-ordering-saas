import { authConfigurationStatus } from "@/lib/auth/config";
import { completeNestGoogle } from "@/lib/auth/nest-google";
import { nestAuthMode } from "@/lib/deployment-mode";

export async function GET(request: Request) {
  if (!nestAuthMode) return new Response(null, { status: 404 });
  if (!authConfigurationStatus().configured) return new Response(null, { status: 503 });
  return completeNestGoogle(request);
}
