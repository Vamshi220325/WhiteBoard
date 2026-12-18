import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { LuMail, LuLock, LuArrowRight, LuLoader2, LuUser } from 'react-icons/lu';
import styles from '../Auth/auth.module.css';
import AuthShell from '../Auth/AuthShell';
import Field from '../Auth/Field';
import { API_URL } from "../../config";

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const mismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      alert("Passwords don't match");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/users/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: name.trim(), email, password }),
      });
      const data = await response.json();
      if (response.ok) {
        alert('Registration successful');
        navigate('/login', { state: location.state });
      } else {
        alert(data.message || 'Registration failed');
      }
    } catch (error) {
      console.error('Registration error:', error);
      alert('An error occurred during registration');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start sketching and collaborating in seconds."
      footer={
        <>
          Already have an account? <Link to="/login" state={location.state}>Log in</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className={styles.form}>
        <Field
          label="Your name"
          icon={LuUser}
          placeholder="How should we call you?"
          autoComplete="name"
          maxLength={50}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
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
          placeholder="Create a password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <Field
          label="Confirm password"
          icon={LuLock}
          type="password"
          placeholder="Repeat your password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />
        {mismatch && <p className={styles.hint}>Passwords don't match yet.</p>}
        <button type="submit" className={styles.submit} disabled={loading}>
          {loading ? (
            <>
              <LuLoader2 className={styles.spinner} /> Creating account…
            </>
          ) : (
            <>
              Create account <LuArrowRight />
            </>
          )}
        </button>
      </form>
    </AuthShell>
  );
};

export default Register;
