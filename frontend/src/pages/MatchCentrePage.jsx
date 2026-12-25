import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useMatchSocket } from '../hooks/useMatchSocket';
import ScoreboardHeader from '../components/ScoreboardHeader';
import ScorecardPanel from '../components/ScorecardPanel';
import BallFeed from '../components/BallFeed';
import PredictionPanel from '../components/PredictionPanel';
import LeaderboardPanel from '../components/LeaderboardPanel';
import ChatPanel from '../components/ChatPanel';
import FloatingKrikBot from '../components/FloatingKrikBot';
import AdminControlBar from '../components/AdminControlBar';
import FloatingNavBar from '../components/FloatingNavBar';

export default function MatchCentrePage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [match, setMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [myPredictions, setMyPredictions] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('live');
  const [desktopTab, setDesktopTab] = useState('live');
  const [railTab, setRailTab] = useState('chat');
  const matchRef = useRef(null);
  matchRef.current = match;

  const refreshMatch = useCallback(async () => {
    try {
      const res = await api.get(`/api/matches/${id}`);
      setMatch(res.data);
    } catch {
      // Keep last known scoreboard on transient error
    }
  }, [id]);

  const refreshLeaderboard = useCallback(async () => {
    try {
      const res = await api.get(`/api/matches/${id}/leaderboard`);
      setLeaderboard(res.data);
    } catch {
      // ignore
    }
  }, [id]);

  const refreshMyPredictions = useCallback(async () => {
    if (!user) {
      setMyPredictions([]);
      return;
    }
    try {
      const res = await api.get(`/api/matches/${id}/predictions/me`);
      setMyPredictions(res.data);
    } catch {
      // ignore
    }
  }, [id, user]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([
      api.get(`/api/matches/${id}`),
      api.get(`/api/matches/${id}/balls?since=0`),
      api.get(`/api/matches/${id}/leaderboard`),
      api.get(`/api/matches/${id}/chat`),
    ])
      .then(([mRes, bRes, lRes, cRes]) => {
        if (cancelled) return;
        setMatch(mRes.data);
        const list = Array.isArray(bRes.data?.balls) ? bRes.data.balls : [];
        setBalls(list);
        if (list.length > 0) setLastSeq(list[list.length - 1].seq);
        setLeaderboard(lRes.data);
        setChatMessages(cRes.data);
      })
      .catch((err) => {
        if (!cancelled) setError(getApiErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handlePredictionSubmitted = useCallback((savedPrediction) => {
    if (savedPrediction && savedPrediction.id != null) {
      setMyPredictions((prev) => {
        const exists = prev.some(
          (p) =>
            p.id === savedPrediction.id ||
            (p.innings === savedPrediction.innings && p.over === savedPrediction.over)
        );
        if (exists) {
          return prev.map((p) =>
            p.innings === savedPrediction.innings && p.over === savedPrediction.over
              ? savedPrediction
              : p
          );
        }
        return [savedPrediction, ...prev];
      });
    }
    refreshMyPredictions();
    refreshLeaderboard();
  }, [refreshMyPredictions, refreshLeaderboard]);

  const handlePredictionSync = useCallback(() => {
    refreshMatch();
    refreshMyPredictions();
  }, [refreshMatch, refreshMyPredictions]);

  useEffect(() => {
    refreshMyPredictions();
  }, [refreshMyPredictions]);

  const handleBall = useCallback((ball) => {
    const prevMatch = matchRef.current;
    setBalls((prev) => {
      if (prev.some((b) => b.seq === ball.seq)) return prev;
      return [...prev, ball].sort((a, b) => a.seq - b.seq);
    });
    setMatch((prev) => {
      if (!prev) return prev;
      const [ovStr = '0', ballStr = '0'] = String(ball.scoreOvers || '0.0').split('.');
      const parsedLegalBalls = Number(ovStr) * 6 + Number(ballStr);
      return {
        ...prev,
        runs: ball.scoreRuns,
        wickets: ball.scoreWickets,
        legalBalls: Number.isFinite(parsedLegalBalls) ? parsedLegalBalls : prev.legalBalls,
        overs: ball.scoreOvers,
        runRate: ball.runRate,
        latestSeq: Math.max(prev.latestSeq, ball.seq),
        currentInnings: ball.innings,
        currentOverNumber: ball.over,
        nextPredictableOver: ball.over + 1,
        striker: ball.batsman,
        nonStriker: ball.nonStriker || prev.nonStriker,
        currentBowler: ball.bowler,
      };
    });
    const overEnded = ball.legal && ball.ballInOver === 6;
    const allOut = ball.scoreWickets >= 10;
    const targetChased =
      prevMatch?.currentInnings === 2 &&
      prevMatch?.targetRuns != null &&
      ball.scoreRuns >= prevMatch.targetRuns;
    if (overEnded || allOut || targetChased) {
      refreshLeaderboard();
      refreshMyPredictions();
      refreshMatch();
    }
  }, [refreshLeaderboard, refreshMyPredictions, refreshMatch]);

  const handleCommentary = useCallback((payload) => {
    setBalls((prev) =>
      prev.map((b) => (b.seq === payload.seq ? { ...b, aiCommentary: payload.commentary } : b))
    );
  }, []);

  const handleChat = useCallback((msg) => {
    setChatMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
  }, []);

  const handleMatchReset = useCallback((freshMatch) => {
    if (freshMatch) setMatch(freshMatch);
    setBalls([]);
    setChatMessages([]);
    setMyPredictions([]);
    setLeaderboard([]);
  }, []);

  const { status: wsStatus, setLastSeq, reconnectNow } = useMatchSocket(id, {
    onBall: handleBall,
    onCommentary: handleCommentary,
    onChat: handleChat,
    onMatchReset: (freshMatch) => {
      setLastSeq(0);
      handleMatchReset(freshMatch);
    },
    initialSince: 0,
  });

  if (loading) {
    return <div className="py-16 text-center text-sm text-slate-500">Loading match...</div>;
  }

  if (error || !match) {
    return (
      <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 p-5 text-rose-700 text-sm">
        {error || 'Match not found.'}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ScoreboardHeader
        match={match}
        balls={balls}
        wsStatus={wsStatus}
        onReconnect={reconnectNow}
      />

      <AdminControlBar
        match={match}
        onUpdated={() => { refreshMatch(); refreshLeaderboard(); }}
        onReset={(freshMatch) => {
          setLastSeq(0);
          handleMatchReset(freshMatch);
        }}
      />

      {/* Mobile / Tablet view: single clean section controlled by curved bottom nav */}
      <div className="lg:hidden space-y-4 pb-2">
        {activeTab === 'live' && <BallFeed balls={balls} loading={false} />}
        {activeTab === 'scorecard' && <ScorecardPanel match={match} balls={balls} />}
        {activeTab === 'predict' && (
          <div className="space-y-4">
            <PredictionPanel
              match={match}
              myPredictions={myPredictions}
              onSubmitted={handlePredictionSubmitted}
              onSyncState={handlePredictionSync}
            />
            <LeaderboardPanel entries={leaderboard} loading={false} />
          </div>
        )}
        {activeTab === 'chat' && <ChatPanel matchId={id} messages={chatMessages} />}
      </div>

      {/* Desktop view: balanced 8/4 layout matching left & right heights */}
      <div className="hidden lg:grid lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 space-y-3">
          <div className="flex gap-1 border-b border-[#e5dec9]">
            {[
              { id: 'live', label: 'Commentary' },
              { id: 'scorecard', label: 'Scorecard' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setDesktopTab(t.id)}
                className={`px-4 py-2 text-sm font-semibold border-b-2 transition ${
                  desktopTab === t.id
                    ? 'border-amber-600 text-amber-700'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {desktopTab === 'scorecard' ? (
            <ScorecardPanel match={match} balls={balls} />
          ) : (
            <BallFeed balls={balls} loading={false} />
          )}
        </div>

        <div className="lg:col-span-4 space-y-4">
          <PredictionPanel
            match={match}
            myPredictions={myPredictions}
            onSubmitted={handlePredictionSubmitted}
            onSyncState={handlePredictionSync}
          />

          <div className="space-y-2.5">
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#fdfbf6]/95 backdrop-blur-md border border-[#e5dec9] shadow-[0_10px_28px_-12px_rgba(30,24,10,0.12)]">
              {[
                { id: 'chat', label: 'Fan Chat' },
                { id: 'board', label: 'Leaderboard' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setRailTab(t.id)}
                  className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold transition ${
                    railTab === t.id
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {railTab === 'chat' ? (
              <ChatPanel matchId={id} messages={chatMessages} />
            ) : (
              <LeaderboardPanel entries={leaderboard} loading={false} />
            )}
          </div>
        </div>
      </div>

      {/* Floating curved bottom nav ONLY on mobile/tablet */}
      <div className="lg:hidden">
        <FloatingNavBar activeTab={activeTab} onChange={setActiveTab} chatCount={chatMessages.length} />
      </div>

      {/* Standalone round floating Krik Bot launcher & chat widget */}
      <FloatingKrikBot matchId={id} />
    </div>
  );
}
