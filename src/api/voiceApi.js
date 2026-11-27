const API_ENDPOINT = '/api/execute_workflow';

export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const cleanBase64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(cleanBase64);
    };
    reader.onerror = () => reject(new Error('Failed to encode audio blob.'));
    reader.readAsDataURL(blob);
  });
}

export async function fetchVoiceAnalytics({ department = 'All', limit = 100 } = {}) {
  const filters = department && department !== 'All' ? { department } : {};
  const response = await fetch(API_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      workflow_name: 'fetch_voice_analytics_v1',
      db_name: 'assisto_voice_db',
      master_name: 'calls',
      filters,
      limit,
    }),
  });

  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export async function analyzeAudioCall({
  callId,
  agentId,
  department,
  audioBase64,
  userId = 'dashboard_operator_01',
}) {
  const response = await fetch(API_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      workflow_name: 'voice_analyser_v3',
      base64_audio: audioBase64,
      user_id: userId || agentId || 'dashboard_operator_01',
      collection_name: 'calls',
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`HTTP ${response.status}: ${errText}`);
  }

  const raw = await response.json();
  const analytics = raw.dashboard_analytics || raw.data?.dashboard_analytics;
  const summary = raw.call_summary || raw.data?.call_summary;

  if (!analytics) {
    return raw; // Async response: { request_id: "..." }
  }

  const kpis = analytics.kpis || {};
  const turns = analytics.sentiment_and_subtext?.turn_level_subtext || [];
  const qaNormalized = Number(((kpis.qa_score ?? 85) / 100).toFixed(2));
  const sentimentScore =
    kpis.churn_risk === 'high' ? -0.35 : kpis.churn_risk === 'medium' ? 0.15 : 0.82;

  return {
    ...raw,
    duration_sec: kpis.total_duration_sec ?? 0,
    dead_air_duration: kpis.dead_air_sec ?? 0,
    talk_to_listen_ratio: Number(((kpis.talk_to_listen_ratio_pct ?? 50) / 100).toFixed(2)),
    subtext_sentiment: sentimentScore,
    sentiment_label:
      kpis.churn_risk === 'high'
        ? 'Negative'
        : kpis.churn_risk === 'medium'
          ? 'Neutral'
          : 'Positive',
    average_qa_score: qaNormalized,
    summary: {
      transcript: summary?.primary_issue || summary?.headline || 'Analyzed via voice_analyser_v3',
      segments: turns.map((t, idx) => ({
        start: `00:${String(idx * 5).padStart(2, '0')}`,
        end: `00:${String((idx + 1) * 5).padStart(2, '0')}`,
        speaker: t.speaker === 'agent' ? 'Agent' : 'Customer',
        prob: '90.0%',
        label:
          t.subtext_label?.includes('frustration') || t.subtext_label?.includes('churn')
            ? 'Negative'
            : t.speaker === 'agent'
              ? 'Positive'
              : 'Neutral',
        caption: t.surface_text || t.insight || '',
      })),
    },
    call_id: callId,
    agent_id: agentId,
    department,
  };
}