"use client";

import { useEffect, useState } from "react";

/** Fetches `url` as JSON, resetting to loading whenever the URL changes
 *  (e.g. region filter) and ignoring responses that arrive after a newer
 *  request started. `reload()` re-runs the request (error recovery). */
export function useFetch<T>(
  url: string,
  options?: { keepPreviousData?: boolean },
) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  // keepPreviousData: on URL change, keep showing the last result while the
  // new request is in flight (keeps the R3F Canvas mounted across region
  // switches — unmounting it mid-render triggers a React unmount race).
  const keepPrevious = options?.keepPreviousData ?? false;

  useEffect(() => {
    let cancelled = false;
    if (!keepPrevious) setData(null);
    setError(null);

    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        return res.json() as Promise<T>;
      })
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      });

    return () => {
      cancelled = true;
    };
  }, [url, nonce, keepPrevious]);

  return {
    data,
    error,
    loading: data === null && error === null,
    reload: () => setNonce((n) => n + 1),
  };
}
