const models = require('../models');

const { Account } = models;

const loginPage = (req, res) => res.render('login');

// const signupPage = (req, res) => res.render('signup');

const logout = (req, res) => {
    req.session.destroy();
    res.redirect('/');
}


const login = (req, res) => {
    const username = `${req.body.username}`;
    const pass = `${req.body.pass}`;

    if (!username || !pass) {
        return res.status(400).json({ error: 'All fields are required!' });
    }

    return Account.authenticate(username, pass, (err, account) => {
        if (err || !account) {
            return res.status(401).json({ error: 'Wrong username or password!' });
        }

        req.session.account = Account.toAPI(account);

        return res.json({ redirect: '/app' });
    });
};

const signup = async (req, res) => {
    const username = `${req.body.username}`;
    const pass = `${req.body.pass}`;
    const pass2 = `${req.body.pass2}`;

    if (!username || !pass || !pass2) {
        return res.status(400).json({ error: 'All fields are required!' });
    }

    if (pass !== pass2) {
        return res.status(400).json({ error: 'Passwords do not match!' });
    }

    try {
        const hash = await Account.generateHash(pass);
        const newAccount = new Account({ username, password: hash });
        await newAccount.save();
        req.session.account = Account.toAPI(newAccount);
        return res.json({ redirect: '/app' });
    } catch (err) {
        console.log(err);
        if (err.code === 11000) {
            return res.status(400).json({ error: 'Username already in use!' });
        }
        return res.status(500).json({ error: 'An error occured!' });
    }
};

const appPage = (req,res) => res.render('app'); 

const getAccount = (req, res) => res.json({ account: req.session.account });

const setPremium = async (req, res) => {
    const premium = req.body.premium === true;

    try {
        await Account.updateOne({ _id: req.session.account._id }, { premium });
        req.session.account.premium = premium;
        return res.json({ premium });
    } catch (err) {
        console.log(err);
        return res.status(500).json({ error: 'Could not update premium' });
    }
};


module.exports = {
    loginPage,
    login,
    logout,
    signup,
    appPage,
    getAccount,
    setPremium,
};