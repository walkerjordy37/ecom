import Section from "@/components/ui/Section";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/animations/Reveal";
import AssetImage from "@/components/ui/AssetImage";
import { assetPaths } from "@/constants/theme";

const CATEGORIES = [
  {
    name: "Mode",
    tagline: "Vêtements · Chaussures · Accessoires",
    image: assetPaths.showcases.mode,
  },
  {
    name: "Électronique",
    tagline: "Téléphones · Accessoires · Gadgets",
    image: assetPaths.showcases.electronique,
  },
  {
    name: "Beauté",
    tagline: "Soins · Cosmétiques · Parfums",
    image: assetPaths.showcases.beaute,
  },
  {
    name: "Commerce général",
    tagline: "Produits locaux · Produits importés",
    image: assetPaths.showcases.commerce,
  },
];

/**
 * Section « Pour chaque commerce » — 4 cartes catégories.
 * Chaque carte utilise une VRAIE photo (paysage 16:9) déposée dans
 * `frontend/public/assets/showcases/`. Les frames de la vidéo sont réservées
 * à l'animation du Hero uniquement.
 */
export default function ProductShowcase() {
  return (
    <Section id="produits" tone="light">
      <Container>
        <SectionHeading
          eyebrow="Pour chaque commerce"
          title="Chaque commerce trouve sa vitrine."
          tone="light"
        />

        <div className="grid gap-5 sm:grid-cols-2">
          {CATEGORIES.map((category, index) => (
            <Reveal key={category.name} delay={(index % 2) * 0.1}>
              <article className="card-lux group relative overflow-hidden rounded-3xl border border-midnight-950/10 bg-midnight-950 shadow-xl shadow-midnight-950/15 transition-all duration-500 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-gold-500/10">
                <div className="relative aspect-[16/9] overflow-hidden">
                  <AssetImage
                    src={category.image}
                    alt={`Boutique de ${category.name.toLowerCase()}`}
                    sizes="(max-width: 640px) 100vw, 600px"
                    label={category.name}
                    className="transition-transform duration-700 ease-out group-hover:scale-108"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-midnight-950 via-midnight-950/40 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-7">
                    <h3 className="font-display text-3xl font-semibold text-gold-300 transition-colors duration-300 group-hover:text-gold-200">
                      {category.name}
                    </h3>
                    <p className="mt-1.5 text-base text-ivory-50/85">{category.tagline}</p>
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </Container>
    </Section>
  );
}
