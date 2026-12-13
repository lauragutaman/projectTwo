const mongoose = require('mongoose'); 
const models = require('../models'); 

const {Play} = models; 

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000; 
const TOP_COUNT = 5; 

const recordPlay = async (req, res) => {
    const {
        trackId, name, artists, image,
    } = req.body;

    if (!trackId || !name) {
        return res.status(400).json({ error: 'trackId and name are required' });
    }

    try {
        await Play.create({
            owner: req.session.account._id,
            trackId,
            name,
            artists,
            image,
        });
        return res.status(201).json({ message: 'Play recorded' });
    } catch (err) {
        console.log(err);
        return res.status(500).json({ error: 'Could not record play' });
    }
};

const getTopWeekly = async (req, res) => {
    try {
        const top = await Play.aggregate([
            // Only this user's plays from the last week
            {
                $match: {
                    owner: new mongoose.Types.ObjectId(req.session.account._id),
                    playedAt: { $gte: new Date(Date.now() - ONE_WEEK_MS) },
                },
            },
            // Group plays of the same song together and count them
            {
                $group: {
                    _id: '$trackId',
                    name: { $first: '$name' },
                    artists: { $first: '$artists' },
                    image: { $first: '$image' },
                    plays: { $sum: 1 },
                },
            },
            // Most played first, then keep the top 5
            { $sort: { plays: -1 } },
            { $limit: TOP_COUNT },
        ]);

        return res.json({ tracks: top });
    } catch (err) {
        console.log(err);
        return res.status(500).json({ error: 'Could not load top songs' });
    }
};

module.exports = {recordPlay, getTopWeekly}; 