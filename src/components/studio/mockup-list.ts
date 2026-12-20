// Share the same response across the Studio badge, review tab and Strict Mode remount.
const requests = new Map<string, Promise<Response>>();
export function fetchMockupList(scope: "open" | "done") {
  let pending = requests.get(scope);
  if (!pending) {
    pending = fetch("/api/mockups?scope=" + scope, { cache: "no-store" });
    requests.set(scope, pending);
    const release = () => requests.delete(scope);
    pending.then(release, release);
  }
  return pending.then((response) => response.clone());
}
