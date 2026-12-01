import "server-only";

// 127.0.0.1 rather than localhost, which can mean an address the API isn't on.
export const apiUrl = process.env.API_URL ?? "http://127.0.0.1:4000";
