(() => {
  const hostname = window.location.hostname;
  const isLocalHost = window.location.protocol === "file:"
    || hostname === "localhost"
    || hostname === "127.0.0.1"
    || hostname === "[::1]";

  window.HABBATY_API_BASE_URL = isLocalHost
    ? "http://127.0.0.1:8000/api/v1"
    : new URL("/api/v1", window.location.origin).href.replace(/\/$/, "");
})();
