/** Native click also covers keyboard activation of a record's buttons and links. */
export function observeActivityActivation(element: HTMLElement, onActivate: () => void) {
  element.addEventListener("click", onActivate, { capture: true });
  return () => element.removeEventListener("click", onActivate, { capture: true });
}
