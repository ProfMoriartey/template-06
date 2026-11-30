import { Header } from "@/components/site/Header";
import { Preloader } from "@/components/site/Preloader";
import { Hero } from "@/components/hero/Hero";
import { Stats } from "@/components/stats/Stats";
import { Services } from "@/components/services/Services";
import { Process } from "@/components/process/Process";
import { Testimonials } from "@/components/testimonials/Testimonials";
import { Faq } from "@/components/faq/Faq";
import { ClosingCta } from "@/components/cta/ClosingCta";
import { Footer } from "@/components/site/Footer";

export default function Home() {
  return (
    <>
      <Preloader />
      <Header />
      <main id="main">
        <Hero />
        <Stats />
        <Services />
        <Process />
        <Testimonials />
        <Faq />
        <ClosingCta />
      </main>
      <Footer />
    </>
  );
}
