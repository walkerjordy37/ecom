import Section from "@/components/ui/Section";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/animations/Reveal";

const STEPS: Array<{ number: string; title: string; description?: string }> = [
  { number: "01", title: "Créer votre espace." },
  { number: "02", title: "Présenter vos produits.", description: "Photos. Prix. Catégories." },
  { number: "03", title: "Partager votre vitrine.", description: "WhatsApp. Instagram. TikTok." },
  { number: "04", title: "Recevoir vos clients.", description: "Vos commandes arrivent, directement sur WhatsApp." },
];

export default function HowItWorks() {
  return (
    <Section id="comment-ca-marche" tone="ivory">
      <Container>
        <SectionHeading
          title="Quatre étapes. Un commerce transformé."
          tone="light"
        />

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <Reveal key={step.number} delay={index * 0.1}>
              <article className="card-lux group relative flex h-full flex-col rounded-2xl border border-midnight-950/10 bg-white/90 p-7 backdrop-blur-sm transition-all duration-300 hover:-translate-y-2 hover:border-gold-500/40 hover:bg-white hover:shadow-2xl hover:shadow-gold-500/10">
                <span className="font-mono text-5xl font-extrabold text-gold-400/50 transition-colors duration-300 group-hover:text-gold-500">
                  {step.number}
                </span>
                <h3 className="mt-5 font-display text-2xl font-semibold text-midnight-950 transition-colors duration-200 group-hover:text-midnight-900">
                  {step.title}
                </h3>
                {step.description && (
                  <p className="mt-2.5 text-base leading-relaxed text-midnight-950/70">
                    {step.description}
                  </p>
                )}
                {index < STEPS.length - 1 && (
                  <svg
                    className="absolute -right-3.5 top-1/2 z-10 hidden h-6 w-6 -translate-y-1/2 text-gold-500/80 transition-transform duration-300 group-hover:translate-x-1 lg:block"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M5 12h14m0 0l-5-5m5 5l-5 5"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </article>
            </Reveal>
          ))}
        </div>
      </Container>
    </Section>
  );
}
