// Test which Spotify data your app can access with an app-only token
require('dotenv').config();

const getToken = async () => {
    const auth = Buffer.from(
        `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`,
    ).toString('base64');
    const res = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'grant_type=client_credentials',
    });
    const data = await res.json();
    if (!data.access_token) throw new Error(`Token failed: ${JSON.stringify(data)}`);
    return data.access_token;
};

const run = async () => {
    const token = await getToken();
    console.log('Got token\n');

    const get = async (label, path) => {
        const res = await fetch(`https://api.spotify.com/v1${path}`, {
            headers: { Authorization: `Bearer ${token}` },
        });
        const body = res.ok ? await res.json() : null;
        console.log(`${res.ok ? 'OK     ' : 'BLOCKED'} ${res.status}  ${label}`);
        return body;
    };

    // Search first, so we have real ids for the other requests
    const search = await get('Search tracks', '/search?q=year:2026&type=track&limit=5');
    if (!search) return;
    const track = search.tracks.items[0];
    const albumId = track.album.id;
    const artistId = track.artists[0].id;

    await get('Single track', `/tracks/${track.id}`);
    await get('Album', `/albums/${albumId}`);
    await get('Album tracks', `/albums/${albumId}/tracks`);
    await get('Artist', `/artists/${artistId}`);
    await get('Artist albums', `/artists/${artistId}/albums`);
    await get('Artist top tracks', `/artists/${artistId}/top-tracks?market=US`);
    await get('New releases', '/browse/new-releases?limit=5');
    await get('Categories', '/browse/categories?limit=5');
    await get('Related artists', `/artists/${artistId}/related-artists`);
    await get('Audio features', `/audio-features/${track.id}`);
    await get('Recommendations', `/recommendations?seed_tracks=${track.id}`);

    // Show one full track so you can see every field Spotify sends
    console.log('\nExample track data:');
    console.log(JSON.stringify(track, null, 2));
};

run().catch((err) => console.error(err.message));