import Section from "@/components/ui/Section";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Badge from "@/components/ui/Badge";
import Reveal from "@/components/animations/Reveal";

const ROADMAP = [
  {
    phase: "Prochaine étape",
    title: "Votre commerce ne s'arrête jamais.",
    tag: "Paiements en ligne",
    description: "Votre client paie. Directement.",
    badge: "gold",
  },
  {
    phase: "En évolution",
    title: "Votre commerce répond. Même la nuit.",
    tag: "Intelligence artificielle",
    description: "Une réponse à vos clients, à toute heure.",
    badge: "green",
  },
  {
    phase: "Vision",
    title: "Votre commerce rejoint un continent connecté.",
    tag: "Marketplace & logistique",
    description: "Un réseau de commerces, de clients et d'opportunités.",
    badge: "terracotta",
  },
] as const;

export default function VisionFuture() {
  return (
    <Section id="vision" tone="ivory">
      <Container>
        <SectionHeading
          title="Demain commence aujourd'hui."
          tone="light"
        />

        <div className="grid gap-5 lg:grid-cols-3">
          {ROADMAP.map((item, index) => (
            <Reveal key={item.title} delay={index * 0.1}>
              <article className="card-lux group relative flex h-full flex-col rounded-2xl border border-midnight-950/10 bg-white/90 p-7 backdrop-blur-sm transition-all duration-300 hover:-translate-y-2 hover:border-gold-500/40 hover:bg-white hover:shadow-2xl hover:shadow-gold-500/10">
                <Badge tone={item.badge} className="mb-5 w-fit shadow-xs">
                  {item.phase}
                </Badge>
                <h3 className="font-display text-2xl font-semibold text-midnight-950 transition-colors duration-200 group-hover:text-midnight-900">
                  {item.title}
                </h3>
                <p className="mt-2 font-mono text-xs uppercase tracking-[0.2em] font-semibold text-gold-600">
                  {item.tag}
                </p>
                <p className="mt-2.5 text-base leading-relaxed text-midnight-950/70">
                  {item.description}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </Container>
    </Section>
  );
}
