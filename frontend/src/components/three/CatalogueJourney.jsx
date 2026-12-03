import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import screw from '../../assets/screw.png'
import Scene from './Scene.jsx'

const CHAPTER_LENGTH = 0.21
const CHAPTERS_END = CHAPTER_LENGTH * 4
const ENTER_END = 0.15
const EXIT_START = 0.85

function clamp01(value) {
  return Math.min(1, Math.max(0, value))
}

function smoothstep(start, end, value) {
  const amount = clamp01((value - start) / (end - start))
  return amount * amount * (3 - 2 * amount)
}

function getChapterMotion(progress, index) {
  const localProgress = clamp01((progress - index * CHAPTER_LENGTH) / CHAPTER_LENGTH)
  if (index === 0) {
    return progress < CHAPTER_LENGTH
      ? { opacity: 1, reveal: 1 }
      : { opacity: 0, reveal: 0 }
  }
  if (index === 3 && localProgress > EXIT_START) {
    return {
      opacity: 1 - smoothstep(0.93, 1, localProgress),
      reveal: 1,
    }
  }
  if (localProgress < ENTER_END) {
    const reveal = smoothstep(0, ENTER_END, localProgress)
    return { opacity: reveal, reveal }
  }
  if (localProgress <= EXIT_START) return { opacity: 1, reveal: 1 }
  const reveal = 1 - smoothstep(EXIT_START, 1, localProgress)
  return { opacity: reveal, reveal }
}

function updateJourneyDOM(progress, refs, categories, mobile, webGLAvailable) {
  const chapterGlow = smoothstep(0.63, 0.7, progress) * (1 - smoothstep(0.82, 0.94, progress))
  const finalReveal = smoothstep(CHAPTERS_END, CHAPTERS_END + 0.065, progress)
  const parallaxX = (0.5 - progress) * 90

  if (refs.chapterGlow.current) refs.chapterGlow.current.style.opacity = String(chapterGlow)
  if (refs.ambientGlow.current) refs.ambientGlow.current.style.opacity = String(0.24 + chapterGlow * 0.25)
  if (refs.progressFill.current) {
    refs.progressFill.current.style.transform = `scaleY(${clamp01(progress / CHAPTERS_END)})`
  }
  if (refs.scrollHint.current) refs.scrollHint.current.style.opacity = String(1 - smoothstep(0, 0.08, progress))

  categories.forEach((category, index) => {
    const motion = getChapterMotion(progress, index)
    const outline = refs.outlines.current[index]
    if (outline) {
      outline.style.opacity = String(motion.opacity * 0.94)
      outline.style.transform = `translate3d(${parallaxX}px, 0, 0) scaleX(.84)`
    }

    const article = refs.articles.current[index]
    if (article) {
      article.style.opacity = String(motion.opacity)
      article.style.visibility = motion.opacity > 0.01 ? 'visible' : 'hidden'
      article.style.transform = `translate3d(0, ${(1 - motion.opacity) * 16}px, 0)`
      article.setAttribute('aria-hidden', String(motion.opacity <= 0.01))
    }

    const title = refs.titles.current[index]
    if (title) {
      const titleScale = category.name.length > 10 ? (mobile ? 0.7 : 0.62) : (mobile ? 1 : 0.82)
      title.style.clipPath = `inset(${(1 - motion.reveal) * 100}% 0 0 0)`
      title.style.transform = `translate3d(0, ${(1 - motion.reveal) * 110}%, 0) scaleX(${titleScale})`
    }

    const line = refs.lines.current[index]
    if (line) line.style.transform = `scaleX(${motion.reveal})`

    const link = refs.categoryLinks.current[index]
    if (link) link.tabIndex = motion.opacity > 0.01 ? 0 : -1

    const label = refs.progressLabels.current[index]
    if (label) {
      const start = index * CHAPTER_LENGTH
      const active = progress >= start && progress < start + CHAPTER_LENGTH
      const passed = progress >= start + CHAPTER_LENGTH
      const highlighted = active || passed
      label.style.color = highlighted ? '#fb923c' : '#64748b'
      if (active) label.setAttribute('aria-current', 'step')
      else label.removeAttribute('aria-current')
      const tick = label.firstElementChild
      if (tick) {
        tick.style.borderColor = highlighted ? '#fb923c' : '#64748b'
        tick.style.backgroundColor = active || passed ? '#f97316' : '#071526'
      }
    }
  })

  if (refs.finalCTA.current) {
    refs.finalCTA.current.style.opacity = String(finalReveal)
    refs.finalCTA.current.style.visibility = finalReveal > 0.01 ? 'visible' : 'hidden'
    refs.finalCTA.current.setAttribute('aria-hidden', String(finalReveal <= 0.01))
  }
  if (refs.progressIndicator.current) {
    refs.progressIndicator.current.style.opacity = String(mobile ? 1 - finalReveal : 1)
    refs.progressIndicator.current.style.visibility = mobile && finalReveal > 0.99 ? 'hidden' : 'visible'
  }
  refs.finalLinks.current?.querySelectorAll('a').forEach((link) => {
    link.tabIndex = finalReveal > 0.01 ? 0 : -1
  })

  if (!webGLAvailable && refs.fallbackScrew.current) {
    refs.fallbackScrew.current.style.opacity = String(1 - finalReveal * 0.5)
    refs.fallbackScrew.current.style.transform = `translate3d(${mobile ? 0 : 90 + finalReveal * 100}px, ${-progress * 24}px, 0) scale(${mobile ? 0.75 : 0.9 - finalReveal * 0.35})`
  }
}

