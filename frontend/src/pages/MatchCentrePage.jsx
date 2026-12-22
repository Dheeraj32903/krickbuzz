import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useMatchSocket } from '../hooks/useMatchSocket';
import ScoreboardHeader from '../components/ScoreboardHeader';
import BallFeed from '../components/BallFeed';
import PredictionPanel from '../components/PredictionPanel';
import LeaderboardPanel from '../components/LeaderboardPanel';
import ChatPanel from '../components/ChatPanel';
import AskMatchPanel from '../components/AskMatchPanel';
import AdminControlBar from '../components/AdminControlBar';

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
        if (list.length > 0) {
          setLastSeq(list[list.length - 1].seq);
        }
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

  useEffect(() => {
    refreshMyPredictions();
  }, [refreshMyPredictions]);

  const handleBall = useCallback((ball) => {
    setBalls((prev) => {
      if (prev.some((b) => b.seq === ball.seq)) return prev;
      return [...prev, ball].sort((a, b) => a.seq - b.seq);
    });
    setMatch((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        runs: ball.scoreRuns,
        wickets: ball.scoreWickets,
        overs: ball.scoreOvers,
        runRate: ball.runRate,
        latestSeq: Math.max(prev.latestSeq, ball.seq),
        currentInnings: ball.innings,
        currentOverNumber: ball.over,
        nextPredictableOver: ball.over + 1,
      };
    });
    if (ball.legal && ball.ballInOver === 6) {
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

  const { status: wsStatus, setLastSeq, disconnectForTest, reconnectNow } = useMatchSocket(id, {
    onBall: handleBall,
    onCommentary: handleCommentary,
    onChat: handleChat,
    initialSince: 0,
  });

  if (loading) {
    return <div className="py-16 text-center text-slate-400">Loading live match centre...</div>;
  }

  if (error || !match) {
    return (
      <div role="alert" className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-6 text-rose-200 text-sm">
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
        onDisconnect={disconnectForTest}
        onReconnect={reconnectNow}
      />

      <AdminControlBar match={match} onUpdated={() => { refreshMatch(); refreshLeaderboard(); }} />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <BallFeed balls={balls} loading={false} />
        </div>
        <div className="space-y-4">
          <PredictionPanel
            match={match}
            myPredictions={myPredictions}
            onSubmitted={() => { refreshMyPredictions(); refreshLeaderboard(); }}
          />
          <LeaderboardPanel entries={leaderboard} loading={false} />
          <ChatPanel matchId={id} messages={chatMessages} />
          <AskMatchPanel matchId={id} />
        </div>
      </div>
    </div>
  );
}
