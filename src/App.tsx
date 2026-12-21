import { useEffect, useMemo, useRef, useState } from 'react'
import { asset } from '@/lib/assets'
import { loadCatalog } from '@/data/catalog'
import { submitApplication, type ApplyResult } from '@/data/applications'
import { solarTermsFor, type Catalog, type ClaimStatus, type Track } from '@/data/types'

const welcomeArtwork = asset('0bf11ffbfb7137fb.png')
const listeningArtwork = asset('6d12a5cc7393aa3a.png')
const paperGrain = asset('paper-grain.svg')

function Artwork({ src, label, className }: { src: string; label: string; className: string }) {
  const [failed, setFailed] = useState(false)

  return failed ? (
    <span className="absolute inset-0 grid place-items-center px-5 text-center text-base text-[#454732]">
      {label}
    </span>
  ) : (
    <img alt={label} className={className} onError={() => setFailed(true)} src={src} />
  )
}

function getView() {
  if (window.location.hash === '#artist') return 'artist'
  if (window.location.hash === '#listen') return 'listen'
  return 'welcome'
}

function formatTime(seconds: number) {
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

function formatListDuration(seconds: number | null) {
  if (seconds == null) return ''
  const whole = Math.floor(seconds)
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`
}

function spokenDuration(seconds: number | null) {
  if (seconds == null) return ''
  const minutes = Math.floor(seconds / 60)
  const rest = Math.floor(seconds % 60)
  return `，${minutes ? `${minutes} 分 ` : ''}${rest} 秒`
}

const claimLabels: Record<Exclude<ClaimStatus, 'available'>, string> = {
  in_progress: '该作品已被共创中，请另选作品',
  completed: '该作品已完成共创，请另选作品',
}

function ReturnLogo({ to }: { to?: 'welcome' | 'listen' }) {
  const image = (
    <Artwork
      src={listeningArtwork}
      label="THE OTHER·STUDIO"
      className="pointer-events-none mx-auto block h-[73px] w-[125px]"
    />
  )

  return (
    <div className="relative h-[73px] overflow-hidden">
      {to ? <div aria-hidden="true">{image}</div> : image}
      {to ? (
        <a
          href={`#${to}`}
          aria-label={`THE OTHER·STUDIO：${to === 'welcome' ? '返回首页' : '返回试听页'}`}
          className="absolute inset-y-0 left-1/2 w-full max-w-[288px] -translate-x-1/2 rounded-md focus-visible:outline-offset-[-3px]"
        />
      ) : null}
    </div>
  )
}

function DetailLayout({ children, labelledBy, returnTo }: {
  children: React.ReactNode
  labelledBy: string
  returnTo: 'welcome' | 'listen'
}) {
  return (
    <section
      aria-labelledby={labelledBy}
      className="grid min-h-dvh content-start grid-rows-[minmax(var(--return-top),auto)_auto] bg-[#d1df7e] pb-[max(24px,env(safe-area-inset-bottom))] [--return-top:clamp(540px,79.8svh,697px)]"
    >
      <div className={`flex flex-col items-center pb-4 ${
        returnTo === 'welcome' ? 'pt-[clamp(30px,14.7svh,129px)]' : 'pt-[clamp(30px,15svh,131px)]'
      }`}>
        {children}
      </div>
      <ReturnLogo to={returnTo} />
    </section>
  )
}

const applyMessages: Record<Exclude<ApplyResult['kind'], 'mailto'>, string> = {
  claimed: claimLabels.in_progress,
  invalid_email: '请填写有效的电子邮件。',
  unavailable: '申请通道暂未开放，请稍后再试。',
}

