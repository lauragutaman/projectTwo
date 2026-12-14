const PAGE_SIZE = 10;
const HOME_COUNT = 20;

const AUDIO_CLIPS = [
    '/assets/music/Vlad Gluschenko - Crisp.wav',
    '/assets/audio/song2.mp3',
    '/assets/audio/song3.mp3',

]; 

const randomItem = (arr) => arr[Math.floor(Math.random() * arr.length)]; 

let appToken = null;
let appTokenExpires = 0;


const basicAuth = () => Buffer.from(
    `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`,).toString('base64');


const requestToken = async (params) => {
    const response = await
        fetch('https://accounts.spotify.com/api/token', {
            method: 'POST',
            headers: {
                Authorization: `Basic ${basicAuth()}`,
                'Content-type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams(params),
        });
    if (!response.ok) {
        throw new Error(`Spotify token request failed: ${response.status}`);
    }
    return response.json();
};

const getAppToken = async () => {
    if (appToken && Date.now() < appTokenExpires - 60 * 1000) {
        return appToken;
    }

    const tokens = await requestToken({
        grant_type:
            'client_credentials'
    });
    appToken = tokens.access_token;
    appTokenExpires = Date.now() + tokens.expires_in * 1000;
    return appToken;
};



// Get request the web spotify api 
const spotifyGet = async (path) => {
    const accessToken = await getAppToken();

    const response = await fetch(`https://api.spotify.com/v1${path}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!response.ok) {
        const err = new Error(`Spotify API error: ${response.status}`);
        err.status = response.status;
        throw err;
    }

    return response.json();
};

// Keeps only the track info the React side needs
const simplify = (track) => ({
    id: track.id,
    name: track.name,
    artists: track.artists.map((artist) => artist.name).join(', '),
    url: track.external_urls.spotify,
    audio: randomItem(AUDIO_CLIPS), 
    album: {
        id: track.album.id,
        name: track.album.name,
        image: track.album.images[0] ? track.album.images[0].url : null,
        releaseDate: track.album.release_date,
    },
});

const shuffle = (arr) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]]
    }

    return copy;
}

const searchRandomTracks = async (count) => {
    const year = new Date().getFullYear();
    const pages = Math.ceil(count / PAGE_SIZE);
    const requests = [];

    for (let i = 0; i < pages; i += 1) {
        const offset = Math.floor(Math.random() * 200);
        requests.push(spotifyGet(
            `/search?q=year: ${year - 2}-${year}&type=track&limit=${PAGE_SIZE}&offset=${offset}`,
        ));
    }

    const results = await Promise.all(requests);
    const allTracks = results.flatMap((data) =>
        data.tracks.items);

    const uniqueTracks = [...new Map(allTracks.map((t) => [t.id, t])).values()];
    return shuffle(uniqueTracks).slice(0, count);


};

const getHomeTracks = async (req, res) => {
    try {
        const tracks = await searchRandomTracks(HOME_COUNT);
        return res.json({ tracks: tracks.map(simplify) });

    } catch (err) {
        console.log(err);
        return res.status(500).json({ error: 'Could not laod songs' });
    }
};




module.exports = { getHomeTracks };