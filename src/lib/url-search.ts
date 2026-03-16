const isBrowser = () => typeof window !== "undefined";

export const readSearchParams = (): URLSearchParams => {
  if (!isBrowser()) return new URLSearchParams();
  return new URLSearchParams(window.location.search);
};

export const getNumberParam = (
  params: URLSearchParams,
  key: string,
  fallback: number,
  min = 1,
): number => {
  const value = Number(params.get(key));
  if (!Number.isFinite(value) || value < min) return fallback;
  return Math.floor(value);
};

export const getStringParam = (
  params: URLSearchParams,
  key: string,
  fallback = "",
): string => {
  const value = params.get(key);
  if (!value) return fallback;
  return value;
};

export const getEnumParam = <T extends string>(
  params: URLSearchParams,
  key: string,
  allowed: readonly T[],
  fallback: T,
): T => {
  const value = params.get(key);
  if (!value) return fallback;
  return allowed.includes(value as T) ? (value as T) : fallback;
};

export const replaceSearchParams = (
  values: Record<string, string | number | undefined>,
): void => {
  if (!isBrowser()) return;

  const params = new URLSearchParams(window.location.search);

  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === "") {
      params.delete(key);
      continue;
    }
    params.set(key, String(value));
  }

  const query = params.toString();
  const nextUrl = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
  window.history.replaceState(null, "", nextUrl);
};
