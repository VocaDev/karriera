// Parapamja e CV-së në app (dokumenti dhe "Përmirësoje", 10.12): e njëjta përmbajtje si PDF-ja (cv-dizajnet.ts), me
// pikat si listë, aftësitë në grupe, lidhjet në kokë dhe projektet me teknologjitë. Titujt janë në gjuhën e CV-së (jo të
// app-it), sepse kjo është vetë CV-ja. Vendet "[…]" që duhen plotësuar dalin me theksin e butë, që të gjenden me sy.
import { Fragment, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { Karta, T } from "@/components/ui";
import type { CvStrukturuar, FormatiCV, GjuhaCV } from "@/lib/cv";
import { kaEmer } from "@/lib/cv-koka";
import { kontaktet, titujt } from "@/lib/cv-dizajnet";
import { EMRAT_E_GRUPEVE, eshteListe, grupetPerShfaqje, ndajPikat, pikatE } from "@/lib/cv-permbajtja";
import { useTema } from "@/lib/tema";

const PLACEHOLDER = /(\[[^[\]\n]{1,80}\])/g;

/** Teksti me placeholder-at e theksuar. */
function MeVende({ teksti, madhesia }: { teksti: string; madhesia?: number }) {
  const t = useTema();
  const copat = teksti.split(PLACEHOLDER);
  if (copat.length === 1) return <T madhesia={madhesia}>{teksti}</T>;
  return (
    <T madhesia={madhesia}>
      {copat.map((c, i) =>
        i % 2 === 1 ? (
          <T key={i} madhesia={madhesia} pesha="trashe" ngjyra={t.theksiTekst} style={{ backgroundColor: t.theksiButë }}>
            {c}
          </T>
        ) : (
          <Fragment key={i}>{c}</Fragment>
        ),
      )}
    </T>
  );
}

function Pikat({ pershkrimi, pikat }: { pershkrimi: string; pikat?: string[] }) {
  const lista = pikatE({ pershkrimi, pikat });
  if (lista.length === 0) return null;
  if (!pikat?.length && !eshteListe(pershkrimi, ndajPikat(pershkrimi))) return <MeVende teksti={lista.join(" ")} />;
  return (
    <View style={styles.pikat}>
      {lista.map((p, i) => (
        <View key={i} style={styles.pika}>
          <T zbehur>•</T>
          <View style={styles.flex}>
            <MeVende teksti={p} />
          </View>
        </View>
      ))}
    </View>
  );
}

function Seksioni({ titulli, children }: { titulli: string; children: ReactNode }) {
  const t = useTema();
  return (
    <View style={styles.seksion}>
      <T pesha="trashe" madhesia={12} ngjyra={t.theksiTekst} style={styles.tituliSeksionit}>
        {titulli.toUpperCase()}
      </T>
      {children}
    </View>
  );
}

export default function ParapamjaECV({
  cv,
  formati,
  gjuha,
  paEmer,
}: {
  cv: CvStrukturuar;
  formati: FormatiCV;
  gjuha: GjuhaCV;
  /** Çka shfaqet kur emri mungon (p.sh. ftesa për ta shtuar). */
  paEmer?: ReactNode;
}) {
  const t = useTema();
  const tit = titujt(gjuha);
  const grupet = grupetPerShfaqje(cv);

  return (
    <Karta style={styles.flete}>
      <View style={[styles.koka, { borderBottomColor: t.theksi }]}>
        {kaEmer(cv.emri) ? (
          <T pesha="shumeTrashe" madhesia={23}>
            {cv.emri}
          </T>
        ) : (
          paEmer
        )}
        {cv.titulli.trim() ? <MeVende teksti={cv.titulli} /> : null}
        <T madhesia={12} zbehur>
          {kontaktet(cv, formati).join("  |  ")}
        </T>
      </View>

      {cv.profili.trim() ? (
        <Seksioni titulli={tit.profili}>
          <MeVende teksti={cv.profili} />
        </Seksioni>
      ) : null}

      {cv.pervoja.length > 0 ? (
        <Seksioni titulli={tit.pervoja}>
          {cv.pervoja.map((p, i) => (
            <View key={`${p.roli}-${i}`} style={styles.rresht}>
              <T pesha="trashe">{p.roli}</T>
              <T zbehur madhesia={13}>
                {[p.vendi, p.periudha].filter(Boolean).join(" · ")}
              </T>
              <Pikat pershkrimi={p.pershkrimi} pikat={p.pikat} />
            </View>
          ))}
        </Seksioni>
      ) : null}

      {cv.projektet.length > 0 ? (
        <Seksioni titulli={tit.projektet}>
          {cv.projektet.map((p, i) => {
            const nen = [p.stack?.join(", "), p.periudha, p.linku].filter(Boolean).join(" · ");
            return (
              <View key={`${p.titulli}-${i}`} style={styles.rresht}>
                <T pesha="trashe">{p.titulli}</T>
                {nen ? (
                  <T zbehur madhesia={13}>
                    {nen}
                  </T>
                ) : null}
                {p.pikat?.length ? (
                  <>
                    {p.pershkrimi.trim() ? <MeVende teksti={p.pershkrimi} /> : null}
                    <Pikat pershkrimi="" pikat={p.pikat} />
                  </>
                ) : (
                  <Pikat pershkrimi={p.pershkrimi} />
                )}
              </View>
            );
          })}
        </Seksioni>
      ) : null}

      {cv.arsimi.length > 0 ? (
        <Seksioni titulli={tit.arsimi}>
          {cv.arsimi.map((a, i) => (
            <View key={`${a.programi}-${i}`} style={styles.rresht}>
              <T pesha="trashe">{a.programi}</T>
              <T zbehur madhesia={13}>
                {[a.institucioni, a.periudha].filter(Boolean).join(" · ")}
              </T>
            </View>
          ))}
        </Seksioni>
      ) : null}

      {grupet.length > 0 ? (
        <Seksioni titulli={tit.aftesite}>
          {grupet.map((g, i) => (
            <View key={g.grupi ?? i} style={styles.rresht}>
              {g.grupi ? (
                <T zbehur pesha="trashe" madhesia={13}>
                  {EMRAT_E_GRUPEVE[gjuha][g.grupi]}
                </T>
              ) : null}
              <T>{g.aftesite.join(" · ")}</T>
            </View>
          ))}
        </Seksioni>
      ) : null}

      {cv.gjuhet.length > 0 ? (
        <Seksioni titulli={tit.gjuhet}>
          <T>{cv.gjuhet.map((g) => `${g.gjuha} (${g.niveli})`).join(" · ")}</T>
        </Seksioni>
      ) : null}
    </Karta>
  );
}

const styles = StyleSheet.create({
  flete: { padding: 20 },
  koka: { paddingBottom: 14, borderBottomWidth: 2, gap: 5 },
  seksion: { marginTop: 18, gap: 6 },
  tituliSeksionit: { letterSpacing: 1.2 },
  rresht: { gap: 3, marginTop: 4 },
  pikat: { gap: 4, marginTop: 2 },
  pika: { flexDirection: "row", gap: 8 },
  flex: { flex: 1 },
});
