import Section from "@/components/ui/Section";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/animations/Reveal";
import AssetImage from "@/components/ui/AssetImage";
import { assetPaths } from "@/constants/theme";

const STORIES = [
  {
    title: "« Ici, on vend du tissu depuis 1998. »",
    description: "Quatre générations de wax, une histoire à raconter.",
    image: assetPaths.scenes.ambianceTissus,
    label: "Tissus",
    mode: 1 as const,
  },
  {
    title: "« Ici, la technologie voyage chaque jour. »",
    description: "Des produits prêts à rencontrer leurs clients.",
    image: assetPaths.scenes.ambianceTech,
    label: "Tech",
    mode: 2 as const,
  },
  {
    title: "« Ici, la beauté se commande en ligne. »",
    description: "Des soins préparés chaque matin.",
    image: assetPaths.scenes.ambianceBeaute,
    label: "Beauté",
    mode: 1 as const,
  },
];

export default function TrustSection() {
  return (
    <Section id="confiance" tone="dark">
      <div className="gold-grid mask-fade-b absolute inset-0 opacity-30" aria-hidden="true" />
      <Container className="relative">
        <SectionHeading
          eyebrow="La confiance"
          title="Derrière chaque boutique, une histoire."
          description="Des histoires réelles. Des commerces qui avancent."
        />

        <div className="grid gap-5 lg:grid-cols-3">
          {STORIES.map((story, index) => (
            <Reveal key={story.title} delay={index * 0.1}>
              <article className="card-lux group flex h-full flex-col justify-between rounded-2xl border border-white/10 bg-midnight-900/70 p-7 backdrop-blur-sm transition-all duration-300 hover:-translate-y-2 hover:border-gold-400/50 hover:bg-midnight-900 hover:shadow-2xl hover:shadow-gold-400/10">
                <div className="relative mb-6 h-56 overflow-hidden rounded-xl">
                  <AssetImage
                    src={story.image}
                    alt={story.title}
                    sizes="280px"
                    label={story.label}
                    mode={story.mode}
                    className="transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-midnight-950/80 via-transparent to-transparent" />
                </div>
                <div>
                  <p className="font-display text-xl font-medium leading-snug text-ivory-50 transition-colors duration-200 group-hover:text-gold-300">
                    {story.title}
                  </p>
                  <p className="mt-3 text-base leading-relaxed text-ivory-50/70">{story.description}</p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.3} className="mt-12">
          <p className="mx-auto max-w-2xl text-center font-display text-2xl font-medium text-gold-300">
            C&apos;est la plateforme qui leur donne la scène.
          </p>
        </Reveal>
      </Container>
    </Section>
  );
}
