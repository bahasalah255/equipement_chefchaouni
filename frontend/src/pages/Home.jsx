import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import AnimatedCounter from '../components/layout/AnimatedCounter.jsx'
import HomeSectionTitle from '../components/layout/HomeSectionTitle.jsx'
import { submitQuoteRequest } from '../services/api.js'
import imgKingTony from '../assets/marques/kingtony.png'
import imgNobel from '../assets/marques/nobel.jpg'
import imgTolsen from '../assets/marques/tolsen.png'
import imgToptul from '../assets/marques/toptul.jfif'
import imgWiseup from '../assets/marques/wiseup.png'
import imgMarque1 from '../assets/marques/image.png'
import imgMarque2 from '../assets/marques/index.png'
import imgBosch from '../assets/marques/bosh.png'

const galleryModules = import.meta.glob('../assets/images/*.jpeg', {
  eager: true,
  query: '?url',
  import: 'default',
})

const galleryWebpModules = import.meta.glob('../assets/images/webp/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})

const GALLERY_IMAGES = Object.values(galleryModules)
const CatalogueJourney = lazy(() => import('../components/three/CatalogueJourney.jsx'))

const SPANS = [
  'col-span-2 row-span-2 md:col-span-2 md:row-span-2',
  'col-span-1 row-span-1 md:col-span-1 md:row-span-1',
  'col-span-1 row-span-1 md:col-span-1 md:row-span-1',
  'col-span-1 row-span-1 md:col-span-1 md:row-span-1',
  'col-span-1 row-span-1 md:col-span-1 md:row-span-1',
  'col-span-1 row-span-1 md:col-span-2 md:row-span-1',
  'col-span-1 row-span-1 md:col-span-2 md:row-span-1',
]

const POSITIONS = [
  '50% 0%',
  '50% 12%',
  '50% 50%',
  '50% 18%',
  '50% 50%',
  '50% 50%',
  '50% 50%',
]

const GALLERY_FILES = [
  {
    filename: 'WhatsApp Image 2026-11-21 at 19.17.49.jpeg',
    alt: 'Façade du magasin Équipement Chefchaouni à Casablanca',
    caption: 'Notre magasin à Casablanca',
    width: 3024,
    height: 4032,
  },
  {
    filename: 'WhatsApp Image 2026-11-21 at 19.17.00.jpeg',
    alt: 'Rayon King Tony et Toptul dans le magasin',
    caption: 'Rayon King Tony / Toptul',
    width: 3024,
    height: 4032,
  },
  {
    filename: 'WhatsApp Image 2026-11-21 at 19.17.46 (1).jpeg',
    alt: 'Allée de rayonnages de quincaillerie et de visserie',
    caption: 'Allées de quincaillerie et visserie',
    width: 3024,
    height: 4032,
  },
  {
    filename: 'WhatsApp Image 2026-11-21 at 19.17.01 (2).jpeg',
    alt: 'Rayonnages de produits de quincaillerie dans le magasin',
    caption: 'Un large choix pour les professionnels',
    width: 3024,
    height: 4032,
  },
  {
    filename: 'WhatsApp Image 2026-11-21 at 19.17.43 (1).jpeg',
    alt: 'Présentoirs de produits et fournitures de quincaillerie',
    caption: 'Fournitures et équipements',
    width: 960,
    height: 1280,
  },
  {
    filename: 'WhatsApp Image 2026-11-21 at 19.17.44 (1).jpeg',
    alt: 'Rayonnages de quincaillerie vus depuis une allée du magasin',
    caption: 'Rayonnages et matériel professionnel',
    width: 1280,
    height: 960,
  },
  {
    filename: 'WhatsApp Image 2026-11-21 at 19.17.44 (3).jpeg',
    alt: 'Présentoirs et rayonnages à l’intérieur du magasin',
    caption: 'Équipements disponibles en magasin',
    width: 1280,
    height: 960,
  },
]

const GALLERY = GALLERY_FILES.map((image, index) => {
  const src = galleryModules[`../assets/images/${image.filename}`]
  const baseName = image.filename.replace(/\.jpeg$/i, '')
  const srcSet = [800, 1400]
    .map((width) => {
      const webpSrc = galleryWebpModules[`../assets/images/webp/${baseName}-${width}.webp`]
      return webpSrc ? `${webpSrc} ${width}w` : null
    })
    .filter(Boolean)
    .join(', ')

  return {
    src,
    srcSet,
    alt: image.alt,
    caption: image.caption,
    position: POSITIONS[index],
    span: SPANS[index],
    width: image.width,
    height: image.height,
  }
}).filter((image) => image.src)

const FALLBACK_SPAN_CLASSES = {
  mobile: {
    1: 'col-span-1',
    2: 'col-span-2',
  },
  desktop: {
    1: 'md:col-span-1',
    2: 'md:col-span-2',
    3: 'md:col-span-3',
    4: 'md:col-span-4',
  },
}

function CatalogueJourneyPlaceholder() {
  return (
    <div className="min-h-[400vh] bg-[#071526] text-white" role="status" aria-label="Chargement du catalogue 3D">
      <div className="sticky top-0 flex h-screen items-center justify-center">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-orange-500" />
      </div>
    </div>
  )
}

function LazyCatalogueJourney({ categories }) {
  const container = useRef(null)
  const [shouldLoad, setShouldLoad] = useState(false)

  useEffect(() => {
    if (!container.current) return undefined

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      setShouldLoad(true)
      observer.disconnect()
    }, { rootMargin: '100px 0px' })

    observer.observe(container.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={container}>
      {shouldLoad ? (
        <Suspense fallback={<CatalogueJourneyPlaceholder />}>
          <CatalogueJourney categories={categories} />
        </Suspense>
      ) : <CatalogueJourneyPlaceholder />}
    </div>
  )
}

const CATEGORIES = [
  { name: 'Outillage', slug: 'outillage', number: '01', icon: '◈', text: 'Perceuses, meuleuses, clés et outils professionnels.' },
  { name: 'Quincaillerie', slug: 'quincaillerie', number: '02', icon: '▦', text: 'Fixations, équipements et accessoires pour tous les chantiers.' },
  { name: 'Visserie', slug: 'visserie', number: '03', icon: '⌁', text: 'Vis, boulons, écrous et solutions de montage fiables.' },
  { name: 'Soudure', slug: 'soudure', number: '04', icon: '⌁', text: 'Machines, consommables et équipements de soudage.' },
]

const BRANDS = [
  { name: 'King Tony', category: 'Outillage', logo: imgKingTony },
  { name: 'Tolsen', category: 'Outillage', logo: imgTolsen },
  { name: 'Toptul', category: 'Outillage', logo: imgToptul },
  { name: 'Nobel', category: 'Soudure', logo: imgNobel },
  { name: 'Wiseup', category: 'Quincaillerie', logo: imgWiseup },
  { name: 'CAT', category: 'Équipement', logo: imgMarque1 },
  { name: 'INDEX', category: 'Équipement', logo: imgMarque2 },
  { name: 'Bosch', category: 'Outillage', logo: imgBosch },
]

export default function Home() {
  const [activeSlide, setActiveSlide] = useState(0)
  const [quoteStatus, setQuoteStatus] = useState('')
  const [galleryRevealed, setGalleryRevealed] = useState(false)
  const [selectedGalleryIndex, setSelectedGalleryIndex] = useState(null)
  const galleryRef = useRef(null)
  const galleryDialogRef = useRef(null)
  const galleryCloseRef = useRef(null)
  const galleryTouchStart = useRef(null)
  const galleryPreviousFocus = useRef(null)
  const galleryPreviousOverflow = useRef('')
  const galleryIsOpen = selectedGalleryIndex !== null
  const activeGalleryImage = galleryIsOpen ? GALLERY[selectedGalleryIndex] : null

  useEffect(() => {
    if (!GALLERY_IMAGES.length) return undefined
    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % GALLERY_IMAGES.length)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!galleryRef.current) return undefined

    if (!('IntersectionObserver' in window)) {
      const frame = window.requestAnimationFrame(() => setGalleryRevealed(true))
      return () => window.cancelAnimationFrame(frame)
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      setGalleryRevealed(true)
      observer.disconnect()
    }, { rootMargin: '0px 0px -8% 0px' })

    observer.observe(galleryRef.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!galleryIsOpen) return undefined

    const dialog = galleryDialogRef.current
    if (!dialog) return undefined

    galleryPreviousFocus.current = document.activeElement
    galleryPreviousOverflow.current = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog.showModal()
    galleryCloseRef.current?.focus()

    return () => {
      if (dialog.open) dialog.close()
      document.body.style.overflow = galleryPreviousOverflow.current
      if (galleryPreviousFocus.current instanceof HTMLElement) {
        galleryPreviousFocus.current.focus()
      }
    }
  }, [galleryIsOpen])

  function previousSlide() {
    setActiveSlide((current) => (current - 1 + GALLERY_IMAGES.length) % GALLERY_IMAGES.length)
  }

  function nextSlide() {
    setActiveSlide((current) => (current + 1) % GALLERY_IMAGES.length)
  }

  function moveGalleryImage(direction) {
    setSelectedGalleryIndex((current) => (
      (current + direction + GALLERY.length) % GALLERY.length
    ))
  }

  function handleGalleryKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault()
      setSelectedGalleryIndex(null)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      moveGalleryImage(-1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      moveGalleryImage(1)
    }
  }

  function handleGalleryTouchStart(event) {
    galleryTouchStart.current = event.changedTouches[0].clientX
  }

  function handleGalleryTouchEnd(event) {
    if (galleryTouchStart.current === null) return
    const swipeDistance = event.changedTouches[0].clientX - galleryTouchStart.current
    galleryTouchStart.current = null
    if (Math.abs(swipeDistance) < 48) return
    moveGalleryImage(swipeDistance > 0 ? -1 : 1)
  }

  async function handleQuote(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)

    try {
      await submitQuoteRequest({
        name: form.get('name'),
        phone: form.get('phone'),
        email: form.get('email'),
        message: form.get('message'),
        products: [],
      })
      setQuoteStatus('Votre demande a été envoyée.')
      event.currentTarget.reset()
    } catch {
      setQuoteStatus("La demande n'a pas pu être envoyée.")
    }
  }

  return (
    <div className="overflow-x-clip bg-[#F7F5F2]">
      <section className="relative min-h-[560px] overflow-hidden bg-[#0F2438] text-white md:min-h-[680px]">
        <div className="absolute inset-0">
          {GALLERY_IMAGES.map((image, index) => (
            <img
              key={image}
              src={image}
              alt={`Equipement Chefchaouni - image ${index + 1}`}
              className={[
                'absolute inset-0 h-full w-full object-cover transition-all duration-[1600ms] ease-out',
                activeSlide === index ? 'scale-100 opacity-100' : 'scale-105 opacity-0',
              ].join(' ')}
              aria-hidden={activeSlide !== index}
            />
          ))}
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(7,21,38,.96)_0%,rgba(7,21,38,.82)_42%,rgba(7,21,38,.20)_100%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_55%,rgba(7,21,38,.72)_100%)]" />
        </div>

        <div className="relative mx-auto flex min-h-[520px] max-w-7xl items-center overflow-hidden px-5 sm:px-6 md:min-h-[680px] md:px-16">
          <div className="max-w-4xl animate-[hero-enter_.9s_ease-out_both]">
            <div className="mb-5 flex items-center gap-3">
              <span className="h-px w-10 shrink-0 bg-orange-500" />
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange-400 sm:text-sm sm:tracking-[0.18em]">
                Fournisseur professionnel depuis 2008
              </p>
            </div>
            <h1 className="text-[clamp(1.75rem,8.5vw,7.2rem)] font-extrabold uppercase leading-[0.88] tracking-[-0.04em] text-white xs:text-[clamp(2rem,9vw,7.2rem)] sm:text-[clamp(3rem,8vw,7.2rem)]">
              Outillage.
              <br />
              <span className="text-orange-500">Quincaillerie.</span>
              <br />
              <span className="text-[0.75em]">Matériel pro.</span>
            </h1>
            <p className="mt-5 max-w-sm text-sm leading-7 text-slate-200 sm:max-w-xl sm:text-base md:text-lg">
              Plus de 15 ans d'expérience au service des professionnels, ateliers et particuliers à Casablanca.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/produits"
                className="inline-flex h-12 items-center justify-center rounded-sm bg-orange-500 px-6 text-sm font-bold uppercase tracking-wide text-white transition hover:-translate-y-0.5 hover:bg-orange-600"
              >
                Voir nos produits
              </Link>
              <Link
                to="/devis"
                className="inline-flex h-12 items-center justify-center rounded-sm border border-white/80 px-6 text-sm font-bold uppercase tracking-wide text-white transition hover:border-orange-400 hover:text-orange-300"
              >
                Demander un devis
              </Link>
            </div>
          </div>
        </div>

        <div className="absolute bottom-7 right-6 z-10 flex items-center gap-3 md:bottom-10 md:right-10">
          <button type="button" onClick={previousSlide} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/40 bg-black/20 text-2xl backdrop-blur transition hover:border-orange-400 hover:bg-orange-500" aria-label="Image précédente">‹</button>
          <div className="flex gap-2">
            {GALLERY_IMAGES.slice(0, 8).map((image, index) => (
              <button
                key={image}
                type="button"
                onClick={() => setActiveSlide(index)}
                className={`h-1 rounded-full transition-all ${activeSlide === index ? 'w-8 bg-orange-500' : 'w-3 bg-white/55'}`}
                aria-label={`Afficher l'image ${index + 1}`}
              />
            ))}
          </div>
          <button type="button" onClick={nextSlide} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/40 bg-black/20 text-2xl backdrop-blur transition hover:border-orange-400 hover:bg-orange-500" aria-label="Image suivante">›</button>
        </div>
      </section>

      <section className="relative z-10 border-y border-stone-200 bg-[#F7F5F2]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px bg-stone-200 px-0 md:grid-cols-4">
          {CATEGORIES.map((category) => (
            <Link
              key={category.slug}
              to={`/produits?categorie=${category.slug}`}
              className="group relative min-h-[180px] overflow-hidden bg-white px-5 py-7 transition duration-500 hover:bg-[#0F2438] md:min-h-[245px] md:px-8 md:py-9"
            >
              <div className="absolute right-4 top-5 flex h-12 w-12 items-center justify-center rounded-full border border-stone-200 text-xl text-stone-400 transition duration-500 group-hover:rotate-12 group-hover:border-orange-500 group-hover:bg-orange-500 group-hover:text-white md:h-14 md:w-14">
                {category.icon}
              </div>
              <span className="inline-flex h-7 items-center border-l-2 border-orange-500 pl-3 text-xs font-extrabold tracking-[0.18em] text-orange-500">
                {category.number}
              </span>
              <h2 className="mt-8 text-base font-extrabold uppercase tracking-[0.06em] text-[#0F2438] transition group-hover:text-white md:text-xl">
                {category.name}
              </h2>
              <p className="mt-3 max-w-[230px] text-xs leading-6 text-stone-500 transition group-hover:text-slate-300 md:text-sm">
                {category.text}
              </p>
              <span className="absolute bottom-6 left-5 flex h-8 w-8 items-center justify-center rounded-full border border-stone-300 text-sm text-[#0F2438] opacity-0 transition duration-500 group-hover:translate-x-2 group-hover:border-orange-500 group-hover:bg-orange-500 group-hover:text-white group-hover:opacity-100 md:left-8">
                →
              </span>
            </Link>
          ))}
        </div>
      </section>

      <LazyCatalogueJourney categories={CATEGORIES} />

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 md:px-16 md:py-28">
        <div className="grid gap-12 lg:grid-cols-[0.92fr_1.08fr] lg:items-center">
          <div className="relative">
            {GALLERY_IMAGES[0] ? (
              <img src={GALLERY_IMAGES[0]} alt="Equipement professionnel" className="h-[420px] w-full rounded-sm object-cover md:h-[520px]" />
            ) : null}
            <div className="absolute -bottom-6 -right-2 w-[220px] bg-orange-500 p-6 text-white shadow-2xl md:-right-8 md:w-[260px] md:p-8">
              <strong className="text-5xl font-extrabold">15+</strong>
              <p className="mt-2 text-sm font-bold uppercase tracking-wide">ans d'expérience</p>
            </div>
          </div>

          <div className="lg:pl-12">
            <HomeSectionTitle
              eyebrow="Notre savoir-faire"
              title="Des équipements fiables pour des résultats durables."
              subtitle="Depuis 2008, Equipement Chefchaouni accompagne les professionnels, les entreprises de construction, les ateliers et les particuliers avec une sélection de matériel pensée pour le terrain."
            />
            <div className="mt-8 grid grid-cols-2 gap-4">
              <AnimatedCounter value={2008} label="Depuis" />
              <AnimatedCounter value={18} label="Marques" suffix="+" />
              <AnimatedCounter value={1200} label="Clients satisfaits" suffix="+" />
              <AnimatedCounter value={4} label="Familles principales" />
            </div>
            <Link to="/a-propos" className="mt-8 inline-flex border-b-2 border-orange-500 pb-1 text-sm font-bold uppercase tracking-wide text-[#0F2438]">
              Découvrir notre histoire
            </Link>
          </div>
        </div>
      </section>

      {GALLERY.length > 0 ? (
        <section ref={galleryRef} className="bg-[#0F2438] py-20 text-white md:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 md:px-16">
            <header className="mb-10">
              <div className="flex flex-col md:flex-row md:items-end md:justify-between md:gap-6">
                <div className="flex min-w-0 flex-col items-start">
                  <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-orange-500">Galerie</p>
                  <h2
                    className="mb-4 text-[clamp(2rem,4.5vw,4rem)] font-extrabold uppercase leading-[0.95] text-white"
                    style={{ fontFamily: 'Archivo, Inter, ui-sans-serif, system-ui, sans-serif' }}
                  >
                    Notre univers en images
                  </h2>
                  <Link
                    to="/realisations"
                    className="mb-4 mt-1 self-end text-sm font-bold uppercase tracking-wide text-orange-400 transition-colors hover:text-orange-300 md:hidden"
                  >
                    Toutes les réalisations →
                  </Link>
                </div>
                <Link
                  to="/realisations"
                  className="mb-4 hidden whitespace-nowrap text-sm font-bold uppercase tracking-wide text-orange-400 transition-colors hover:text-orange-300 md:block"
                >
                  Toutes les réalisations →
                </Link>
              </div>
              <p className="max-w-3xl text-base leading-7 text-slate-300">
                Découvrez une sélection de nos équipements et projets.
              </p>
            </header>

            <div className="grid auto-rows-[160px] grid-flow-dense grid-cols-2 gap-3 md:auto-rows-[260px] md:grid-cols-4">
              {GALLERY.map((image, index) => {
                const isLast = index === GALLERY.length - 1
                const spanClass = GALLERY.length === SPANS.length
                  ? image.span
                  : isLast
                    ? `${FALLBACK_SPAN_CLASSES.mobile[2 - ((GALLERY.length - 1) % 2)]} ${FALLBACK_SPAN_CLASSES.desktop[4 - ((GALLERY.length - 1) % 4)]}`
                    : 'col-span-1 md:col-span-1'

                return (
                  <figure
                    key={image.src}
                    className={[
                      'group relative min-h-0 overflow-hidden rounded-sm border-b border-transparent transition-[opacity,transform,border-color] duration-700 ease-out',
                      galleryRevealed ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0',
                      'motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none',
                      spanClass,
                    ].join(' ')}
                    style={{ transitionDelay: galleryRevealed ? `${index * 60}ms` : '0ms' }}
                  >
                    <button
                      type="button"
                      className="absolute inset-0 block h-full w-full cursor-zoom-in text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-orange-400"
                      aria-label={`Ouvrir l’image : ${image.caption}`}
                      onClick={() => setSelectedGalleryIndex(index)}
                    >
                      <img
                        src={image.src}
                        srcSet={image.srcSet || undefined}
                        sizes="(max-width: 767px) calc(100vw - 2rem), (max-width: 1279px) 50vw, 640px"
                        alt={image.alt}
                        width={image.width}
                        height={image.height}
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none"
                        style={{ objectPosition: image.position }}
                      />
                      <span className="pointer-events-none absolute inset-0 bg-[#0F2438]/10 mix-blend-multiply opacity-100 transition-opacity duration-300 group-hover:opacity-0" />
                    </button>
                    <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[#071526]/80 via-[#071526]/20 to-transparent px-4 pb-4 pt-12 text-sm font-semibold text-white opacity-100 transition-opacity duration-300 motion-reduce:transition-none md:opacity-0 md:group-hover:opacity-100">
                      {image.caption}
                    </figcaption>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-1 origin-left scale-x-0 bg-orange-500 transition-transform duration-500 group-hover:scale-x-100 motion-reduce:transform-none motion-reduce:transition-none"
                    />
                  </figure>
                )
              })}
            </div>
          </div>
        </section>
      ) : null}

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 md:px-16 md:py-28">
        <HomeSectionTitle align="center" eyebrow="Nos partenaires" title="Des marques professionnelles" subtitle="Nous sélectionnons des références reconnues pour leur fiabilité, leur performance et leur durabilité." />
        <div className="mt-10 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:gap-7">
          {BRANDS.map((brand) => (
            <article key={brand.name} className="flex min-h-44 flex-col items-center justify-center gap-4 rounded-sm border border-stone-200 bg-white p-6 text-center transition duration-300 hover:-translate-y-1.5 hover:border-orange-400 hover:shadow-xl md:min-h-56">
              <div className="flex h-24 w-full items-center justify-center md:h-32">
                <img
                  src={brand.logo}
                  alt={brand.name}
                  className="max-h-24 max-w-[90%] object-contain md:max-h-32"
                  loading="lazy"
                />
              </div>
              <p className="text-base font-extrabold uppercase tracking-[0.08em] text-[#0F2438] sm:text-lg md:text-xl">{brand.name}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-[#071526] py-12 sm:py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 md:px-16">
          <div className="relative overflow-hidden rounded-sm bg-white shadow-[0_24px_70px_rgba(7,21,38,.28)]">
            <div className="grid lg:grid-cols-[1.08fr_.92fr]">
              <div className="px-5 py-10 sm:px-8 md:px-12 md:py-14 lg:px-14">
                <div className="flex items-center gap-3">
                  <span className="h-0.5 w-10 bg-orange-500" />
                  <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-orange-500">Formulaire devis</p>
                </div>
                <h2 className="mt-5 max-w-xl text-4xl font-extrabold leading-[0.92] tracking-tight text-[#0F2438] sm:text-5xl md:text-6xl">
                  Demande de devis.
                </h2>
                <p className="mt-5 max-w-xl text-sm leading-7 text-stone-600 sm:text-base">
                  Décrivez votre besoin. Notre équipe vous répond rapidement avec une proposition adaptée.
                </p>

                {quoteStatus ? (
                  <p className="mt-5 border-l-4 border-orange-500 bg-orange-50 px-4 py-3 text-sm font-bold text-[#0F2438]" role="status">
                    {quoteStatus}
                  </p>
                ) : null}

                <form onSubmit={handleQuote} className="mt-8 grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#0F2438]">Nom complet *</span>
                    <input name="name" required placeholder="Votre nom" className="h-12 w-full rounded-sm border border-stone-300 bg-white px-4 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10" />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#0F2438]">Téléphone *</span>
                    <input name="phone" required placeholder="Votre numéro" className="h-12 w-full rounded-sm border border-stone-300 bg-white px-4 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10" />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#0F2438]">Email professionnel *</span>
                    <input name="email" required type="email" placeholder="nom@entreprise.ma" className="h-12 w-full rounded-sm border border-stone-300 bg-white px-4 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10" />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#0F2438]">Votre besoin</span>
                    <textarea name="message" rows="4" placeholder="Produits recherchés, quantité, délai..." className="w-full resize-none rounded-sm border border-stone-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10" />
                  </label>
                  <button type="submit" className="mt-1 inline-flex h-12 w-full items-center justify-center rounded-sm bg-orange-500 px-6 text-sm font-extrabold uppercase tracking-[0.08em] text-white transition hover:-translate-y-0.5 hover:bg-orange-600 sm:w-fit">
                    Envoyer ma demande →
                  </button>
                </form>
              </div>

              <div className="relative min-h-[430px] overflow-hidden sm:min-h-[500px] lg:min-h-0">
                {GALLERY_IMAGES[1] ? (
                  <img src={GALLERY_IMAGES[1]} alt="Equipement Chefchaouni" className="absolute inset-0 h-full w-full object-cover" />
                ) : null}
                <div className="absolute inset-0 bg-[linear-gradient(150deg,rgba(7,21,38,.35)_0%,rgba(7,21,38,.92)_100%)]" />
                <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-10 md:p-12">
                  <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-orange-400">Contact direct</p>
                  <h3 className="mt-4 text-3xl font-extrabold leading-[1.05] md:text-4xl">
                    À Casablanca,<br />nous sommes proches.
                  </h3>
                  <div className="mt-7 space-y-3 text-sm text-slate-200">
                    <a href="https://maps.google.com/?q=Casablanca+Maroc" target="_blank" rel="noreferrer" className="flex gap-3 transition hover:text-orange-300">
                      <span className="text-orange-400">◆</span>
                      JF58+933, Casablanca 20450, Maroc
                    </a>
                    <a href="tel:+212522247420" className="flex gap-3 transition hover:text-orange-300">
                      <span className="text-orange-400">☎</span>
                      0522 247 420
                    </a>
                    <a href="mailto:contact@equipementchefchaouni.ma" className="flex gap-3 transition hover:text-orange-300">
                      <span className="text-orange-400">✉</span>
                      contact@equipementchefchaouni.ma
                    </a>
                  </div>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <a href="https://wa.me/212522247420" target="_blank" rel="noreferrer" className="inline-flex h-11 items-center rounded-sm bg-orange-500 px-5 text-xs font-extrabold uppercase tracking-[0.08em] text-white transition hover:bg-orange-600">
                      WhatsApp
                    </a>
                    <Link to="/contact" className="inline-flex h-11 items-center rounded-sm border border-white/40 px-5 text-xs font-extrabold uppercase tracking-[0.08em] text-white transition hover:border-orange-400 hover:text-orange-300">
                      Voir le contact
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <dialog
        ref={galleryDialogRef}
        aria-modal="true"
        aria-label="Galerie d’images"
        className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden border-0 bg-transparent p-0 text-white backdrop:bg-[#071526]/95"
        onCancel={(event) => {
          event.preventDefault()
          setSelectedGalleryIndex(null)
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setSelectedGalleryIndex(null)
        }}
        onKeyDown={handleGalleryKeyDown}
      >
        {activeGalleryImage ? (
          <div className="relative flex h-full w-full items-center justify-center bg-[#071526]/95 px-4 py-16 sm:px-10">
            <button
              ref={galleryCloseRef}
              type="button"
              aria-label="Fermer la galerie"
              className="absolute right-4 top-4 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-[#071526]/80 text-3xl leading-none text-white transition hover:border-orange-400 hover:text-orange-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-400 sm:right-6 sm:top-6"
              onClick={() => setSelectedGalleryIndex(null)}
            >
              ×
            </button>
            <button
              type="button"
              aria-label="Image précédente"
              className="absolute left-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-[#071526]/80 text-2xl text-white transition hover:border-orange-400 hover:text-orange-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-400 sm:left-6"
              onClick={() => moveGalleryImage(-1)}
            >
              ‹
            </button>
            <figure className="flex max-h-full max-w-[min(100%,1200px)] flex-col items-center">
              <img
                src={activeGalleryImage.src}
                srcSet={activeGalleryImage.srcSet || undefined}
                sizes="100vw"
                alt={activeGalleryImage.alt}
                width={activeGalleryImage.width}
                height={activeGalleryImage.height}
                loading="eager"
                decoding="async"
                className="max-h-[calc(100dvh-12rem)] max-w-full touch-none rounded-sm object-contain"
                style={{ objectPosition: activeGalleryImage.position }}
                onTouchStart={handleGalleryTouchStart}
                onTouchEnd={handleGalleryTouchEnd}
              />
              <figcaption className="mt-4 flex w-full max-w-4xl items-center justify-between gap-4 text-sm sm:text-base">
                <span className="font-semibold">{activeGalleryImage.caption}</span>
                <span className="shrink-0 text-orange-300" aria-live="polite">
                  {selectedGalleryIndex + 1} / {GALLERY.length}
                </span>
              </figcaption>
            </figure>
            <button
              type="button"
              aria-label="Image suivante"
              className="absolute right-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-[#071526]/80 text-2xl text-white transition hover:border-orange-400 hover:text-orange-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-400 sm:right-6"
              onClick={() => moveGalleryImage(1)}
            >
              ›
            </button>
          </div>
        ) : null}
      </dialog>
    </div>
  )
}
