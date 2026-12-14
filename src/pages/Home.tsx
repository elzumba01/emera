import Navbar from '../components/Navbar'
import WhatsAppButton from '../components/WhatsAppButton'
import Hero from '../sections/Hero'
import Stats from '../sections/Stats'
import Backing from '../sections/Backing'
import Compliance from '../sections/Compliance'
import TokenShowcase from '../sections/TokenShowcase'
import SwapSection from '../sections/SwapSection'
import Emeralds from '../sections/Emeralds'
import Gallery from '../sections/Gallery'
import Footer from '../sections/Footer'

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        <Hero />
        <Stats />
        <Backing />
        <Compliance />
        <TokenShowcase />
        <SwapSection />
        <Emeralds />
        <Gallery />
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  )
}
