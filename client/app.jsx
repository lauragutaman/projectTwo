const React = require('react');
const { useState, useEffect, useRef } = React;
const { createRoot } = require('react-dom/client');

// Layout and styling adapted from "Music App UI" by ecemgo on CodePen (MIT license):
// https://codepen.io/ecemgo/pen/MWxjXeq
//used parts of the compenent deleted or adjusted for my design 

const AD_VIDEO = '/assets/ads/adVideo.mp4';
const SKIP_DELAY_SECONDS = 5;
const PROCESSING_MS = 1500;
const ROW_SIZE = 10; 


// Sends JSON to the server with a POST request and returns the reply
const postJSON = async (url, data) => {
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    return response.json();
};


const formatTime = (seconds) => {
    if (!Number.isFinite(seconds)) return '0:00';
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
};

const Cover = ({ track }) => (
    track.album.image
        ? <img src={track.album.image} alt="" loading="lazy" />
        : <span className="tile-placeholder">♪</span>
);

// Ad shown before a song for free users. Falls back to a text ad if the video is missing.
const AdPlayer = ({ onDone }) => {
    const [secondsLeft, setSecondsLeft] = useState(SKIP_DELAY_SECONDS);
    const [videoFailed, setVideoFailed] = useState(false);

    // Counts down once per second until the ad can be skipped
    useEffect(() => {
        if (secondsLeft <= 0) return undefined;
        const timer = setTimeout(() => setSecondsLeft(secondsLeft - 1), 1000);
        return () => clearTimeout(timer);
    }, [secondsLeft]);

    return (
        <div className="ad-player">
            <p className="ad-label">Ad · Go Premium to skip ads</p>
            {videoFailed
                ? <div className="ad-placeholder">📢 Your ad here</div>
                : (
                    <video
                        src={AD_VIDEO}
                        autoPlay
                        playsInline
                        onEnded={onDone}
                        onError={() => setVideoFailed(true)}
                    />
                )}
            <button type="button" className="btn" disabled={secondsLeft > 0} onClick={onDone}>
                {secondsLeft > 0 ? `Skip in ${secondsLeft}...` : 'Skip ad'}
            </button>
        </div>
    );
};

// Big banner card at the top, shows the user's 5 most played songs this week
const TopWeeklyBanner = () => {
    // idle | loading | ready | error
    const [status, setStatus] = useState('idle');
    const [tracks, setTracks] = useState([]);

    // Asks the server for this week's top 5
    const loadTop = async () => {
        setStatus('loading');
        try {
            const response = await fetch('/api/top-weekly');
            if (!response.ok) {
                setStatus('error');
                return;
            }
            const data = await response.json();
            setTracks(data.tracks);
            setStatus('ready');
        } catch {
            setStatus('error');
        }
    };

    return (
        <section className="top-banner">
            <h2>Your week in music</h2>
            <p>See the songs you played most in the last 7 days.</p>
            <button type="button" className="glass-btn" onClick={loadTop} disabled={status === 'loading'}>
                {status === 'loading' ? 'Loading...' : 'Get your top 5 ▶'}
            </button>

            {status === 'error' && <p className="error">Could not load your top songs.</p>}
            {status === 'ready' && tracks.length === 0 && (
                <p>No plays this week yet. Play some songs below!</p>
            )}

            {status === 'ready' && tracks.length > 0 && (
                <ol className="top-list">
                    {tracks.map((track, i) => (
                        <li key={track._id}>
                            <span className="top-rank">{i + 1}</span>
                            {track.image && <img src={track.image} alt="" />}
                            <span className="top-info">
                                <strong>{track.name}</strong>
                                <span>{track.artists}</span>
                            </span>
                            <span className="top-plays">
                                {track.plays} {track.plays === 1 ? 'play' : 'plays'}
                            </span>
                        </li>
                    ))}
                </ol>
            )}
        </section>
    );
};

// Album-style card in the "Discover" row. Clicking plays the song.
const AlbumCard = ({ track, isActive, onPlay }) => (
    <li className={isActive ? 'album album-active' : 'album'}>
        <button type="button" className="album-frame" onClick={onPlay} aria-label={`Play ${track.name}`}>
            <Cover track={track} />
            <span className="play-overlay">{isActive ? '♫' : '▶'}</span>
        </button>
        <h2 title={track.name}>{track.name}</h2>
        <p title={track.artists}>{track.artists}</p>
    </li>
);

// One row in the Recommended songs list, clicking plays the song
const SongRow = ({ track, isActive, onPlay }) => (
    <li className={isActive ? 'song song-active' : 'song'}>
        <button type="button" className="song-img" onClick={onPlay} aria-label={`Play ${track.name}`}>
            <Cover track={track} />
            <span className="overlay">{isActive ? '♫' : '▶'}</span>
        </button>
        <div className="song-title">
            <h2 title={track.name}>{track.name}</h2>
            <p title={track.artists}>{track.artists}</p>
        </div>
    </li>
);

