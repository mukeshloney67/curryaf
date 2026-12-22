/** next/headers for the local edition: there is no incoming request, so both are empty. */
export async function headers() {
  return new Headers();
}
export async function cookies() {
  return { get: () => undefined, getAll: () => [], has: () => false, set: () => undefined, delete: () => undefined };
}