function ApplicationForm({ track }: { track: Track }) {
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<ApplyResult | null>(null)

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    const email = String(new FormData(event.currentTarget).get('email') ?? '').trim()
    setSubmitting(true)
    setResult(null)
    const next = await submitApplication(track, email)
    setSubmitting(false)
    setResult(next)
    if (next.kind === 'mailto' && !navigator.webdriver) window.location.href = next.href
  }

  return (
    <form className="mt-[14px] w-[calc(100%-2rem)] max-w-[330px] font-listening" onSubmit={onSubmit}>
      <div className="flex min-h-12 items-center gap-2 rounded-[9px] border border-black/24 bg-white pr-1 pl-[18px] has-[input:focus]:border-[#687334]">
        <input
          aria-label="填写可用电子邮件"
          autoComplete="email"
          type="email"
          name="email"
          required
          maxLength={254}
          placeholder="填写可用电子邮件"
          className="min-h-11 w-0 flex-1 rounded-sm text-[13px] placeholder:text-[#666] focus:outline-hidden max-sm:text-base max-sm:placeholder:text-[13px]"
          onChange={() => setResult(null)}
        />
        <button
          type="submit"
          disabled={submitting}
          className="group grid min-h-11 w-[93px] shrink-0 cursor-pointer place-items-center rounded-[10px] text-[13px] text-white disabled:cursor-wait"
        >
          <span className="grid h-[33px] w-full place-items-center rounded-[10px] bg-[#ae3b22] shadow-[0_4px_8px_#00000040] group-hover:bg-[#96341f] group-disabled:opacity-70">
            <span>{submitting ? '提交中…' : '申请共创'}</span>
          </span>
        </button>
      </div>
      <p role="status" className={result ? 'mt-3 text-center text-sm text-[#454732]' : 'sr-only'}>
        {result?.kind === 'mailto' ? (
          <>已打开邮件 App，发送邮件即完成申请。未自动打开？<a className="underline" href={result.href}>点此发送</a></>
        ) : result ? applyMessages[result.kind] : ''}
      </p>
      <p className="mt-2 text-center text-[11px] text-[#454732]/80">邮箱仅用于本次共创联系，不会公开展示。</p>
    </form>
  )
}

function ArtistProfile({ headingRef, track }: {
  headingRef: React.RefObject<HTMLHeadingElement | null>
  track: Track
}) {
  return (
    <DetailLayout labelledBy="profile-track-title profile-artist" returnTo="listen">
      <article
        tabIndex={0}
        aria-label="作品与作者介绍，可上下滑动阅读"
        className="h-[clamp(230px,49.3svh,431px)] w-[calc(100%-2rem)] max-w-[329px] overflow-y-auto overscroll-y-contain bg-white/30 px-[clamp(16px,5.22vw,21px)] pt-[26px] pb-3 font-listening text-[13px] leading-[15px] whitespace-pre-line focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <section className="min-h-[190px] pb-8">
          <h1 ref={headingRef} tabIndex={-1} id="profile-track-title" className="text-[23px] leading-[30px]">{track.title}</h1>
          <p className="mt-[29px]">{track.description}</p>
        </section>
        <section>
          <h2 id="profile-artist" className="text-[23px] leading-[30px]">{track.musicianName}</h2>
          <p className="mt-[24px]">{track.musicianBio}</p>
        </section>
      </article>
      {track.claimStatus !== 'available' ? (
        <div className="mt-[14px] flex min-h-12 w-[calc(100%-2rem)] max-w-[330px] items-center rounded-[9px] border border-black/24 bg-white px-[6px] py-1.5 font-listening">
          <p className="flex min-h-[33px] w-full items-center justify-center rounded-[10px] bg-[#5e5e5e] px-2 py-1 text-center text-[13px] text-white shadow-[0_4px_8px_#00000040]">
            {claimLabels[track.claimStatus]}
          </p>
        </div>
      ) : (
        <ApplicationForm track={track} />
      )}
    </DetailLayout>
  )
}

