import { createContext, useContext } from 'react';

export type TvChannelMap = Record<string, number>;

export const TvStateContext = createContext<TvChannelMap>({});

export function useTvChannel(tvId: string, fallback = 1): number {
  const map = useContext(TvStateContext);
  const val = map[tvId];
  return typeof val === 'number' ? val : fallback;
}
