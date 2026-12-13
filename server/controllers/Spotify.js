// const crypto = require('crypto');

// Sends the user to Spotify to approve access
// const login = (req, res) => {
//     const state = crypto.randomBytes(16).toString('hex');
//     req.session.spotifyState = state;

//     const params = new URLSearchParams({
//         response_type: 'code',
//         client_id: process.env.SPOTIFY_CLIENT_ID,
//         redirect_uri: process.env.SPOTIFY_REDIRECT_URI,
//         state,
//     });

//     return res.redirect(`https://accounts.spotify.com/authorize?${params}`);
// };


   
const basicAuth = () => Buffer.from(
    `${proccess.env.SPOTIFY_CLIENT_ID}: ${process.env.SPOTIFY_CLIENT_SECRET}`,).toString('base64'); 



// Ge request the web spotify api 
const spotifyGet = async (req, path) => {
    const accessToken = await getAccessToken(req);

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
    album: {
        id: track.album.id,
        name: track.album.name,
        image: track.album.images[0] ? track.album.images[0].url : null,
        releaseDate: track.album.release_date,
    },
});




module.exports = { login, callback, getHomeTracks};