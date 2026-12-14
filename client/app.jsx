const React = require('react');
const { useState, useEffect, useRef } = React;
const { createRoot } = require('react-dom/client');

const AD_Videos = '/assets/ads/adVideo.mp4';
const SKIP_DELAY_SECONDS = 5;
const SONG_AUDIO = '/assets/music/music.mp3';


const postJSON = async (url, data) => {
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });

    return response.json();
}


const AdPlayer = ({ onDone }) => {
    const videoRef = useRef(null);
    const [secondsLeft, setSecondsLeft] = useState(SKIP_DELAY_SECONDS);
    const [videoFailed, setVideoFailed] = useState(false);

    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;
        video.play().catch(() => {
            video.muted = true;
            video.play().catch(() => setVideoFailed(true));
        });
    }, []);

    // Counts down once per second until the ad can be skipped
    useEffect(() => {
        if (secondsLeft <= 0) return undefined;
        const timer = setTimeout(() => setSecondsLeft(secondsLeft - 1), 1000);
        return () => clearTimeout(timer);
    }, [secondsLeft]);

    return (
        <div className="ad-player">
            <p className="ad-label">Go Premium to skip ads</p>

            {videoFailed
                ? <div className="ad-placeholder"> Your ad here</div>
                : (
                    <video
                        ref={videoRef}
                        src={AD_Videos}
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


const SongAudio = ({ onEnded }) => {
    const audioRef = useRef(null);
    const [failed, setFailed] = useState(false);
    const [blocked, setBlocked] = useState(false);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;
        audio.play().catch(() => setBlocked(true));
    }, []);

    if (failed) return <p className="note">Audio could not be loaded.</p>;

    return (
        <>
            <audio
                ref={audioRef}
                src={SONG_AUDIO}
                controls
                onPlay={() => setBlocked(false)}
                onEnded={onEnded}
                onError={() => setFailed(true)}
            />
            {blocked && <p className="note">Press ▶ to start the song.</p>}
        </>
    );
};

// Free users: ad first, then the song
// Premium users: straight to the song
const SongPlayer = ({ track, isPremium, onFinish }) => {
    const [stage, setStage] = useState(isPremium ? 'song' : 'ad');

    // Save the play for the weekly top 5 once the song itself starts
    useEffect(() => {
        if (stage !== 'song') return;
        postJSON('/plays', {
            trackId: track.id,
            name: track.name,
            artists: track.artists,
            image: track.album.image,
        });
    }, [stage]);

    if (stage === 'ad') {
        return <AdPlayer onDone={() => setStage('song')} />;
    }

    return <SongAudio onEnded={onFinish} />;
};


// Banner that shows the user 5 most played songs this week
const TopWeeklyBanner = () => {
    const [status, setStatus] = useState('idle');
    const [tracks, setTracks] = useState([]);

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
            <div className="top-banner-header">
                <div>
                    <h2> Your week in music</h2>
                    <p>See the songs you played most in the last 7 days.</p>
                </div>
                <button type="button" className="btn" onClick={loadTop} disabled={status === 'loading'}>
                    {status === 'loading' ? 'Loading...' : 'Get your top weekly songs'}
                </button>
            </div>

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




//TRACKTILES 

const TrackTile = ({ track, isPremium }) => {
    const [playing, setPlaying] = useState(false);

    return (
        <li className={playing ? 'tile tile-active' : 'tile'}>
            <button
                type="button"
                className="tile-cover"
                onClick={() => setPlaying(!playing)}
                aria-label={playing ? `Stop ${track.name}` : `Play ${track.name}`}
            >
                {track.album.image
                    ? <img src={track.album.image} alt={`${track.album.name} cover`} loading="lazy" />
                    : <div className="tile-placeholder">♪</div>}
                <span className="tile-play">{playing ? '■' : '▶'}</span>
            </button>
            <strong className="tile-title" title={track.name}>{track.name}</strong>
            <span className="tile-artist" title={track.artists}>{track.artists}</span>

            {playing && (
                <div className="tile-actions">
                    <SongPlayer
                        track={track}
                        isPremium={isPremium}
                        onFinish={() => setPlaying(false)}
                    />
                </div>
            )}
        </li>
    );
};




// Home page: loads 20 random songs and shows them as tiles
const HomeGrid = ({isPremium}) => {
    const [status, setStatus] = useState('loading');
    const [tracks, setTracks] = useState([]);

    // Gets a fresh set of songs from the server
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

    // Load songs once when the page opens
    useEffect(() => {
        loadTracks();
    }, []);

    return (
        <section className="home">
            <TopWeeklyBanner/>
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
                <ul className="tile-grid">
                    {tracks.map((track) => (
                        <TrackTile key={track.id} track={track} isPremium={isPremium} />
                    ))}
                </ul>
            )}
        </section>
    );
};


const PROCESSING_MS = 1500;

// No payment info is asked for 
const PremiumModal = ({ isPremium, onClose, onChange }) => {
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
            {}
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <button type="button" className="modal-close" onClick={onClose}>✕</button>

                {status === 'done' && (
                    <div className="modal-done">
                        <h2>{isPremium ? 'Welcome to Premium!' : 'Premium cancelled'}</h2>
                        <p>{isPremium ? 'Ads are gone. Enjoy the music!' : 'Ads will show again.'}</p>
                        <button type="button" className="btn" onClick={onClose}>Done</button>
                    </div>
                )}

                {status !== 'done' && isPremium && (
                    <>
                        <h2> You Now Have Premium!</h2>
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
                        <h2> Weekly Discovery Premium</h2>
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

// Premium button for the top-right of the nav
const PremiumButton = ({ isPremium, onClick }) => (
    <button
        type="button"
        className={isPremium ? 'btn premium-on' : 'btn premium-btn'}
        onClick={onClick}
    >
        {isPremium ? 'Premium' : 'Go Premium'}
    </button>
);


//  loads the account, shows the nav, home page and premium pop-up
const App = () => {
    const [account, setAccount] = useState(null);
    const [showPremium, setShowPremium] = useState(false);

    useEffect(() => {
        fetch('/api/account')
            .then((res) => res.json())
            .then((data) => setAccount(data.account));
    }, []);

    if (!account) return <p>Loading...</p>;

const isPremium = !!account.premium;

    return (
        <div className="app">
            <nav className="nav">
                <span className="logo">Weekly Discovery</span>
                <div className="nav-right">
                    <PremiumButton isPremium={isPremium} onClick={() => setShowPremium(true)} />
                    <a href="/logout">Log out</a>
                </div>
            </nav>

            <HomeGrid isPremium={isPremium} />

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

const init = () => {
    createRoot(document.getElementById('app')).render(<App />);
};

window.onload = init;