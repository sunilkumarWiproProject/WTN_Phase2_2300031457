import { useEffect, useState } from 'react';
import { formatSeconds } from '../utils/format';
import { Icon } from './Icon';

/** Left half of the login/register screens: a short pitch and a clean preview of the exam screen. */
export function AuthHero() {
  // A gently ticking timer makes the preview feel alive (purely decorative).
  const [secs, setSecs] = useState(42 * 60 + 18);
  useEffect(() => {
    const id = window.setInterval(() => setSecs((s) => (s > 0 ? s - 1 : 42 * 60 + 18)), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section className="auth-hero">
      <div className="hero-glow" />

      <div className="brand">
        <span className="brand-mark"><Icon name="award" size={20} /></span>
        <span><strong>ExamPortal</strong><small>Online Examination and Assessment System</small></span>
      </div>

      <div className="hero-main">
        <h1>From question bank to result, in one place.</h1>
        <p>Create and schedule exams, attempt them online with a live timer, and get results the moment you submit.</p>

        <div className="hero-preview" aria-hidden="true">
          <div className="pv-top">
            <div>
              <div className="pv-title">Java Final Examination</div>
              <div className="pv-sub">Question 12 of 60</div>
            </div>
            <span className="pv-timer"><Icon name="clock" size={14} /> {formatSeconds(secs)}</span>
          </div>
          <div className="pv-progress"><span style={{ width: '20%' }} /></div>
          <div className="pv-q">Which collection does not allow duplicate elements?</div>
          <div className="pv-opts">
            {['List', 'Set', 'ArrayList', 'Queue'].map((o, i) => (
              <div key={o} className={`pv-opt ${i === 1 ? 'on' : ''}`}><b>{'ABCD'[i]}</b>{o}</div>
            ))}
          </div>
          <div className="pv-foot">
            <span><Icon name="checkCircle" size={13} /> Saved</span>
            <span className="pv-score"><Icon name="zap" size={13} /> Auto-graded · 45 / 60</span>
          </div>
        </div>
      </div>

      <p className="hero-foot">Capstone project · Spring Boot microservices and React</p>
    </section>
  );
}

/** Compact brand shown above the form on small screens, where the hero is hidden. */
export function AuthMobileBrand() {
  return (
    <div className="auth-mobile-brand brand">
      <span className="brand-mark"><Icon name="award" size={20} /></span>
      <span><strong>ExamPortal</strong><small>Online Examination and Assessment System</small></span>
    </div>
  );
}
