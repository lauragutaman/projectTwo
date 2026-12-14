const React = require('react');
const { useState } = React;
const { createRoot } = require('react-dom/client');

const Hero = () => (
    <section className="auth-hero">
        <p className="auth-logo">🎧 Weekly Discovery</p>
        <h1>
            Fresh music,
            <br />
            every week.
        </h1>
        <ul className="auth-perks">
            <li>✓ 20 new songs every visit</li>
            <li>✓ See your weekly top 5</li>
            <li>✓ Save the albums you love</li>
        </ul>
    </section>
);

const AuthForm = () => {
    const [mode, setMode] = useState('login'); // login | signup
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const isSignup = mode === 'signup';

    // Switches between log in and sign up, clearing any old error
    const switchMode = () => {
        setMode(isSignup ? 'login' : 'signup');
        setError('');
    };

    // Sends the form to /login or /signup
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const form = e.target;
        const data = {
            username: form.username.value,
            pass: form.pass.value,
        };
        if (isSignup) data.pass2 = form.pass2.value;

        try {
            const response = await fetch(`/${mode}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            const result = await response.json();

            if (result.redirect) {
                window.location = result.redirect;
                return;
            }
            if (result.error) setError(result.error);
        } catch {
            setError('Could not reach the server. Try again.');
        }
        setLoading(false);
    };

    return (
        <section className="auth-card">
            <h2>{isSignup ? 'Create your account' : 'Log in'}</h2>

            <form onSubmit={handleSubmit}>
                <label htmlFor="username">Username</label>
                <input
                    id="username"
                    name="username"
                    autoComplete="username"
                    maxLength={16}
                    autoFocus
                    required
                />
                {isSignup && <p className="hint">1–16 letters, numbers, spaces, dashes or dots.</p>}

                <label htmlFor="pass">Password</label>
                <input
                    id="pass"
                    name="pass"
                    type="password"
                    autoComplete={isSignup ? 'new-password' : 'current-password'}
                    required
                />

                {isSignup && (
                    <>
                        <label htmlFor="pass2">Confirm password</label>
                        <input
                            id="pass2"
                            name="pass2"
                            type="password"
                            autoComplete="new-password"
                            required
                        />
                    </>
                )}

                {error && <p className="auth-error">{error}</p>}

                <button type="submit" className="btn btn-wide" disabled={loading}>
                    {loading && 'Please wait...'}
                    {!loading && (isSignup ? 'Sign up' : 'Log in')}
                </button>
            </form>

            <div className="auth-switch">
                <span>{isSignup ? 'Already have an account?' : 'New here?'}</span>
                <button type="button" className="link-btn" onClick={switchMode}>
                    {isSignup ? 'Log in' : 'Sign up free'}
                </button>
            </div>
        </section>
    );
};

const LoginPage = () => (
    <div className="auth-page">
        <Hero />
        <AuthForm />
    </div>
);

window.onload = () => {
    createRoot(document.getElementById('content')).render(<LoginPage />);
};