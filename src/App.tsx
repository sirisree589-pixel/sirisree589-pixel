import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bell,
  Bot,
  Check,
  CircleHelp,
  Clock3,
  Flame,
  Gauge,
  History,
  Info,
  Lock,
  MessageCircle,
  MoreHorizontal,
  Play,
  Radio,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  Wifi,
  X,
  Zap,
} from 'lucide-react';

type Tab = 'overview' | 'commentary' | 'community';
type PredictionBucket = '0–5' | '6–10' | '11+';

type Ball = {
  id: number;
  over: string;
  score: string;
  runs: number;
  tag: string;
  copy: string;
  tone: 'green' | 'gold' | 'red' | 'neutral';
};

type ChatMessage = {
  id: number;
  name: string;
  initials: string;
  time: string;
  text: string;
  accent: string;
};

const initialBalls: Ball[] = [
  { id: 1, over: '18.2', score: '1 run', runs: 1, tag: 'SINGLE', copy: 'Nair opens the face and picks up a quick single behind point.', tone: 'neutral' },
  { id: 2, over: '18.1', score: 'FOUR', runs: 4, tag: 'BOUNDARY', copy: 'That is timed to perfection. Nair leans into it and pierces extra cover.', tone: 'green' },
  { id: 3, over: '17.6', score: 'WIDE', runs: 1, tag: 'EXTRAS', copy: 'Too wide outside off. Patel leaves it alone and the pressure resets.', tone: 'gold' },
  { id: 4, over: '17.5', score: '0 runs', runs: 0, tag: 'DOT BALL', copy: 'A slower one into the pitch. Patel checks the drive back to the bowler.', tone: 'neutral' },
  { id: 5, over: '17.4', score: 'SIX', runs: 6, tag: 'MAXIMUM', copy: 'Maximum! Patel gets under it and sends the ball sailing over long-on.', tone: 'green' },
  { id: 6, over: '17.3', score: '2 runs', runs: 2, tag: 'TWO', copy: 'Worked into the gap at mid-wicket. They come back comfortably for two.', tone: 'neutral' },
  { id: 7, over: '17.2', score: 'WICKET', runs: 0, tag: 'WICKET', copy: 'Edged and taken! A big breakthrough as Iyer finds the keeper.', tone: 'red' },
  { id: 8, over: '17.1', score: '1 run', runs: 1, tag: 'SINGLE', copy: 'Patel gets off the mark with a nudge into the leg side.', tone: 'neutral' },
];

const upcomingBalls: Ball[] = [
  { id: 9, over: '18.3', score: '2 runs', runs: 2, tag: 'TWO', copy: 'Nair clips it sweetly through square leg and turns two into three.', tone: 'neutral' },
  { id: 10, over: '18.4', score: 'FOUR', runs: 4, tag: 'BOUNDARY', copy: 'A clean strike down the ground. Nair is seeing it beautifully now.', tone: 'green' },
  { id: 11, over: '18.5', score: '0 runs', runs: 0, tag: 'DOT BALL', copy: 'Good comeback. The yorker is dug out at the last moment.', tone: 'neutral' },
  { id: 12, over: '18.6', score: 'SIX', runs: 6, tag: 'MAXIMUM', copy: 'Into the crowd! What a finish to the over from Nair.', tone: 'green' },
];

const leaderboard = [
  { rank: 1, name: 'Rahul S.', initials: 'RS', points: 128, trend: '+12', you: false },
  { rank: 2, name: 'Maya K.', initials: 'MK', points: 121, trend: '+8', you: false },
  { rank: 3, name: 'You', initials: 'AK', points: 116, trend: '+10', you: true },
  { rank: 4, name: 'Dev P.', initials: 'DP', points: 108, trend: '+6', you: false },
];

const initialChat: ChatMessage[] = [
  { id: 1, name: 'Anika R.', initials: 'AR', time: 'now', text: 'That six was absolutely massive. This chase has everything.', accent: 'coral' },
  { id: 2, name: 'Kunal M.', initials: 'KM', time: '1m', text: 'Nair is playing a different game today. 44 off 24 is class.', accent: 'blue' },
  { id: 3, name: 'Sara J.', initials: 'SJ', time: '2m', text: 'Need 32 from 12. Keep the faith, Mumbai!', accent: 'gold' },
  { id: 4, name: 'Rishabh T.', initials: 'RT', time: '3m', text: 'The new ball plan worked so well. Time for the finishers now.', accent: 'green' },
];