function hasWebGL() {
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
    if (!context) return false
    context.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

function ChapterList({ categories }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {categories.map((category) => (
        <article key={category.slug} className="border-l border-orange-500/60 pl-5">
          <p className="text-xs font-extrabold tabular-nums tracking-[0.2em] text-orange-400">{category.number} / 04</p>
          <h3 className="mt-1 text-xl font-extrabold uppercase tracking-wide text-white">{category.name}</h3>
          <p className="mt-2 text-sm leading-6 text-slate-300">{category.text}</p>
          {category.slug === 'outillage' && (
            <svg
              viewBox="0 0 320 112"
              className="mt-4 h-24 w-full max-w-sm"
              role="img"
              aria-label="Boulon serré sur une plaque d’acier, sans animation"
            >
              <defs>
                <linearGradient id="static-fastener-steel" x1="0" x2="1">
                  <stop offset="0" stopColor="#798790" />
                  <stop offset=".5" stopColor="#e0e5e8" />
                  <stop offset="1" stopColor="#71808a" />
                </linearGradient>
              </defs>
              <rect x="22" y="77" width="276" height="20" rx="3" fill="#43515c" />
              <rect x="22" y="77" width="276" height="3" fill="#9aa5ac" opacity=".55" />
              <path d="M151 49 H169 V82 H151 Z" fill="url(#static-fastener-steel)" />
              <path d="M148 68 H172 M148 72 H172 M148 76 H172" stroke="#53616a" strokeWidth="2" />
              <ellipse cx="160" cy="73" rx="24" ry="5" fill="#ff6b00" />
              <path d="M146 39 L151 31 H169 L174 39 V51 L169 57 H151 L146 51 Z" fill="url(#static-fastener-steel)" />
              <path d="M151 31 H169 L174 39 L169 46 H151 L146 39 Z" fill="#d5dde2" />
            </svg>
          )}
          {category.slug === 'soudure' && (
            <svg
              viewBox="0 0 320 112"
              className="mt-4 h-24 w-full max-w-sm"
              role="img"
              aria-label="Électrode E6013 au contact d’une plaque avec cordon de soudure refroidi"
            >
              <defs>
                <linearGradient id="static-weld-bead" x1="0" x2="1">
                  <stop offset="0" stopColor="#253746" />
                  <stop offset="0.62" stopColor="#ad4e1b" />
                  <stop offset="1" stopColor="#e9a34a" />
                </linearGradient>
                <radialGradient id="static-weld-arc">
                  <stop offset="0" stopColor="#fff5d8" />
                  <stop offset="0.35" stopColor="#ff8a2a" stopOpacity=".85" />
                  <stop offset="1" stopColor="#ff6b00" stopOpacity="0" />
                </radialGradient>
              </defs>
              <rect x="19" y="83" width="282" height="14" rx="2" fill="#55616a" />
              <path d="M86 82 Q96 75 107 81 T132 81 T158 81 T184 81" fill="none" stroke="url(#static-weld-bead)" strokeWidth="7" strokeLinecap="round" />
              <path d="M54 12 L107 77" stroke="#b8b8b1" strokeWidth="12" strokeLinecap="round" />
              <path d="M43 5 L58 23" stroke="#bac5cc" strokeWidth="4" strokeLinecap="round" />
              <path d="M102 74 L113 84 L106 87 Z" fill="#554b42" />
              <circle cx="109" cy="82" r="15" fill="url(#static-weld-arc)" opacity=".6" />
              <circle cx="109" cy="82" r="2.5" fill="#fff1d2" />
            </svg>
          )}
          <Link
            to={`/produits?categorie=${category.slug}`}
            className="group mt-3 inline-flex min-h-10 items-center whitespace-nowrap text-xs font-extrabold uppercase tracking-[0.12em] text-orange-400 transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-400"
          >
            Explorer la catégorie
            <span className="ml-2 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true">→</span>
          </Link>
        </article>
      ))}
    </div>
  )
}

