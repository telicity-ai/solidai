// Reference only. Verified in this folder with `npm test`. Port it into the package named in docs/packages.md.
/** Copies arrays and plain objects. Functions, dates and class instances stay as they are. */
export function clonePlain<T>(value: T): T {
  if (Array.isArray(value)) return value.map(clonePlain) as T
  if (value !== null && typeof value === "object") {
    const proto = Object.getPrototypeOf(value)
    if (proto === Object.prototype || proto === null)
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, clonePlain(v)])) as T
  }
  return value
}
