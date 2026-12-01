"use client";

import {
  isServer,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

const createClient = () =>
  new QueryClient({
    defaultOptions: {
      // These requests only fail if a server is down or the request is wrong,
      // so show the problem straight away. The user can try again.
      queries: { retry: false, networkMode: "always" },
      // Don't hold requests back when the browser thinks it's offline. Local
      // servers still work without the internet.
      mutations: { networkMode: "always" },
    },
  });

let browserClient: QueryClient | undefined;

function getClient() {
  // Visitors must never share data on the server.
  if (isServer) return createClient();
  return (browserClient ??= createClient());
}

/** Every request from the browser goes through useQuery or useMutation. */
export function QueryProvider({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={getClient()}>{children}</QueryClientProvider>
  );
}