function ReducedMotionLayout({ categories }) {
  return (
    <section className="bg-[#071526] px-5 py-16 text-white sm:px-8 md:px-16" aria-labelledby="catalogue-journey-title">
      <div className="mx-auto max-w-7xl">
        <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-orange-400">Catalogue en mouvement</p>
        <h2 id="catalogue-journey-title" className="mt-3 max-w-3xl text-4xl font-extrabold uppercase leading-[0.95] sm:text-6xl">
          La précision au cœur du chantier.
        </h2>
        <div className="my-10 flex justify-center border-y border-white/10 py-8">
          <img src={screw} alt="" className="h-64 w-48 object-contain" />
        </div>
        <ChapterList categories={categories} />
        <div className="mt-12 flex flex-wrap gap-3">
          <Link
            to="/devis"
            className="inline-flex min-h-12 items-center bg-orange-500 px-6 text-sm font-extrabold uppercase text-white transition hover:bg-orange-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-400"
          >
            Demander un devis
          </Link>
          <Link
            to="/produits"
            className="inline-flex min-h-12 items-center border border-white/40 px-6 text-sm font-extrabold uppercase text-white transition hover:border-orange-400 hover:text-orange-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-400"
          >
            Voir les produits
          </Link>
        </div>
      </div>
    </section>
  )
}

function MagneticLink({ to, children, className, tabIndex }) {
  function moveTowardPointer(event) {
    if (event.pointerType === 'touch') return
    const bounds = event.currentTarget.getBoundingClientRect()
    const offsetX = (event.clientX - bounds.left - bounds.width / 2) * 0.045
    const offsetY = (event.clientY - bounds.top - bounds.height / 2) * 0.045
    event.currentTarget.style.transform = `translate3d(${offsetX}px, ${offsetY}px, 0)`
  }

  function resetPosition(event) {
    event.currentTarget.style.transform = 'translate3d(0, 0, 0)'
  }

  return (
    <Link
      to={to}
      tabIndex={tabIndex}
      onPointerMove={moveTowardPointer}
      onPointerLeave={resetPosition}
      className={`transition-transform duration-300 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-300 ${className}`}
    >
      {children}
    </Link>
  )
}

