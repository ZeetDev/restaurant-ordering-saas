import type { RestaurantPreviewState } from "./restaurant-preview-model";

type Device = RestaurantPreviewState["devices"][string];
type Observation = Pick<Device, "id" | "label" | "role" | "browser" | "permission" | "checkedAt">;

/** A fresh browser observation always wins over saved check results. */
export function adminDeviceObservation(
  previous: Device | undefined,
  observation: Observation,
  checks: Partial<Pick<Device, "soundConfirmed" | "reconnectAt">> = {},
): Device {
  const compatible =
    previous?.permission === observation.permission &&
    previous?.browser === observation.browser &&
    previous?.role === observation.role;
  return {
    ...previous,
    ...observation,
    revision: previous?.revision ?? 0,
    soundConfirmed: compatible ? (previous?.soundConfirmed ?? false) : false,
    reconnectAt: compatible ? (previous?.reconnectAt ?? "") : "",
    ...checks,
  };
}