// Player card shown before any song is picked
const EmptyPlayer = () => (
    <div className="music-player">
        <div className="album-cover"><span className="tile-placeholder">♪</span></div>
        <h2>Nothing playing</h2>
        <p>Pick a song to start listening</p>
    </div>
);

// Player card: ad first for free users, then the song with custom controls
const NowPlaying = ({ track, isPremium, onNext, onPrev }) => {
    const audioRef = useRef(null);
    // ad | song
    const [stage, setStage] = useState(isPremium ? 'song' : 'ad');
    const [audioFailed, setAudioFailed] = useState(false);
    const [playing, setPlaying] = useState(false);
    const [time, setTime] = useState(0);
    const [duration, setDuration] = useState(0);

    // Record the play once the song itself starts (counts for the weekly top 5)
    useEffect(() => {
        if (stage !== 'song') return;
        postJSON('/plays', {
            trackId: track.id,
            name: track.name,
            artists: track.artists,
            image: track.album.image,
        });
    }, [stage]);

    // Plays or pauses the audio
    const togglePlay = () => {
        const audio = audioRef.current;
        if (!audio) return;
        if (audio.paused) audio.play();
        else audio.pause();
    };

    // Jumps to the spot the user dragged the progress bar to
    const seek = (e) => {
        const audio = audioRef.current;
        if (!audio) return;
        audio.currentTime = Number(e.target.value);
        setTime(audio.currentTime);
    };

    const canPlay = stage === 'song' && !audioFailed;

    return (
        <div className="music-player">
            <div className={playing ? 'album-cover spinning' : 'album-cover'}>
                <Cover track={track} />
                <span className="point" />
            </div>
            <h2 title={track.name}>{track.name}</h2>
            <p title={track.artists}>{track.artists}</p>

            {stage === 'ad' && <AdPlayer onDone={() => setStage('song')} />}
            {stage === 'song' && audioFailed && <p className="note">Audio coming soon</p>}

            {canPlay && (
                <>
                    <audio
                        ref={audioRef}
                        src={track.audio}
                        autoPlay
                        onPlay={() => setPlaying(true)}
                        onPause={() => setPlaying(false)}
                        onTimeUpdate={(e) => setTime(e.target.currentTime)}
                        onLoadedMetadata={(e) => setDuration(e.target.duration)}
                        onEnded={onNext}
                        onError={() => setAudioFailed(true)}
                    />
                    <input
                        type="range"
                        className="progress"
                        min="0"
                        max={duration || 0}
                        step="0.1"
                        value={time}
                        onChange={seek}
                        aria-label="Song position"
                    />
                    <div className="time-row">
                        <span>{formatTime(time)}</span>
                        <span>{formatTime(duration)}</span>
                    </div>
                </>
            )}

            <div className="controls">
                <button type="button" onClick={onPrev} aria-label="Previous song">⏮</button>
                <button
                    type="button"
                    className="play-pause"
                    onClick={togglePlay}
                    disabled={!canPlay}
                    aria-label={playing ? 'Pause' : 'Play'}
                >
                    {playing ? '⏸' : '▶'}
                </button>
                <button type="button" onClick={onNext} aria-label="Next song">⏭</button>
            </div>
        </div>
    );
};

// Mock checkout pop-up. No payment info is asked for or collected.
const PremiumModal = ({ isPremium, onClose, onChange }) => {
    // idle | processing | done | error
    const [status, setStatus] = useState('idle');

    // Pretends to process a payment, then turns premium on or off
    const confirm = async () => {
        setStatus('processing');
        await new Promise((resolve) => { setTimeout(resolve, PROCESSING_MS); });

        const result = await postJSON('/premium', { premium: !isPremium });
        if (result.error) {
            setStatus('error');
            return;
        }
        onChange(result.premium);
        setStatus('done');
    };

    return (
        <div className="modal-backdrop" onClick={onClose}>
            {/* stopPropagation keeps clicks inside the box from closing it */}
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <button type="button" className="modal-close" onClick={onClose}>✕</button>

                {status === 'done' && (
                    <div className="modal-done">
                        <h2>{isPremium ? '🎉 Welcome to Premium!' : 'Premium cancelled'}</h2>
                        <p>{isPremium ? 'Ads are gone. Enjoy the music!' : 'Ads will show again.'}</p>
                        <button type="button" className="btn" onClick={onClose}>Done</button>
                    </div>
                )}

                {status !== 'done' && isPremium && (
                    <>
                        <h2>⭐ You are Premium</h2>
                        <p>Want to cancel your plan? Ads will come back.</p>
                        <button
                            type="button"
                            className="btn btn-outline"
                            onClick={confirm}
                            disabled={status === 'processing'}
                        >
                            {status === 'processing' ? 'Cancelling...' : 'Cancel Premium'}
                        </button>
                    </>
                )}

                {status !== 'done' && !isPremium && (
                    <>
                        <h2>⭐ Weekly Discovery Premium</h2>
                        <ul className="perks">
                            <li>✓ No ads before songs</li>
                            <li>✓ Listen without interruptions</li>
                        </ul>
                        <div className="plan">
                            <span>Premium Monthly</span>
                            <strong>$4.99/mo</strong>
                        </div>
                        <p className="demo-note">
                            Demo checkout: no payment information needed. Nothing will be charged.
                        </p>
                        <button
                            type="button"
                            className="btn btn-wide"
                            onClick={confirm}
                            disabled={status === 'processing'}
                        >
                            {status === 'processing' ? 'Processing payment...' : 'Confirm purchase ($0.00 demo)'}
                        </button>
                    </>
                )}

                {status === 'error' && <p className="error">Something went wrong. Try again.</p>}
            </div>
        </div>
    );
};

