import type { ShpalljaELexuar } from "./punet";

export type FushatELinkut = { titulli: string; kompania: string; qyteti: string; teksti: string };

export function fushatEShpalljes(
  linku: string | null,
  shpallja: Pick<ShpalljaELexuar, "linku" | "titulli" | "kompania" | "qyteti" | "pershkrimi"> | null,
  manuale: Partial<FushatELinkut>,
): FushatELinkut {
  const lexuar = shpallja?.linku === linku ? shpallja : null;
  return {
    titulli: manuale.titulli ?? lexuar?.titulli ?? "",
    kompania: manuale.kompania ?? lexuar?.kompania ?? "",
    qyteti: manuale.qyteti ?? lexuar?.qyteti ?? "",
    teksti: manuale.teksti ?? lexuar?.pershkrimi ?? "",
  };
}
