import Section from "@/components/ui/Section";
import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";
import Reveal from "@/components/animations/Reveal";
import AssetImage from "@/components/ui/AssetImage";
import { assetPaths, brandSignature } from "@/constants/theme";

export default function FinalCTA() {
  return (
    <Section id="commencer" tone="dark" className="overflow-hidden">
      <div className="relative py-10 sm:py-16">
        <Container>
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl border border-gold-400/35 bg-midnight-900 shadow-2xl shadow-gold-400/15 backdrop-blur-md">
              <div
                aria-hidden="true"
                className="title-halo pointer-events-none absolute left-1/2 top-1/2 h-[460px] w-[min(800px,88%)] -translate-x-1/2 -translate-y-1/2 opacity-90"
              />
              <AssetImage
                src={assetPaths.scenes.finale}
                alt="La nouvelle ère du commerce africain"
                sizes="100vw"
                label="Boutique"
                className="opacity-30"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-midnight-950 via-midnight-950/70 to-midnight-950/40" />

              <div className="relative px-6 py-16 text-center sm:px-12 sm:py-24">
                <span className="font-mono text-sm font-semibold uppercase tracking-[0.3em] text-gold-300">
                  Commencez maintenant
                </span>
                <h2 className="mx-auto mt-5 max-w-3xl font-display text-4xl font-semibold leading-tight text-ivory-50 sm:text-6xl">
                  {brandSignature.headline}
                </h2>
                <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-ivory-50/80 sm:text-xl">
                  Aujourd&apos;hui, votre commerce devient visible.
                </p>
                <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
                  <Button href="#commencer" variant="primary" size="lg">
                    Créer ma boutique
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path
                        d="M3 8h10m0 0l-4-4m4 4l-4 4"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </Button>
                </div>
                <p className="mt-6 flex items-center justify-center gap-2 text-xs font-mono tracking-wide text-ivory-50/60">
                  <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold-300 opacity-70" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-gold-300" />
                  </span>
                  30 jours gratuits · Sans carte bancaire · Sans engagement
                </p>
              </div>
            </div>
          </Reveal>
        </Container>
      </div>
    </Section>
  );
}