function ListeningPlayer({ track, trackNumber, titleRef }: {
  track: Track
  trackNumber: number
  titleRef: React.RefObject<HTMLAnchorElement | null>
}) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [duration, setDuration] = useState(track.durationSec ?? 0)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    const audio = audioRef.current
    return () => audio?.pause()
  }, [])

  async function togglePlayback() {
    const audio = audioRef.current
    if (!audio) return
    if (!audio.paused) {
      audio.pause()
      return
    }
    setError(false)
    try {
      if (audio.error) audio.load()
      if (audio.ended) audio.currentTime = 0
      await audio.play()
    } catch (cause) {
      if (!(cause instanceof DOMException && cause.name === 'AbortError')) setError(true)
    }
  }

  const progress = duration > 0 ? Math.min(100, elapsed / duration * 100) : 0

  return (
    <div className="mt-[13px] w-[calc(100%-2rem)] max-w-[330px]">
      <audio
        ref={audioRef}
        src={track.audioUrl || undefined}
        preload="metadata"
        onDurationChange={({ currentTarget }) => {
          if (Number.isFinite(currentTarget.duration) && currentTarget.duration > 0) {
            setDuration(currentTarget.duration)
            setReady(true)
          }
        }}
        onTimeUpdate={({ currentTarget }) => setElapsed(currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => {
          setError(true)
          setPlaying(false)
          setReady(false)
        }}
      />
      <div className="flex min-h-[55px] items-center gap-[7px] rounded-[9px] bg-white pr-[clamp(12px,7.46vw,30px)] pl-[10px]">
        <button
          type="button"
          aria-label={`${playing ? '暂停' : '播放'}第 ${trackNumber} 项：${track.title}`}
          className="relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-full"
          onClick={togglePlayback}
        >
          <span className="block size-[38px] rounded-full bg-[#d1df7e]" aria-hidden="true" />
          {playing ? (
            <span className="absolute flex h-3 gap-0.5" aria-hidden="true">
              <span className="w-1 bg-black" />
              <span className="w-1 bg-black" />
            </span>
          ) : (
            <svg aria-hidden="true" viewBox="0 0 12 14" className="absolute ml-0.5 h-3.5 w-3 fill-current">
              <path d="M0 0 12 7 0 14Z" />
            </svg>
          )}
        </button>
        <div className="min-w-0 flex-1 font-listening text-[10px] leading-[14px]">
          <a
            ref={titleRef}
            href="#artist"
            className="relative z-10 block w-fit max-w-full rounded-sm text-inherit no-underline before:absolute before:inset-x-0 before:bottom-0 before:h-11"
          >
            <span className="block truncate">{track.title}</span>
          </a>
          <div className="flex items-center gap-[6px] text-[#666] tabular-nums">
            <span>{formatTime(elapsed)}</span>
            <div className="relative h-1 min-w-0 flex-1 rounded-sm bg-[#d9d9d9] focus-within:ring-2 focus-within:ring-black focus-within:ring-offset-2">
              <span className="block h-full rounded-sm bg-[#b03d23]" style={{ width: `${progress}%` }} aria-hidden="true" />
              <input
                type="range"
                min={0}
                max={duration || 0}
                step="any"
                value={Math.min(elapsed, duration)}
                disabled={!ready}
                aria-label="播放进度"
                aria-valuetext={`${formatTime(elapsed)}，共 ${formatTime(duration)}`}
                className="absolute inset-x-0 top-1/2 h-11 w-full -translate-y-1/2 cursor-pointer opacity-0"
                onChange={({ currentTarget }) => {
                  if (!audioRef.current) return
                  const time = currentTarget.valueAsNumber
                  audioRef.current.currentTime = time
                  setElapsed(time)
                }}
              />
            </div>
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      </div>
      {track.audioNote && <p className="mt-3 text-center text-sm text-[#454732]">{track.audioNote}</p>}
      {error && <p role="alert" className="mt-2 text-center text-sm text-[#454732]">音频无法播放，请重试。</p>}
    </div>
  )
}

