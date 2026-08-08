import Navbar from "@/components/sections/Navbar";
import Hero from "@/components/sections/Hero";
import Manifesto from "@/components/sections/Manifesto";
import Problem from "@/components/sections/Problem";
import Solution from "@/components/sections/Solution";
import HowItWorks from "@/components/sections/HowItWorks";
import Features from "@/components/sections/Features";
import ProductShowcase from "@/components/sections/ProductShowcase";
import TrustSection from "@/components/sections/TrustSection";
import VisionFuture from "@/components/sections/VisionFuture";
import FinalCTA from "@/components/sections/FinalCTA";
import Footer from "@/components/sections/Footer";

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Manifesto />
        <Problem />
        <Solution />
        <HowItWorks />
        <Features />
        <ProductShowcase />
        <TrustSection />
        <VisionFuture />
        <FinalCTA />
      </main>
      <Footer />
    </>
  );
}
