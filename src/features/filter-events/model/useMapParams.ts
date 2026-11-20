import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router";
import { type MapParams, parseMapParams, writeMapParams } from "./params";

type SetMapParams = (patch: Partial<MapParams>, options?: { push?: boolean }) => void;

// The map's state from the URL. Changes replace the current history entry,
// except with `{ push: true }` (opening an event), so "back" closes it.
export function useMapParams(): [MapParams, SetMapParams] {
  const [search, setSearch] = useSearchParams();
  const params = useMemo(() => parseMapParams(search), [search]);

  const setParams = useCallback<SetMapParams>(
    (patch, options) => {
      setSearch((current) => writeMapParams({ ...parseMapParams(current), ...patch }), {
        replace: !options?.push,
      });
    },
    [setSearch],
  );

  return [params, setParams];
}