const predictionBuckets: PredictionBucket[] = ['0–5', '6–10', '11+'];

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [balls, setBalls] = useState<Ball[]>(initialBalls);
  const [isLive, setIsLive] = useState(true);
  const [selectedBucket, setSelectedBucket] = useState<PredictionBucket | null>(null);
  const [predictionSubmitted, setPredictionSubmitted] = useState(false);
  const [chat, setChat] = useState(initialChat);
  const [chatText, setChatText] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showLogin, setShowLogin] = useState(false);

  useEffect(() => {
    if (!isLive) return;
    const timer = window.setInterval(() => {
      setBalls((current) => {
        const nextBall = upcomingBalls.find((ball) => !current.some((item) => item.id === ball.id));
        if (!nextBall) {
          setIsLive(false);
          return current;
        }
        return [nextBall, ...current];
      });
    }, 3000);
    return () => window.clearInterval(timer);
  }, [isLive]);

  const score = useMemo(() => {
    const addedRuns = balls.reduce((total, ball) => total + ball.runs, 0);
    return 162 + (addedRuns - initialBalls.reduce((total, ball) => total + ball.runs, 0));
  }, [balls]);

  const latestBall = balls[0];
  const wickets = 4 + balls.filter((ball) => ball.tone === 'red').length - 1;
  const runRate = (score / 18.3).toFixed(2);

  function submitPrediction() {
    if (!selectedBucket) return;
    setPredictionSubmitted(true);
  }

  function sendChat() {
    const trimmed = chatText.trim();
    if (!trimmed) return;
    setChat((current) => [
      { id: Date.now(), name: 'You', initials: 'AK', time: 'now', text: trimmed, accent: 'blue' },
      ...current,
    ]);
    setChatText('');
  }

  function askMatch() {
    const normalized = question.toLowerCase();
    let response = 'I can only answer from this match’s live scorecard and stored deliveries. Try asking about the top scorer, the current score, or the required run rate.';
    if (normalized.includes('top') || normalized.includes('score')) {
      response = 'Arjun Nair is the top scorer for Mumbai Meteors with 44 runs from 24 balls. The team is 162/4 after 18.2 overs.';
    } else if (normalized.includes('rate') || normalized.includes('need') || normalized.includes('required')) {
      response = 'Mumbai Meteors need 32 runs from 10 balls. Their current run rate is 8.85, and the required rate is 19.20.';
    } else if (normalized.includes('wicket') || normalized.includes('out')) {
      response = 'Mumbai Meteors have lost 4 wickets. The last wicket was Iyer, caught by the keeper off the 17.2 delivery.';
    }
    setIsAsking(true);
    window.setTimeout(() => {
      setAnswer(response);
      setIsAsking(false);
    }, 420);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-lockup">
            <div className="brand-mark"><Activity size={19} strokeWidth={2.7} /></div>
            <span className="brand-name">krikbuzz</span>
            <span className="brand-live">LIVE</span>
          </div>
          <div className="topbar-actions">
            <div className="sync-status"><span className="pulse-dot" /> Synced <span className="sync-divider">•</span> 18.2 ov</div>
            <button className="icon-button" aria-label="Notifications"><Bell size={18} /></button>
            <button className="avatar-button" aria-label="Open profile" onClick={() => setShowLogin(true)}>AK</button>
          </div>
        </div>
      </header>

      <main className="page-wrap">
        <div className="match-header-row">
          <div className="match-meta"><span className="live-label"><span /> LIVE NOW</span><span>INDIA • T20 LEAGUE</span></div>
          <div className="match-actions">
            <button className="share-button" onClick={() => navigator.clipboard?.writeText(window.location.href)}><ArrowRight size={16} /> Share match</button>
            <button className="more-button" onClick={() => setShowMenu(!showMenu)} aria-label="More options"><MoreHorizontal size={19} /></button>
            {showMenu && <div className="more-menu"><button><History size={15} /> Match history</button><button><Info size={15} /> Match details</button></div>}
          </div>
        </div>

        <section className="score-hero">
          <div className="team-block team-left"><div className="team-crest crest-mumbai">M</div><div><h2>Mumbai Meteors</h2><p>Batting</p></div></div>
          <div className="score-block"><div className="score-line"><strong>{score}<span>/{wickets}</span></strong><span className="score-overs">18.2 <small>OVERS</small></span></div><p className="chase-note">Need 32 runs from 10 balls</p></div>
          <div className="team-block team-right"><div className="team-crest crest-delhi">D</div><div><h2>Delhi Dynamos</h2><p>Bowling</p></div></div>
        </section>

        <section className="match-strip">
          <div className="strip-stat"><span className="stat-label">RUN RATE</span><strong>{runRate}</strong><span className="stat-positive">+1.4</span></div>
          <div className="strip-stat"><span className="stat-label">REQUIRED RATE</span><strong>19.20</strong><span className="stat-muted">↑ 4.2</span></div>
          <div className="strip-stat"><span className="stat-label">LAST 6 BALLS</span><div className="ball-dots"><i className="dot-four">4</i><i className="dot-six">6</i><i>0</i><i className="dot-wide">W</i><i>2</i><i className="dot-four">4</i></div></div>
          <div className="strip-stat momentum-stat"><span className="stat-label">MOMENTUM</span><div className="momentum"><span style={{ width: '68%' }} /></div><b>MUM</b></div>
        </section>

        <nav className="tab-nav" aria-label="Match views">
          <button className={activeTab === 'overview' ? 'active' : ''} onClick={() => setActiveTab('overview')}><Gauge size={17} /> Overview</button>
          <button className={activeTab === 'commentary' ? 'active' : ''} onClick={() => setActiveTab('commentary')}><Radio size={17} /> Commentary <span className="tab-count">LIVE</span></button>
          <button className={activeTab === 'community' ? 'active' : ''} onClick={() => setActiveTab('community')}><Users size={17} /> Community</button>
        </nav>

        <div className="content-grid">
          <div className="main-column">
            {activeTab !== 'community' && <section className="section-card commentary-card">
              <div className="card-heading"><div><div className="eyebrow"><span className="eyebrow-dot" /> BALL-BY-BALL</div><h3>Live commentary</h3></div><div className="heading-right"><span className="delivery-count"><Wifi size={14} /> Live feed</span><button className="refresh-button" onClick={() => setBalls([...balls])} aria-label="Refresh feed"><RefreshCw size={16} /></button></div></div>
              <div className="current-delivery"><div className="delivery-marker"><span className="marker-ring"><Zap size={16} fill="currentColor" /></span><span className="delivery-line" /></div><div className="delivery-content"><div className="delivery-top"><span className="delivery-over">{latestBall.over}</span><span className={`event-pill ${latestBall.tone}`}>{latestBall.tag}</span><span className="delivery-score">{latestBall.score}</span></div><p>{latestBall.copy}</p><div className="ai-note"><Bot size={14} /><span>AI commentary</span><i>•</i><span>just now</span></div></div></div>
              <div className="feed-list">{balls.slice(1, activeTab === 'commentary' ? 8 : 5).map((ball) => <div className="feed-item" key={ball.id}><span className="feed-over">{ball.over}</span><div className={`feed-event ${ball.tone}`}><span>{ball.score}</span><p>{ball.copy}</p></div><span className="feed-tag">{ball.tag}</span></div>)}</div>
              <button className="view-all" onClick={() => setActiveTab('commentary')}>View full commentary <ArrowRight size={15} /></button>
            </section>}

            {activeTab === 'overview' && <>
              <section className="section-card prediction-card"><div className="card-heading"><div><div className="eyebrow"><Sparkles size={13} /> PREDICT & WIN</div><h3>How many runs in over 19?</h3></div><span className="lock-badge"><Clock3 size={13} /> Locks in 00:42</span></div>{predictionSubmitted ? <div className="prediction-success"><div className="success-icon"><Check size={20} /></div><div><strong>Prediction locked in</strong><p>You picked <b>{selectedBucket}</b>. Results update when the over ends.</p></div><span className="points-preview">+10 pts</span></div> : <><p className="prediction-copy">Make your call before the next over starts. Closest prediction earns points.</p><div className="prediction-options">{predictionBuckets.map((bucket) => <button key={bucket} className={selectedBucket === bucket ? 'selected' : ''} onClick={() => setSelectedBucket(bucket)}><strong>{bucket}</strong><span>runs</span></button>)}</div><div className="prediction-footer"><span><Users size={14} /> 8,492 fans predicted</span><button className="primary-button" disabled={!selectedBucket} onClick={submitPrediction}>Lock prediction <Lock size={14} /></button></div></>}</section>
              <section className="section-card ai-card"><div className="ai-card-glow" /><div className="card-heading"><div><div className="eyebrow"><Bot size={14} /> ASK THE MATCH</div><h3>Your match-day co-pilot</h3></div><span className="grounded-badge"><ShieldCheck size={13} /> Grounded in live data</span></div><p className="ai-intro">Get instant answers from the scorecard, deliveries, and player stats. No guesses. No noise.</p><div className="ask-input"><CircleHelp size={18} /><input value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && askMatch()} placeholder="Try: Who is the top scorer?" /><button onClick={askMatch} disabled={!question.trim() || isAsking}>{isAsking ? <RefreshCw size={16} className="spin" /> : <ArrowRight size={17} />}</button></div>{answer && <div className="answer-box"><Bot size={16} /><p>{answer}</p></div>}<div className="suggested-questions"><button onClick={() => { setQuestion('Who is the top scorer?'); }}>Who is the top scorer?</button><button onClick={() => { setQuestion('What is the required run rate?'); }}>Required run rate?</button></div></section>
            </>}

            {activeTab === 'community' && <section className="section-card community-card"><div className="card-heading"><div><div className="eyebrow"><MessageCircle size={13} /> FAN CHAT</div><h3>The stands are buzzing</h3></div><span className="live-fans"><span /> 12.8k fans online</span></div><div className="chat-list">{chat.map((message) => <div className="chat-message" key={message.id}><div className={`chat-avatar ${message.accent}`}>{message.initials}</div><div><div className="chat-message-head"><strong>{message.name}</strong><span>{message.time}</span></div><p>{message.text}</p></div></div>)}</div><div className="chat-composer"><input value={chatText} onChange={(event) => setChatText(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && sendChat()} placeholder="Say something to the fans..." aria-label="Chat message" /><button onClick={sendChat} aria-label="Send chat message"><Send size={16} /></button></div><div className="chat-policy"><ShieldCheck size={13} /> Chat is moderated by AI. Be kind, keep it cricket.</div></section>}
          </div>

          <aside className="side-column">
            <section className="section-card leaderboard-card"><div className="card-heading"><div><div className="eyebrow"><Trophy size={13} /> FAN LEADERBOARD</div><h3>Top predictors</h3></div><button className="view-link">Full table <ArrowRight size={14} /></button></div><div className="leaderboard-list">{leaderboard.map((player) => <div className={`leader-row ${player.you ? 'you' : ''}`} key={player.rank}><span className={`rank rank-${player.rank}`}>{player.rank}</span><span className={`leader-avatar avatar-${player.rank}`}>{player.initials}</span><span className="leader-name">{player.name}{player.you && <small>YOU</small>}</span><span className="leader-points"><b>{player.points}</b><small>{player.trend}</small></span></div>)}</div><div className="your-rank"><div><span className="your-rank-label">YOUR RANK</span><strong>#3 <span>of 24,891 fans</span></strong></div><BarChart3 size={22} /></div></section>
            <section className="section-card stats-card"><div className="card-heading"><div><div className="eyebrow"><Flame size={13} /> MATCH SNAPSHOT</div><h3>In the middle</h3></div><button className="dots-button" aria-label="Stats options"><MoreHorizontal size={17} /></button></div><div className="batter-row"><div className="player-avatar player-one">AN</div><div className="player-info"><strong>Arjun Nair <span>*</span></strong><span>44 <small>(24)</small></span></div><div className="player-form"><i /><i /><i /><i /><i /></div></div><div className="batter-row"><div className="player-avatar player-two">RP</div><div className="player-info"><strong>Rohan Patel</strong><span>26 <small>(18)</small></span></div><div className="player-form"><i /><i className="dim" /><i /><i className="dim" /><i /></div></div><div className="partnership"><div><span>PARTNERSHIP</span><strong>18 <small>(9)</small></strong></div><div className="partnership-line"><span style={{ width: '45%' }} /></div><span className="partnership-label">on fire</span></div></section>
            <section className="live-card"><div className="live-card-top"><div className="live-card-icon"><Play size={15} fill="currentColor" /></div><div><strong>Match is live</strong><span>Ball updates every 3 seconds</span></div><button className={isLive ? 'toggle live' : 'toggle'} onClick={() => setIsLive(!isLive)} aria-label="Toggle live updates"><span /></button></div><div className="latency"><span><Wifi size={13} /> Live latency</span><strong>&lt; 1 sec</strong></div></section>
          </aside>
        </div>
      </main>

      <footer className="footer"><div><span className="footer-brand">krikbuzz</span><span>Built for the moments between every ball.</span></div><div><span>API status <b className="api-ok">All systems operational</b></span><span>v1.0.0 • demo match</span></div></footer>

      {showLogin && <div className="modal-backdrop" onClick={() => setShowLogin(false)}><div className="login-modal" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setShowLogin(false)} aria-label="Close"><X size={18} /></button><div className="modal-mark"><Activity size={20} /></div><h2>Welcome back to the stands</h2><p>Sign in to save predictions and climb the leaderboard.</p><label>Email address<input type="email" placeholder="you@example.com" /></label><label>Password<input type="password" placeholder="••••••••" /></label><button className="primary-button modal-submit" onClick={() => setShowLogin(false)}>Continue to match <ArrowRight size={15} /></button><span className="modal-footnote">Demo mode · no account required to explore</span></div></div>}
    </div>
  );
}

export default App;
