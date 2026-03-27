const STORAGE_KEY = "quickshow_admin_session";

export const getStoredAdminSessionToken = () =>
  typeof window === "undefined" ? "" : localStorage.getItem(STORAGE_KEY) || "";

export const setStoredAdminSessionToken = (token) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, token);
};

export const clearStoredAdminSessionToken = () => {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
};