// Premium button for the top-right of the header
const PremiumButton = ({ isPremium, onClick }) => (
    <button
        type="button"
        className={isPremium ? 'btn premium-on' : 'btn premium-btn'}
        onClick={onClick}
    >
        {isPremium ? '⭐ Premium' : 'Go Premium'}
    </button>
);

// Top-level app: loads the account and songs, and decides what's playing
const App = () => {
    const [account, setAccount] = useState(null);
    const [showPremium, setShowPremium] = useState(false);
    // loading | ready | error
    const [status, setStatus] = useState('loading');
    const [tracks, setTracks] = useState([]);
    // { track, playId } of the song in the player, or null
    const [nowPlaying, setNowPlaying] = useState(null);

    // Gets a fresh set of 20 songs from the server
    const loadTracks = async () => {
        setStatus('loading');
        try {
            const response = await fetch('/api/home-tracks');
            if (!response.ok) {
                setStatus('error');
                return;
            }
            const data = await response.json();
            setTracks(data.tracks);
            setStatus('ready');
        } catch {
            setStatus('error');
        }
    };

    // Load the account and songs once when the page opens
    useEffect(() => {
        fetch('/api/account')
            .then((res) => res.json())
            .then((data) => setAccount(data.account));
        loadTracks();
    }, []);

    // Puts a song in the player. A new playId restarts the player, even for the same song.
    const playTrack = (track) => setNowPlaying({ track, playId: Date.now() });

    // Moves to the next (+1) or previous (-1) song in the list, wrapping around
    const step = (direction) => {
        if (!nowPlaying || tracks.length === 0) return;
        const current = Math.max(0, tracks.findIndex((t) => t.id === nowPlaying.track.id));
        playTrack(tracks[(current + direction + tracks.length) % tracks.length]);
    };

    if (!account) return <p className="loading">Loading...</p>;

    const isPremium = !!account.premium;
    const currentId = nowPlaying ? nowPlaying.track.id : null;
    const discoverTracks = tracks.slice(0, ROW_SIZE);
    const recommendedTracks = tracks.slice(ROW_SIZE);

    return (
        <div className="shell">
            <header className="topbar">
                <span className="logo">🎧 Weekly Discovery</span>
                <div className="nav-right">
                    <PremiumButton isPremium={isPremium} onClick={() => setShowPremium(true)} />
                    <a href="/logout">Log out</a>
                </div>
            </header>

            <main className="glass">
                <section className="left-content">
                    <TopWeeklyBanner />

                    <div className="section-header">
                        <h1>Discover this week</h1>
                        <button
                            type="button"
                            className="btn"
                            onClick={loadTracks}
                            disabled={status === 'loading'}
                        >
                            {status === 'loading' ? 'Loading...' : '↻ New songs'}
                        </button>
                    </div>

                    {status === 'loading' && <p>Loading songs...</p>}
                    {status === 'error' && <p className="error">Could not load songs. Try again.</p>}
                    {status === 'ready' && (
                        <ul className="album-row">
                            {discoverTracks.map((track) => (
                                <AlbumCard
                                    key={track.id}
                                    track={track}
                                    isActive={track.id === currentId}
                                    onPlay={() => playTrack(track)}
                                />
                            ))}
                        </ul>
                    )}
                </section>

                <aside className="right-content">
                    <h1>Recommended songs</h1>
                    {status === 'ready' && (
                        <ul className="song-list">
                            {recommendedTracks.map((track) => (
                                <SongRow
                                    key={track.id}
                                    track={track}
                                    isActive={track.id === currentId}
                                    onPlay={() => playTrack(track)}
                                />
                            ))}
                        </ul>
                    )}

                    {nowPlaying
                        ? (
                            <NowPlaying
                                key={nowPlaying.playId}
                                track={nowPlaying.track}
                                isPremium={isPremium}
                                onNext={() => step(1)}
                                onPrev={() => step(-1)}
                            />
                        )
                        : <EmptyPlayer />}
                </aside>
            </main>

            {showPremium && (
                <PremiumModal
                    isPremium={isPremium}
                    onClose={() => setShowPremium(false)}
                    onChange={(premium) => setAccount({ ...account, premium })}
                />
            )}
        </div>
    );
};

window.onload = () => {
    createRoot(document.getElementById('app')).render(<App />);
};