function TrackRow({ track, index, selected, onSelect }: {
  track: Track
  index: number
  selected: boolean
  onSelect: () => void
}) {
  const claimed = track.claimStatus !== 'available'

  return (
    <li>
      <button
        type="button"
        aria-label={`第 ${index + 1} 项：${track.title}，${track.musicianName}${spokenDuration(track.durationSec)}${claimed ? '，已被共创' : ''}`}
        aria-pressed={selected}
        className="flex min-h-11 w-full cursor-pointer items-center focus-visible:outline-offset-[-2px]"
        onClick={onSelect}
      >
        <span
          className={`flex h-10 w-full items-center gap-3 px-3 font-listening text-[11px] leading-[14px] tabular-nums ${
            selected ? 'bg-white shadow-[0_4px_4px_#00000040]' : 'bg-white/45 hover:bg-white/70'
          }`}
        >
          <span className="shrink-0">{String(index + 1).padStart(2, '0')}</span>
          <span className="min-w-0 flex-1 truncate text-left">{track.title}</span>
          <span className="max-w-[40%] shrink-0 truncate text-right">{track.musicianName}</span>
          {claimed && <span className="shrink-0 text-[#5e5e5e]" aria-hidden="true">共创中</span>}
          <span className="shrink-0">{formatListDuration(track.durationSec)}</span>
        </span>
      </button>
    </li>
  )
}

type CatalogState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; catalog: Catalog }

