# State Management Guide

## Overview

VIS-O does not use a global store library: nothing in `src/` imports one. State is split in two layers:

| Layer             | Tool                                  | Where                              |
| ----------------- | ------------------------------------- | ---------------------------------- |
| Server data       | React Query (`@tanstack/react-query`) | `src/hooks/` — one hook per domain |
| App/session state | React Context                         | `src/contexts/`                    |

## Server data — React Query

Every read from Supabase happens inside a hook in `src/hooks/` that wraps
`useQuery`/`useMutation`. The client is created once in `src/App.tsx` (`queryClient`) and
provided at the top of the tree with `QueryClientProvider`.

```ts
// src/hooks/useCameras.ts (shape used by the hooks in this repo)
export function useCameras() {
  return useQuery({
    queryKey: ['cameras'],
    queryFn: async () => {
      const { data, error } = await supabase.from('cameras').select('*');
      if (error) throw error;
      return data;
    },
  });
}
```

Rules that follow from that:

1. Do not copy server data into local state. Read the query result where it is used.
2. Invalidate the query key after a mutation instead of patching the cache by hand.
3. Realtime updates (`supabase.channel(...)`) invalidate the same keys — see
   `useRealtimeAlerts.ts` for the pattern.
4. Loading, empty and error states are rendered from `isLoading`, `data.length === 0` and
   `isError`; never with a separate boolean in a store.

## App and session state — React Context

The live contexts, all in `src/contexts/`:

| Context                     | Owns                                        |
| --------------------------- | ------------------------------------------- |
| `AuthContext.tsx`           | user, session, role, sign-in/sign-out       |
| `ThemeContext.tsx`          | dark/light and accessibility theme settings |
| `NotificationContext.tsx`   | in-app notifications                        |
| `HistoryContext.tsx`        | navigation history for back actions         |
| `SkeletonToggleContext.tsx` | loading-skeleton simulation used in QA      |

They are mounted in `src/App.tsx`; `src/providers/FilterPersistenceProvider.tsx` is the only
other provider and keeps filter selections per route.

Use a context when the value is owned by the client (session, theme, UI preference). Use a
query hook when the value comes from the database. Nothing in between.
