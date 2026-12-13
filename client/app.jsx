const React = require('react');
const { useState, useEffect } = React;
const { createRoot } = require('react-dom/client');

// One tile: album cover, song title and artist
const TrackTile = ({ track }) => (
    <li className="tile">
        <div className="tile-cover">
            {track.album.image
                ? <img src={track.album.image} alt={`${track.album.name} cover`} loading="lazy" />
                : <div className="tile-placeholder">♪</div>}
        </div>
        <strong className="tile-title" title={track.name}>{track.name}</strong>
        <span className="tile-artist" title={track.artists}>{track.artists}</span>
    </li>
);

// Home page: loads 20 random songs and shows them as tiles
const HomeGrid = () => {
    // loading | ready | error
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
                        <TrackTile key={track.id} track={track} />
                    ))}
                </ul>
            )}
        </section>
    );
};

//  navigation bar and the home page
const App = () => (
    <div className="app">
        <nav className="nav">
            <span className="logo">Weekly Discovery</span>
            <a href="/logout">Log out</a>
        </nav>
        <HomeGrid />
    </div>
);

const init = () => {
    createRoot(document.getElementById('app')).render(<App />);
};

window.onload = init;