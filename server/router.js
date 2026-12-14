const controllers = require('./controllers');
const mid = require('./middleware');

const router = (app) => {

    app.get('/login', mid.requiresSecure, mid.requiresLogout, controllers.Account.loginPage);
    app.post('/login', mid.requiresSecure, mid.requiresLogout, controllers.Account.login);

    app.post('/signup', mid.requiresSecure, mid.requiresLogout, controllers.Account.signup);

    app.get('/logout', mid.requiresLogin, controllers.Account.logout);
    app.get('/', mid.requiresSecure, mid.requiresLogout, controllers.Account.loginPage);

    app.get('/app',mid.requiresLogin, controllers.Account.appPage);
    
    // Account info and premium
    app.get('/api/account', mid.requiresLogin, controllers.Account.getAccount);
    app.post('/premium', mid.requiresLogin, controllers.Account.setPremium);


    // Plays music and weekly top 5
    app.post('/plays', mid.requiresLogin, controllers.Play.recordPlay);
    app.get('/api/top-weekly', mid.requiresLogin, controllers.Play.getTopWeekly);


    // Albums
    app.get('/albums', mid.requiresLogin, controllers.Album.getAlbums);
    app.post('/albums', mid.requiresLogin, controllers.Album.saveAlbum);


    // spotify api 
    app.get('/api/home-tracks', mid.requiresLogin, controllers.Spotify.getHomeTracks); 

};

module.exports = router;