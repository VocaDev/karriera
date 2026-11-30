// Lidhja e vjetër /meso (tab-i Mëso deri më 30.11): Mëso tani është brenda Stërvitjes (bordi, 4 tab-a).
// Kthehet te /stervitja/meso me të njëjtat parametra, që lidhjet e ruajtura dhe njoftimet të hapin ekranin e duhur.
import { Redirect, useLocalSearchParams, type Href } from "expo-router";

export default function MesoEVjeter() {
  const params = useLocalSearchParams<Record<string, string>>();
  return <Redirect href={{ pathname: "/stervitja/meso", params } as unknown as Href} />;
}
