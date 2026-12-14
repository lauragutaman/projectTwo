const mongoose = require('mongoose'); 

const PlaySchema = new mongoose.Schema({
    owner: {type: mongoose.Schema.Types.ObjectId, required: true, ref: 'Account'}, 
    trackId: {type: String, required: true}, 
    name: {type: String, trim: true, required: true}, 
    artists: {type: String, trim: true}, 
    image: {type: String }, 
    playedAt: {type: Date, default: Date.now}, 
});

PlaySchema.index({owner: 1, playedAt: -1}); 

const PlayModel = mongoose.model('Play', PlaySchema); 
module.exports = PlayModel; 
