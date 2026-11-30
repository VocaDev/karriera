// Lidhjet e vjetra /meso/… (p.sh. /meso/burimi/x, /meso/certifikatat): kthehen te /stervitja/meso/… me parametrat.
import { Redirect, useLocalSearchParams, type Href } from "expo-router";

export default function MesoEVjeterMeRruge() {
  const { rruga, ...params } = useLocalSearchParams<{ rruga?: string | string[] } & Record<string, string>>();
  const pjeset = (Array.isArray(rruga) ? rruga : rruga ? [rruga] : []).map(encodeURIComponent).join("/");
  return <Redirect href={{ pathname: `/stervitja/meso/${pjeset}`, params } as unknown as Href} />;
}
