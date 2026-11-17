/** Subscribe to user activity without reading or changing application state. */
export function subscribeToIdleTimeout(
  target: EventTarget,
  timeoutMs: number,
  onTimeout: () => void,
) {
  let deadline = Date.now() + timeoutMs;
  let expired = false;
  let timer: ReturnType<typeof setTimeout>;
  function check() {
    clearTimeout(timer);
    if (expired) return;
    const remaining = deadline - Date.now();
    if (remaining <= 0) {
      expired = true;
      onTimeout();
    } else timer = setTimeout(check, remaining);
  }
  function activity() {
    // A background tab may resume after its deadline before its timer runs.
    if (Date.now() >= deadline) {
      check();
      return;
    }
    if (expired) return;
    deadline = Date.now() + timeoutMs;
    check();
  }
  const events = ["pointerdown", "pointermove", "keydown", "scroll"];
  for (const event of events)
    target.addEventListener(event, activity, { passive: true, capture: true });
  target.addEventListener("focus", check, true);
  target.addEventListener("visibilitychange", check, true);
  check();
  return () => {
    expired = true;
    clearTimeout(timer);
    for (const event of events) target.removeEventListener(event, activity, { capture: true });
    target.removeEventListener("focus", check, { capture: true });
    target.removeEventListener("visibilitychange", check, { capture: true });
  };
}