export default function CatalogueJourney({ categories }) {
  const section = useRef(null)
  const weldGlowRef = useRef(null)
  const progressRef = useRef(0)
  const pendingProgress = useRef(0)
  const progressFrame = useRef(null)
  const chapterGlowRef = useRef(null)
  const ambientGlowRef = useRef(null)
  const outlineRefs = useRef([])
  const articleRefs = useRef([])
  const titleRefs = useRef([])
  const lineRefs = useRef([])
  const categoryLinkRefs = useRef([])
  const finalCTARef = useRef(null)
  const finalLinksRef = useRef(null)
  const progressFillRef = useRef(null)
  const progressIndicatorRef = useRef(null)
  const progressLabelRefs = useRef([])
  const scrollHintRef = useRef(null)
  const fallbackScrewRef = useRef(null)
  const [visible, setVisible] = useState(false)
  const [mobile, setMobile] = useState(() => (
    typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
  ))
  const [compact, setCompact] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(max-width: 767px)').matches
      || (navigator.deviceMemory || 8) <= 4
      || (navigator.hardwareConcurrency || 8) <= 4
  })
  const [reducedMotion, setReducedMotion] = useState(() => (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ))
  const [webGLAvailable] = useState(hasWebGL)

  useEffect(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const viewportPreference = window.matchMedia('(max-width: 767px)')
    const updateMotionPreference = () => setReducedMotion(motionPreference.matches)
    const updateViewportPreference = () => {
      const isMobile = viewportPreference.matches
      setMobile(isMobile)
      setCompact(
        isMobile
          || (navigator.deviceMemory || 8) <= 4
          || (navigator.hardwareConcurrency || 8) <= 4,
      )
    }

    motionPreference.addEventListener('change', updateMotionPreference)
    viewportPreference.addEventListener('change', updateViewportPreference)
    return () => {
      motionPreference.removeEventListener('change', updateMotionPreference)
      viewportPreference.removeEventListener('change', updateViewportPreference)
    }
  }, [])

  useEffect(() => {
    if (!section.current || reducedMotion) return undefined

    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0 })
    observer.observe(section.current)
    return () => observer.disconnect()
  }, [reducedMotion])

  useEffect(() => {
    if (!section.current || reducedMotion) return undefined

    gsap.registerPlugin(ScrollTrigger)
    const updateProgress = (trigger) => {
      progressRef.current = trigger.progress
      pendingProgress.current = trigger.progress
      if (progressFrame.current !== null) return
      progressFrame.current = requestAnimationFrame(() => {
        progressFrame.current = null
        updateJourneyDOM(
          pendingProgress.current,
          {
            chapterGlow: chapterGlowRef,
            ambientGlow: ambientGlowRef,
            outlines: outlineRefs,
            articles: articleRefs,
            titles: titleRefs,
            lines: lineRefs,
            categoryLinks: categoryLinkRefs,
            finalCTA: finalCTARef,
            finalLinks: finalLinksRef,
            progressFill: progressFillRef,
            progressIndicator: progressIndicatorRef,
            progressLabels: progressLabelRefs,
            scrollHint: scrollHintRef,
            fallbackScrew: fallbackScrewRef,
          },
          categories,
          mobile,
          webGLAvailable,
        )
      })
    }
    const trigger = ScrollTrigger.create({
      trigger: section.current,
      start: 'top top',
      end: 'bottom bottom',
      onRefresh: updateProgress,
      onUpdate: updateProgress,
    })

    return () => {
      trigger.kill()
      if (progressFrame.current !== null) cancelAnimationFrame(progressFrame.current)
      progressFrame.current = null
    }
  }, [categories, mobile, reducedMotion, webGLAvailable])

  if (reducedMotion) return <ReducedMotionLayout categories={categories} />

  return (
    <section
      ref={section}
      className="catalogue-journey relative min-h-[400svh] overflow-clip bg-[#071526] text-white"
      aria-label="Parcours 3D des familles de produits"
    >
      <style>{`
        .catalogue-journey { --header-h: 68px; }
        @media (min-width: 640px) { .catalogue-journey { --header-h: 80px; } }
        @media (min-width: 768px) { .catalogue-journey { --header-h: 116px; } }
      `}</style>

      <div className="sticky top-[var(--header-h)] h-[calc(100svh-var(--header-h))] overflow-hidden bg-[#071526]">
        <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_68%_52%,rgba(255,107,0,.12),transparent_44%),linear-gradient(135deg,#0F2438_0%,#071526_72%)]" aria-hidden="true" />
        <div
          className="pointer-events-none absolute inset-0 z-[1]"
          style={{
            opacity: 0.09,
            backgroundImage: 'linear-gradient(rgba(139,174,207,.32) 1px, transparent 1px), linear-gradient(90deg, rgba(139,174,207,.32) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
            maskImage: 'radial-gradient(ellipse at center, black 0%, transparent 90%)',
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 z-[2] opacity-[0.04] mix-blend-screen"
          style={{
            backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E\")",
          }}
          aria-hidden="true"
        />
        <div
          ref={chapterGlowRef}
          className="pointer-events-none absolute inset-0 z-[3]"
          style={{ opacity: 0, background: 'radial-gradient(ellipse at 68% 58%, rgba(255, 107, 0, .34), transparent 34%)' }}
          aria-hidden="true"
        />
        <div
          ref={weldGlowRef}
          className="pointer-events-none absolute inset-0 z-[4]"
          style={{ opacity: 0, background: 'radial-gradient(ellipse at 68% 58%, rgba(255, 130, 42, .24), transparent 28%)' }}
          aria-hidden="true"
        />
        <div
          ref={ambientGlowRef}
          className="pointer-events-none absolute bottom-[8%] left-1/2 z-[4] h-16 w-[min(34rem,60vw)] -translate-x-1/2 rounded-[50%] blur-2xl xl:left-[68%]"
          style={{ opacity: 0.24, background: 'radial-gradient(ellipse, rgba(255,107,0,.6), transparent 70%)' }}
          aria-hidden="true"
        />

        <div className="pointer-events-none absolute inset-0 z-[5] hidden items-center justify-center overflow-hidden xl:flex" aria-hidden="true">
          {categories.map((category, index) => {
            const motion = getChapterMotion(0, index)
            return (
              <p
                key={category.slug}
                ref={(element) => { outlineRefs.current[index] = element }}
                className="absolute whitespace-nowrap text-[clamp(3.2rem,8vw,10rem)] font-extrabold uppercase leading-none tracking-[-0.06em]"
                style={{
                  color: 'transparent',
                  opacity: motion.opacity * 0.94,
                  transform: 'translate3d(45px, 0, 0) scaleX(.84)',
                  WebkitTextStroke: '1px rgba(255,255,255,.14)',
                }}
              >
                {category.name}
              </p>
            )
          })}
        </div>

        {webGLAvailable ? (
          <div className="pointer-events-none absolute inset-0 z-10">
            <Scene
              progressRef={progressRef}
              compact={compact}
              mobile={mobile}
              visible={visible}
              glowElementRef={weldGlowRef}
            />
          </div>
        ) : (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-start justify-center pt-8 xl:items-center xl:justify-end xl:pr-[17%]" aria-hidden="true">
            <img
              ref={fallbackScrewRef}
              src={screw}
              alt=""
              className="h-[34svh] w-auto object-contain drop-shadow-[0_0_48px_rgba(255,107,0,.2)] xl:h-[65%]"
              style={{
                opacity: 1,
                transform: `translate3d(${mobile ? 0 : 90}px, 0, 0) scale(${mobile ? 0.75 : 0.9})`,
              }}
            />
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 z-30 mx-auto grid max-w-7xl grid-cols-12 grid-rows-[1fr_auto] items-center px-5 sm:px-8 xl:grid-rows-1 xl:px-12">
          <div className="pointer-events-none relative col-span-12 row-start-2 min-h-[255px] pb-7 sm:pb-9 xl:col-span-5 xl:row-start-1 xl:min-w-[420px] xl:pb-0">
            {categories.map((category, index) => {
              const motion = getChapterMotion(0, index)
              const titleScale = category.name.length > 10 ? (mobile ? 0.7 : 0.62) : (mobile ? 1 : 0.82)
              return (
                <article
                  key={category.slug}
                  ref={(element) => { articleRefs.current[index] = element }}
                  className="absolute bottom-5 left-0 w-full xl:bottom-0"
                  aria-hidden={motion.opacity <= 0.01}
                  style={{
                    opacity: motion.opacity,
                    visibility: motion.opacity > 0.01 ? 'visible' : 'hidden',
                    transform: `translate3d(0, ${(1 - motion.opacity) * 16}px, 0)`,
                  }}
                >
                  <div className="mb-3 flex items-center gap-3 whitespace-nowrap font-extrabold tabular-nums tracking-[0.18em] text-orange-400">
                    <span className="text-sm">{category.number} / 04</span>
                    <span
                      ref={(element) => { lineRefs.current[index] = element }}
                      className="h-px w-14 origin-left bg-orange-500"
                      style={{ transform: `scaleX(${motion.reveal})` }}
                    />
                  </div>
                  <div className="overflow-hidden">
                    <h2
                      ref={(element) => { titleRefs.current[index] = element }}
                      className="w-max whitespace-nowrap text-[clamp(3rem,6vw,6.5rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.055em] text-white"
                      style={{
                        clipPath: `inset(${(1 - motion.reveal) * 100}% 0 0 0)`,
                        fontFamily: 'Archivo, sans-serif',
                        transform: `translate3d(0, ${(1 - motion.reveal) * 110}%, 0) scaleX(${titleScale})`,
                        transformOrigin: 'left bottom',
                      }}
                    >
                      {category.name}
                    </h2>
                  </div>
                  <p className="mt-4 max-w-md text-lg leading-7 text-slate-300">{category.text}</p>
                  <Link
                    to={`/produits?categorie=${category.slug}`}
                    ref={(element) => { categoryLinkRefs.current[index] = element }}
                    tabIndex={motion.opacity > 0.01 ? 0 : -1}
                    className="group pointer-events-auto mt-5 inline-flex min-h-11 items-center whitespace-nowrap text-sm font-extrabold uppercase tracking-[0.1em] text-orange-400 transition-colors hover:text-orange-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-400"
                  >
                    <span className="underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-300 group-hover:decoration-orange-400">
                      Explorer la catégorie
                    </span>
                    <span className="ml-2 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true">→</span>
                  </Link>
                </article>
              )
            })}
          </div>
        </div>

        <div
          ref={finalCTARef}
          className="pointer-events-none absolute inset-0 z-40 mx-auto grid max-w-7xl grid-cols-12 items-center px-5 sm:px-8 xl:px-12"
          aria-hidden="true"
          style={{ opacity: 0, visibility: 'hidden' }}
        >
          <div className="relative z-10 col-span-12 xl:col-span-7">
            <div className="pointer-events-none absolute -inset-x-8 -inset-y-12 -z-10 bg-[radial-gradient(ellipse_at_34%_50%,rgba(7,21,38,.96)_0%,rgba(7,21,38,.78)_46%,transparent_78%)] sm:-inset-x-16" />
            <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-orange-400 sm:text-sm">
              EQUIPEMENT CHEFCHAOUNI · CASABLANCA
            </p>
            <h2
              className="mt-5 max-w-none text-[clamp(3rem,6vw,6.5rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.055em] text-white"
              style={{ transform: 'scaleX(.82)', transformOrigin: 'left top' }}
            >
              <span className="block whitespace-nowrap">PRÊT À ÉQUIPER</span>
              <span className="block whitespace-nowrap">VOS PROJETS ?</span>
            </h2>
            <div ref={finalLinksRef} className="pointer-events-auto mt-8 flex flex-wrap gap-3">
              <MagneticLink
                to="/devis"
                tabIndex={-1}
                className="inline-flex min-h-13 items-center justify-center bg-orange-500 px-6 text-sm font-extrabold uppercase tracking-[0.08em] text-white hover:bg-orange-600"
              >
                Demander un devis
              </MagneticLink>
              <MagneticLink
                to="/produits"
                tabIndex={-1}
                className="inline-flex min-h-13 items-center justify-center border border-white/60 px-6 text-sm font-extrabold uppercase tracking-[0.08em] text-white hover:border-orange-400 hover:text-orange-300"
              >
                Voir les produits
              </MagneticLink>
            </div>
          </div>
        </div>

        <div
          ref={progressIndicatorRef}
          className="pointer-events-none absolute right-3 top-1/2 z-50 flex h-[min(30vh,250px)] -translate-y-1/2 items-stretch sm:right-6 sm:h-[min(48vh,420px)] xl:right-[max(calc((100vw-1280px)/2),32px)]"
          role="list"
          aria-label="Progression du catalogue"
          style={{ opacity: 1, visibility: 'visible' }}
        >
          <div className="relative mr-3 w-px bg-white/20 sm:mr-4">
            <span
              ref={progressFillRef}
              className="absolute left-0 top-0 w-full origin-top bg-orange-500"
              style={{ height: '100%', transform: 'scaleY(0)' }}
            />
          </div>
          <div className="flex flex-col justify-between py-1">
            {categories.map((category, index) => {
              const active = index === 0
              const passed = false
              return (
                <span
                  key={category.slug}
                  ref={(element) => { progressLabelRefs.current[index] = element }}
                  role="listitem"
                  aria-label={`${category.number} ${category.name}`}
                  aria-current={active ? 'step' : undefined}
                  className={`relative flex min-h-7 items-center whitespace-nowrap text-[9px] font-extrabold uppercase tracking-[0.12em] sm:text-[10px] ${active || passed ? 'text-orange-400' : 'text-slate-500'}`}
                >
                  <span
                    className={`absolute -left-[19px] h-2 w-2 rounded-full border sm:-left-[21px] ${active || passed ? 'border-orange-400 bg-orange-500' : 'border-slate-500 bg-[#071526]'}`}
                  />
                  {category.name}
                </span>
              )
            })}
          </div>
        </div>

        <div
          ref={scrollHintRef}
          className="pointer-events-none absolute bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 text-[10px] font-extrabold tracking-[0.24em] text-slate-400 xl:bottom-7"
          style={{ opacity: 1 }}
          aria-hidden="true"
        >
          <span className="h-8 w-px origin-top bg-orange-500" />
          SCROLL
        </div>
      </div>
    </section>
  )
}
