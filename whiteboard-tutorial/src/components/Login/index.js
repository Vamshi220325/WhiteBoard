import React, { useState, useContext } from 'react';
import { useNavigate, useLocation, Link, Navigate } from 'react-router-dom';
import { LuMail, LuLock, LuArrowRight, LuLoader2 } from 'react-icons/lu';
import styles from '../Auth/auth.module.css';
import AuthShell from '../Auth/AuthShell';
import Field from '../Auth/Field';
import boardContext from '../../store/board-context';
import { API_URL } from "../../config";

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { isUserLoggedIn, setUserLoginStatus } = useContext(boardContext);
  // Where to go after logging in: the board they tried to open, or their boards.
  const redirectTo = location.state?.from || '/board';
  const sessionExpired = location.state?.expired;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/users/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (response.ok) {
        localStorage.setItem('whiteboard_user_token', data.token);
        setUserLoginStatus(true);
        navigate(redirectTo, { replace: true });
      } else {
        alert(data.message || 'Login failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      alert('An error occurred during login');
    } finally {
      setLoading(false);
    }
  };

  if (isUserLoggedIn) return <Navigate to={redirectTo} replace />;

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to pick up where you left off."
      footer={
        <>
          Don't have an account? <Link to="/register" state={location.state}>Create one</Link>
        </>
      }
    >
      {sessionExpired && (
        <p className={styles.notice}>Your session expired. Log in again to keep drawing.</p>
      )}
      {!sessionExpired && location.state?.from && (
        <p className={styles.notice}>Log in to open that board.</p>
      )}
      <form onSubmit={handleSubmit} className={styles.form}>
        <Field
          label="Email"
          icon={LuMail}
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Field
          label="Password"
          icon={LuLock}
          type="password"
          placeholder="••••••••"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button type="submit" className={styles.submit} disabled={loading}>
          {loading ? (
            <>
              <LuLoader2 className={styles.spinner} /> Logging in…
            </>
          ) : (
            <>
              Log in <LuArrowRight />
            </>
          )}
        </button>
      </form>
    </AuthShell>
  );
};

export default Login;
