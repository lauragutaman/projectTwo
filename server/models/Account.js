const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

const saltRounds = 10;
let AccountModel = {};

const AccountSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        trim: true,
        unique: true,
        match: /^[A-Za-z0-9 \-.]{1,16}$/,
    },

    password: {
        type: String,
        required: true,
    },

    premuim: {
        type: Boolean, 
        default: false, 
    }, 

    createdDate: {
        type: Date,
        default: Date.now,
    },
});

AccountSchema.statics.toAPI = (doc) => ({
    username: doc.username,
    premuim: doc.premuim, 
    _id: doc.id,
});

AccountSchema.statics.generateHash = (password) => bcrypt.hash(password, saltRounds);

AccountSchema.statics.authenticate = async (username, password, callback) => {
    try {
        const doc = await AccountModel.findOne({ username }).exec();
        if (!doc) {
            return callback();
        }

        const match = await bcrypt.compare(password, doc.password);
        if (match) {
            return callback(null, doc);
        }
        return callback();
    } catch (err) {
        return callback(err);
    }
};

AccountModel = mongoose.model('Account', AccountSchema);
module.exports = AccountModel;