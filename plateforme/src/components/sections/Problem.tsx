import Section from "@/components/ui/Section";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/animations/Reveal";

const PAINS = [
  {
    icon: "M4 4h16v12H4z M4 8h16 M4 12h16",
    title: "Photos dispersées.",
    description: "Difficiles à retrouver. Difficiles à partager.",
  },
  {
    icon: "M8 10h8 M8 14h5 M12 3l4 4-4 4 M16 7H8",
    title: "Toujours les mêmes réponses.",
    description: "Le prix. Les photos. Encore.",
  },
  {
    icon: "M5 19l14-12 M5 7v12h14V7 M5 7l3-3h8l3 3",
    title: "Vos produits restent invisibles.",
    description: "Qui sait vraiment ce que vous vendez ?",
  },
  {
    icon: "M3 17l5-5 4 4 3-3 6 6 M3 21h18 M12 9V3 M8 3h8l-2 4h-4z",
    title: "Votre image ne vous ressemble pas.",
    description: "Votre savoir-faire vaut plus qu'une photo oubliée.",
  },
];

export default function Problem() {
  return (
    <Section id="probleme" tone="light">
      <Container>
        <SectionHeading
          title="Le commerce existe. Il manque juste la connexion."
          tone="light"
        />

        <div className="grid gap-5 sm:grid-cols-2">
          {PAINS.map((pain, index) => (
            <Reveal key={pain.title} delay={index * 0.08}>
              <article className="card-lux group flex h-full gap-5 rounded-2xl border border-midnight-950/10 bg-white/80 p-6 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-gold-500/30 hover:bg-white hover:shadow-2xl hover:shadow-midnight-950/10 sm:p-8">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-terracotta/30 bg-terracotta/10 text-terracotta shadow-sm transition-all duration-300 group-hover:scale-105 group-hover:bg-terracotta group-hover:text-white group-hover:shadow-md">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d={pain.icon}
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <div>
                  <h3 className="font-display text-xl font-semibold text-midnight-950 transition-colors duration-200 group-hover:text-midnight-900">
                    {pain.title}
                  </h3>
                  <p className="mt-2 text-base leading-relaxed text-midnight-950/70">
                    {pain.description}
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </Container>
    </Section>
  );
}
