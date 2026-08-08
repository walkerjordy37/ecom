import Section from "@/components/ui/Section";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/animations/Reveal";
import AssetImage from "@/components/ui/AssetImage";
import { assetPaths } from "@/constants/theme";

const STEPS = [
  {
    title: "Une vitrine qui vous ressemble.",
  },
  {
    title: "Des clients qui commandent simplement.",
  },
  {
    title: "Un commerce prêt à grandir.",
  },
];

export default function Solution() {
  return (
    <Section id="solution" tone="dark" className="overflow-hidden">
      <div className="gold-grid mask-fade-b absolute inset-0 opacity-40" aria-hidden="true" />
      <Container className="relative">
        <SectionHeading
          title="Votre commerce trouve enfin sa vitrine."
          description="Tout ce dont votre commerce a besoin, au même endroit."
        />

        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Mockup UI */}
          <Reveal direction="left">
            <div className="relative mx-auto max-w-md">
              <div className="absolute -inset-6 rounded-3xl bg-gold-400/10 blur-2xl" aria-hidden="true" />
              <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-midnight-900 shadow-2xl shadow-black/50">
                <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-terracotta" />
                    <span className="h-2.5 w-2.5 rounded-full bg-gold-400/70" />
                    <span className="h-2.5 w-2.5 rounded-full bg-african-green" />
                  </div>
                  <span className="rounded-md bg-white/5 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-ivory-50/60">
                    boutiques.africa
                  </span>
                </div>

                <div className="relative aspect-[4/3]">
                  <AssetImage
                    src={assetPaths.products.solution}
                    alt="Interface de boutique digitale"
                    sizes="(max-width: 1024px) 90vw, 480px"
                    label="Produit"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-midnight-950/90 via-transparent to-transparent" />

                  <div className="absolute bottom-4 left-4 right-4">
                    <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-midnight-950/85 px-4 py-3 backdrop-blur-md">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#25D366]/20 text-[#25D366]">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm5.5 14.2c-.2.7-1.3 1.3-1.9 1.4-.5.1-1.1.2-3.4-.7-2.9-1.2-4.8-4.1-5-4.3-.1-.2-1.2-1.6-1.2-3s.7-2.1 1-2.4c.2-.3.5-.4.7-.4h.5c.2 0 .4 0 .6.4l.9 2.1c.1.2.1.4 0 .6l-.4.6-.5.5c-.1.1-.3.3-.1.6.1.3.7 1.1 1.4 1.8 1 1 1.8 1.3 2.1 1.4.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l2.1 1c.3.1.5.2.5.4.1.1.1.9-.1 1.5z" />
                        </svg>
                      </span>
                      <div>
                        <p className="text-[10px] uppercase tracking-widest text-ivory-50/50">
                          Nouvelle commande · WhatsApp
                        </p>
                        <p className="font-display text-sm font-medium text-ivory-50">
                          Wax Premium · 12 000 FCFA
                        </p>
                        <p className="text-[11px] text-ivory-50/50">Il y a 2 min · client confirmé</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Points clés */}
          <div className="flex flex-col gap-6">
            {STEPS.map((step, index) => (
              <Reveal key={step.title} direction="right" delay={index * 0.1}>
                <div className="flex items-center gap-5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold-400/40 bg-gold-400/10 font-mono text-base font-bold text-gold-300">
                    {index + 1}
                  </span>
                  <h3 className="font-display text-2xl font-semibold text-ivory-50">{step.title}</h3>
                </div>
              </Reveal>
            ))}

            <Reveal delay={0.3}>
              <div className="rounded-2xl border border-gold-400/20 bg-gold-400/5 p-6">
                <p className="font-display text-lg font-medium text-gold-300">
                  « Votre commerce reste le même. La façon de le présenter change. »
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </Container>
    </Section>
  );
}
