import KreuIPunedhenesit from "@/components/KreuIPunedhenesit";
import PaneliIQendres from "@/components/rolet/PaneliIQendres";
import { PortaEVerifikimit } from "@/components/rolet/Verifikimi";
import { useSesioni } from "@/lib/sesioni";

// Punëdhënësi: Kreu (bordi, ekrani 59), pas verifikimit (PP04). Qendra: paneli i studentëve të grumbulluar (PP15).
// Pa verifikim të dy shohin gjendjen "në verifikim" dhe profilin për ta plotësuar.
export default function Kreu() {
  const { profili } = useSesioni();
  const qender = profili?.lloji === "qender";
  return (
    <PortaEVerifikimit lloji={qender ? "qender" : "kompani"}>{qender ? <PaneliIQendres /> : <KreuIPunedhenesit />}</PortaEVerifikimit>
  );
}