export default function App() {
  const [view, setView] = useState(getView)
  const [catalogState, setCatalogState] = useState<CatalogState>({ status: 'loading' })
  const [solarTerm, setSolarTerm] = useState<string | null>(null)
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const profileHeading = useRef<HTMLHeadingElement>(null)
  const trackLink = useRef<HTMLAnchorElement>(null)
  const enter = useRef<HTMLAnchorElement>(null)
  const previousView = useRef(view)

  function fetchCatalog() {
    setCatalogState({ status: 'loading' })
    loadCatalog().then(
      (catalog) => setCatalogState({ status: 'ready', catalog }),
      () => setCatalogState({ status: 'error' }),
    )
  }

  useEffect(fetchCatalog, [])

  const tracks = catalogState.status === 'ready' ? catalogState.catalog.tracks : []
  const solarTerms = useMemo(() => solarTermsFor(tracks), [tracks])
  const activeTerm = solarTerm ?? tracks[0]?.solarTerm ?? solarTerms[solarTerms.length - 1]
  const termTracks = tracks.filter((track) => track.solarTerm === activeTerm)
  const selectedTrack = tracks.find((track) => track.id === selectedTrackId) ?? termTracks[0] ?? tracks[0]

  useEffect(() => {
    const update = () => setView(getView())
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])

  useEffect(() => {
    const from = previousView.current
    if (from === view) return
    previousView.current = view
    window.scrollTo(0, 0)
    if (view === 'artist') profileHeading.current?.focus({ preventScroll: true })
    else if (view === 'listen' && from === 'artist' && trackLink.current) trackLink.current.focus()
    else if (view === 'listen') heading.current?.focus({ preventScroll: true })
    else enter.current?.focus({ preventScroll: true })
  }, [view])

  useEffect(() => {
    if (view === 'artist' && catalogState.status === 'ready' && !selectedTrack) window.location.hash = '#listen'
  }, [view, catalogState.status, selectedTrack])

  return (
    <main
      className="relative min-h-dvh w-full bg-[#d1df7e] bg-repeat bg-blend-soft-light text-black [--cover-top:clamp(32px,16.02svh,140px)] [--cover-art-width:min(87.3134vw,calc(100vw-2rem))] [--cover-gap:clamp(24px,6.75svh,59px)] [--return-top:calc(var(--cover-top)+var(--cover-art-width)*432/351+var(--cover-gap)-5.5px)] sm:[--cover-art-width:clamp(351px,40vw,424px)]"
      style={{ backgroundImage: `url(${paperGrain})` }}
    >
      {view !== 'welcome' ? (
        <div hidden={view !== 'listen'}>
          <DetailLayout labelledBy="listening-title" returnTo="welcome">
            <h1 ref={heading} id="listening-title" tabIndex={-1} className="sr-only">试听曲目</h1>
            <div role="group" aria-label="按节气筛选曲目" className="grid w-[calc(100%-3rem)] max-w-[322px]">
              {solarTerms.map((term) => (
                <button
                  key={term}
                  type="button"
                  aria-pressed={activeTerm === term}
                  className="group grid min-h-11 w-full cursor-pointer items-center rounded-[10px] text-left font-cover text-[18px]"
                  onClick={() => {
                    setSolarTerm(term)
                    setSelectedTrackId(tracks.find((track) => track.solarTerm === term)?.id ?? null)
                  }}
                >
                  <span className="flex min-h-[33px] items-center rounded-[9px] bg-[#d1df7e] px-4 shadow-[0_1px_4px_#454a384a] group-hover:bg-[#dce889] group-aria-pressed:bg-[#ae3b22] group-aria-pressed:text-white">
                    {term}
                  </span>
                </button>
              ))}
            </div>
            {catalogState.status === 'loading' ? (
              <p role="status" className="mt-4 w-[calc(100%-2.5rem)] max-w-[323px] bg-black/5 px-4 py-8 text-center font-cover text-sm">
                曲目加载中…
              </p>
            ) : catalogState.status === 'error' ? (
              <div role="alert" className="mt-4 w-[calc(100%-2.5rem)] max-w-[323px] bg-black/5 px-4 py-8 text-center font-cover text-sm">
                曲目加载失败。
                <button type="button" className="ml-1 cursor-pointer underline" onClick={fetchCatalog}>重试</button>
              </div>
            ) : termTracks.length && selectedTrack ? (
              <>
                <ol
                  tabIndex={0}
                  aria-label={`${activeTerm}试听曲目列表，可上下滚动`}
                  className="grid max-h-[clamp(135px,30.1svh,263px)] w-[calc(100%-2.5rem)] max-w-[323px] gap-px overflow-y-auto overscroll-y-contain focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  {termTracks.map((track, index) => (
                    <TrackRow
                      key={track.id}
                      track={track}
                      index={index}
                      selected={track.id === selectedTrack.id}
                      onSelect={() => setSelectedTrackId(track.id)}
                    />
                  ))}
                </ol>
                <ListeningPlayer
                  key={selectedTrack.id}
                  track={selectedTrack}
                  trackNumber={termTracks.indexOf(selectedTrack) + 1}
                  titleRef={trackLink}
                />
              </>
            ) : (
              <p role="status" className="mt-4 w-[calc(100%-2.5rem)] max-w-[323px] bg-black/5 px-4 py-8 text-center font-cover text-sm">
                {activeTerm}暂无试听曲目
              </p>
            )}
          </DetailLayout>
        </div>
      ) : (
        <section
          aria-label="参源社 × 他者间「节气声事」"
          className="flex min-h-dvh flex-col items-center bg-[#d1df7e] px-4 pt-(--cover-top) pb-[max(24px,env(safe-area-inset-bottom))]"
        >
          <div className="relative aspect-[351/432] w-(--cover-art-width) max-w-full overflow-hidden">
            <Artwork
              src={welcomeArtwork}
              label="THE3.EDU × THE OTHER·STUDIO。参源社 × 他者间「节气声事」视听共创合作正式启动"
              className="absolute top-[-0.02%] left-0 h-[108.6%] w-full max-w-none"
            />
          </div>
          <a
            ref={enter}
            href="#listen"
            className="mt-(--cover-gap) inline-flex min-h-[53px] w-full max-w-[288px] items-center justify-center rounded-[20px] bg-[#d6d8c7] px-3 text-center font-cover text-[32px] leading-[1.1] font-medium tracking-[0.02em] text-[#575a55] shadow-[0_5px_5px_-2px_#424a3a55] hover:bg-[#e0e2d3] active:bg-[#cbcebc]"
          >
            <span>进入试听</span>
          </a>
          <div className="mt-auto w-full">
            <ReturnLogo />
          </div>
        </section>
      )}
      {view === 'artist' && selectedTrack && (
        <ArtistProfile key={selectedTrack.id} headingRef={profileHeading} track={selectedTrack} />
      )}
    </main>
  )
}
