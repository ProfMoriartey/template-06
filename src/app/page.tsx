import { Header } from "@/components/site/Header";
import { Preloader } from "@/components/site/Preloader";
import { Hero } from "@/components/hero/Hero";
import { Process } from "@/components/process/Process";
import { Contact } from "@/components/site/Contact";

export default function Home() {
  return (
    <>
      <Preloader />
      <Header />
      <main id="main">
        <Hero />
        <Process />
      </main>
      <Contact />
    </>
  );
}
