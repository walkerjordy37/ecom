import Section from "@/components/ui/Section";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/animations/Reveal";

const FEATURES = [
  { title: "Une identité qui vous ressemble.", description: "Votre vitrine, prête en quelques minutes." },
  { title: "Un catalogue qui travaille pour vous.", description: "Tout votre commerce, organisé au même endroit." },
  { title: "Des commandes sans friction.", description: "Vos clients commandent directement." },
  { title: "Une présence partout où vos clients regardent.", description: "Votre boutique les suit, partout." },
  { title: "Des centaines de produits en quelques secondes.", description: "CSV. Excel. 500 produits." },
  { title: "Une relation durable avec vos clients.", description: "Newsletter et réseaux, pour les garder proches." },
];

export default function Features() {
  return (
    <Section id="fonctionnalites" tone="dark">
      <Container>
        <SectionHeading
          eyebrow="Votre commerce, vivant"
          title="Les outils qui donnent vie à votre boutique."
        />

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <Reveal key={feature.title} delay={(index % 3) * 0.08}>
              <article className="card-lux group flex h-full flex-col rounded-2xl border border-white/10 bg-midnight-900/70 p-7 backdrop-blur-sm transition-all duration-300 hover:-translate-y-2 hover:border-gold-400/50 hover:bg-midnight-900 hover:shadow-2xl hover:shadow-gold-400/10">
                <span className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl border border-gold-400/30 bg-gold-400/10 text-gold-300 shadow-sm transition-all duration-300 group-hover:scale-105 group-hover:bg-gold-400 group-hover:text-midnight-950 group-hover:shadow-md group-hover:shadow-gold-400/20">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="M5 12.5l4.5 4.5L19 7.5"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <h3 className="font-display text-xl font-semibold text-ivory-50 transition-colors duration-200 group-hover:text-gold-300">
                  {feature.title}
                </h3>
                <p className="mt-2.5 text-base leading-relaxed text-ivory-50/70">
                  {feature.description}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </Container>
    </Section>
  );
}
