import Section from "@/components/ui/Section";
import Container from "@/components/ui/Container";
import Reveal from "@/components/animations/Reveal";

export default function Manifesto() {
  return (
    <Section tone="dark" className="overflow-hidden">
      <div className="gold-grid mask-fade-b absolute inset-0 opacity-30" aria-hidden="true" />
      {/* La lumière au cœur du manifeste */}
      <div
        aria-hidden="true"
        className="title-halo pointer-events-none absolute left-1/2 top-1/2 h-[460px] w-[min(820px,90%)] -translate-x-1/2 -translate-y-1/2"
      />
      <Container className="relative py-10 sm:py-16">
        <Reveal>
          <p className="mx-auto max-w-4xl text-center font-display text-4xl font-medium leading-[1.2] tracking-tight text-ivory-50 sm:text-6xl">
            Du commerce dispersé
            <br />
            <span className="text-gold-300">au commerce connecté.</span>
          </p>
        </Reveal>
        <Reveal delay={0.15}>
          <p className="mx-auto mt-8 max-w-md text-center text-base leading-relaxed text-ivory-50/55 sm:text-lg">
            Chaque commerce a une histoire à révéler.
          </p>
        </Reveal>
      </Container>
    </Section>
  );
}
