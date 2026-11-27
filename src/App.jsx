import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioWaveform,
  BarChart3,
  CheckCircle2,
  Clock,
  FileAudio,
  History,
  LayoutDashboard,
  Mic,
  MicOff,
  PhoneCall,
  PhoneIncoming,
  PhoneOutgoing,
  RefreshCw,
  Search,
  Upload,
  Users,
  X,
} from 'lucide-react';
import EChartBox from './components/EChartBox';
import { analyzeAudioCall, blobToBase64, fetchVoiceAnalytics } from './api/voiceApi';

const SAMPLE_RECORDS = [
  {
    call_id: 'CALL-2026-001',
    agent_id: 'AGT-101',
    department: 'Customer Support',
    direction: 'Incoming',
    duration_sec: 184,
    dead_air_duration: 4.2,
    talk_to_listen_ratio: 1.15,
    subtext_sentiment: 0.78,
    sentiment_label: 'Positive',
    average_qa_score: 0.89,
    timestamp: '2026-11-26 09:15',
    summary: {
      transcript: 'Agent greeted customer promptly, verified account ID, and resolved billing discrepancy within 3 minutes.',
      segments: [
        { start: '00:00', end: '00:28', speaker: 'Agent', prob: '91.4%', label: 'Positive', caption: 'Warm greeting & verification completed' },
        { start: '00:29', end: '01:45', speaker: 'Customer', prob: '64.2%', label: 'Neutral', caption: 'Explained duplicate charge on invoice' },
        { start: '01:46', end: '03:04', speaker: 'Agent', prob: '94.8%', label: 'Positive', caption: 'Issued instant credit and confirmed email receipt' },
      ],
    },
  },
  {
    call_id: 'CALL-2026-002',
    agent_id: 'AGT-102',
    department: 'Sales',
    direction: 'Outgoing',
    duration_sec: 265,
    dead_air_duration: 6.8,
    talk_to_listen_ratio: 1.45,
    subtext_sentiment: 0.64,
    sentiment_label: 'Positive',
    average_qa_score: 0.84,
    timestamp: '2026-11-26 10:40',
    summary: {
      transcript: 'Outbound enterprise plan walkthrough; customer requested custom SLA pricing follow-up.',
      segments: [
        { start: '00:00', end: '01:12', speaker: 'Agent', prob: '88.0%', label: 'Positive', caption: 'Presented annual tier cost savings clearly' },
        { start: '01:13', end: '02:50', speaker: 'Customer', prob: '58.5%', label: 'Neutral', caption: 'Asked about multi-region data residency' },
        { start: '02:51', end: '04:25', speaker: 'Agent', prob: '86.1%', label: 'Positive', caption: 'Scheduled technical architect follow-up' },
      ],
    },
  },
  {
    call_id: 'CALL-2026-003',
    agent_id: 'AGT-103',
    department: 'Technical',
    direction: 'Incoming',
    duration_sec: 342,
    dead_air_duration: 14.5,
    talk_to_listen_ratio: 0.85,
    subtext_sentiment: -0.32,
    sentiment_label: 'Negative',
    average_qa_score: 0.71,
    timestamp: '2026-11-26 12:10',
    summary: {
      transcript: 'API webhook timeout troubleshooting; extended silence while checking server logs before issuing patch.',
      segments: [
        { start: '00:00', end: '01:30', speaker: 'Customer', prob: '82.3%', label: 'Negative', caption: 'High frustration over repeated 504 webhook timeouts' },
        { start: '01:31', end: '03:40', speaker: 'Agent', prob: '54.0%', label: 'Neutral', caption: '14.5s dead air while inspecting production logs' },
        { start: '03:41', end: '05:42', speaker: 'Agent', prob: '79.5%', label: 'Positive', caption: 'Applied retry backoff fix and verified 200 OK' },
      ],
    },
  },
  {
    call_id: 'CALL-2026-004',
    agent_id: 'AGT-104',
    department: 'Billing',
    direction: 'Incoming',
    duration_sec: 148,
    dead_air_duration: 2.9,
    talk_to_listen_ratio: 1.05,
    subtext_sentiment: 0.84,
    sentiment_label: 'Positive',
    average_qa_score: 0.93,
    timestamp: '2026-11-26 14:05',
    summary: {
      transcript: 'Processed prorated refund immediately and sent confirmation receipt while on the line.',
      segments: [
        { start: '00:00', end: '00:45', speaker: 'Customer', prob: '61.0%', label: 'Neutral', caption: 'Requested seat downgrade before renewal cycle' },
        { start: '00:46', end: '02:28', speaker: 'Agent', prob: '95.2%', label: 'Positive', caption: 'Adjusted seat count and confirmed zero penalty' },
      ],
    },
  },
  {
    call_id: 'CALL-2026-005',
    agent_id: 'AGT-101',
    department: 'Customer Support',
    direction: 'Incoming',
    duration_sec: 210,
    dead_air_duration: 8.1,
    talk_to_listen_ratio: 1.22,
    subtext_sentiment: 0.18,
    sentiment_label: 'Neutral',
    average_qa_score: 0.79,
    timestamp: '2026-11-26 16:20',
    summary: {
      transcript: 'Password reset and 2FA device migration completed with mandatory security verification.',
      segments: [
        { start: '00:00', end: '01:50', speaker: 'Agent', prob: '74.0%', label: 'Neutral', caption: 'Walked through authenticator recovery code steps' },
        { start: '01:51', end: '03:30', speaker: 'Customer', prob: '81.2%', label: 'Positive', caption: 'Confirmed login access restored' },
      ],
    },
  },
  {
    call_id: 'CALL-2026-006',
    agent_id: 'AGT-102',
    department: 'Sales',
    direction: 'Outgoing',
    duration_sec: 295,
    dead_air_duration: 3.1,
    talk_to_listen_ratio: 1.12,
    subtext_sentiment: 0.91,
    sentiment_label: 'Positive',
    average_qa_score: 0.95,
    timestamp: '2026-11-26 18:10',
    summary: {
      transcript: 'Closed annual renewal upgrade with multi-seat expansion and zero objections.',
      segments: [
        { start: '00:00', end: '02:15', speaker: 'Agent', prob: '93.7%', label: 'Positive', caption: 'Reviewed Q4 usage ROI and volume discount' },
        { start: '02:16', end: '04:55', speaker: 'Customer', prob: '96.0%', label: 'Positive', caption: 'Approved 25-seat expansion order form' },
      ],
    },
  },
  {
    call_id: 'CALL-2026-007',
    agent_id: 'AGT-103',
    department: 'Technical',
    direction: 'Incoming',
    duration_sec: 410,
    dead_air_duration: 11.2,
    talk_to_listen_ratio: 0.92,
    subtext_sentiment: 0.41,
    sentiment_label: 'Positive',
    average_qa_score: 0.86,
    timestamp: '2026-11-27 09:05',
    summary: {
      transcript: 'SSO SAML metadata certificate rotation guided step-by-step with live login verification.',
      segments: [
        { start: '00:00', end: '02:10', speaker: 'Customer', prob: '68.0%', label: 'Neutral', caption: 'Reported Okta login loop after certificate expiry' },
        { start: '02:11', end: '04:50', speaker: 'Agent', prob: '87.4%', label: 'Positive', caption: 'Uploaded updated X.509 cert and tested assertion' },
        { start: '04:51', end: '06:50', speaker: 'Customer', prob: '91.8%', label: 'Positive', caption: 'Confirmed team SSO access working smoothly' },
      ],
    },
  },
  {
    call_id: 'CALL-2026-008',
    agent_id: 'AGT-104',
    department: 'Billing',
    direction: 'Outgoing',
    duration_sec: 162,
    dead_air_duration: 4.5,
    talk_to_listen_ratio: 1.31,
    subtext_sentiment: 0.22,
    sentiment_label: 'Neutral',
    average_qa_score: 0.82,
    timestamp: '2026-11-27 09:48',
    summary: {
      transcript: 'Proactive courtesy call regarding expired corporate card; updated payment method on file.',
      segments: [
        { start: '00:00', end: '01:15', speaker: 'Agent', prob: '84.5%', label: 'Positive', caption: 'Notified finance contact before grace period end' },
        { start: '01:16', end: '02:42', speaker: 'Customer', prob: '63.0%', label: 'Neutral', caption: 'Updated virtual card details via secure portal link' },
      ],
    },
  },
  {
    call_id: 'CALL-2026-009',
    agent_id: 'AGT-101',
    department: 'Customer Support',
    direction: 'Incoming',
    duration_sec: 278,
    dead_air_duration: 9.4,
    talk_to_listen_ratio: 0.78,
    subtext_sentiment: -0.45,
    sentiment_label: 'Negative',
    average_qa_score: 0.68,
    timestamp: '2026-11-27 10:22',
    summary: {
      transcript: 'Customer upset over delayed shipment tracking sync; agent escalated ticket to logistics supervisor.',
      segments: [
        { start: '00:00', end: '01:40', speaker: 'Customer', prob: '89.1%', label: 'Negative', caption: 'Frustrated by 48-hour delay in courier scan updates' },
        { start: '01:41', end: '03:20', speaker: 'Agent', prob: '62.0%', label: 'Neutral', caption: 'Checked warehouse dispatch manifest during hold' },
        { start: '03:21', end: '04:38', speaker: 'Agent', prob: '74.5%', label: 'Neutral', caption: 'Issued priority dispatch escalation & fee waiver' },
      ],
    },
  },
  {
    call_id: 'CALL-2026-010',
    agent_id: 'AGT-102',
    department: 'Sales',
    direction: 'Incoming',
    duration_sec: 325,
    dead_air_duration: 3.8,
    talk_to_listen_ratio: 1.18,
    subtext_sentiment: 0.87,
    sentiment_label: 'Positive',
    average_qa_score: 0.94,
    timestamp: '2026-11-27 11:15',
    summary: {
      transcript: 'Inbound demo inquiry from mid-market prospect; qualified 40 seats and booked live POC.',
      segments: [
        { start: '00:00', end: '01:55', speaker: 'Customer', prob: '85.0%', label: 'Positive', caption: 'Interested in real-time voice QA for support team' },
        { start: '01:56', end: '05:25', speaker: 'Agent', prob: '94.2%', label: 'Positive', caption: 'Demonstrated sentiment subtext & scheduled pilot' },
      ],
    },
  },
  {
    call_id: 'CALL-2026-011',
    agent_id: 'AGT-104',
    department: 'Billing',
    direction: 'Incoming',
    duration_sec: 195,
    dead_air_duration: 5.1,
    talk_to_listen_ratio: 0.98,
    subtext_sentiment: 0.56,
    sentiment_label: 'Positive',
    average_qa_score: 0.90,
    timestamp: '2026-11-27 12:05',
    summary: {
      transcript: 'Added GST tax identification number to historical invoices and regenerated PDF statements.',
      segments: [
        { start: '00:00', end: '01:10', speaker: 'Customer', prob: '71.0%', label: 'Neutral', caption: 'Requested tax-compliant invoice copy for Q3 audit' },
        { start: '01:11', end: '03:15', speaker: 'Agent', prob: '91.5%', label: 'Positive', caption: 'Updated tax profile and emailed revised PDFs' },
      ],
    },
  },
  {
    call_id: 'CALL-2026-012',
    agent_id: 'AGT-103',
    department: 'Technical',
    direction: 'Outgoing',
    duration_sec: 240,
    dead_air_duration: 6.2,
    talk_to_listen_ratio: 1.26,
    subtext_sentiment: 0.72,
    sentiment_label: 'Positive',
    average_qa_score: 0.88,
    timestamp: '2026-11-27 13:30',
    summary: {
      transcript: 'Follow-up verification confirming zero API rate-limit errors after burst quota increase.',
      segments: [
        { start: '00:00', end: '01:45', speaker: 'Agent', prob: '89.0%', label: 'Positive', caption: 'Reviewed 24-hour telemetry showing 99.98% success' },
        { start: '01:46', end: '04:00', speaker: 'Customer', prob: '88.4%', label: 'Positive', caption: 'Thanked team for rapid throughput adjustment' },
      ],
    },
  },
  {
    call_id: 'CALL-2026-013',
    agent_id: 'AGT-101',
    department: 'Customer Support',
    direction: 'Outgoing',
    duration_sec: 155,
    dead_air_duration: 3.4,
    talk_to_listen_ratio: 1.09,
    subtext_sentiment: 0.69,
    sentiment_label: 'Positive',
    average_qa_score: 0.91,
    timestamp: '2026-11-27 14:20',
    summary: {
      transcript: 'Post-resolution CSAT check-in; customer confirmed replacement hardware arrived intact.',
      segments: [
        { start: '00:00', end: '01:15', speaker: 'Agent', prob: '90.2%', label: 'Positive', caption: 'Checked device activation and onboarding status' },
        { start: '01:16', end: '02:35', speaker: 'Customer', prob: '87.6%', label: 'Positive', caption: 'Gave 5/5 satisfaction feedback' },
      ],
    },
  },
  {
    call_id: 'CALL-2026-014',
    agent_id: 'AGT-102',
    department: 'Sales',
    direction: 'Outgoing',
    duration_sec: 215,
    dead_air_duration: 7.5,
    talk_to_listen_ratio: 1.52,
    subtext_sentiment: -0.18,
    sentiment_label: 'Negative',
    average_qa_score: 0.74,
    timestamp: '2026-11-27 15:10',
    summary: {
      transcript: 'Cold outbound follow-up; prospect cited budget freeze until Q1 and declined immediate demo.',
      segments: [
        { start: '00:00', end: '01:25', speaker: 'Agent', prob: '78.0%', label: 'Neutral', caption: 'Introduced new AI call auditing module' },
        { start: '01:26', end: '03:35', speaker: 'Customer', prob: '76.4%', label: 'Negative', caption: 'Stated Q4 software spend is locked; revisit in Jan' },
      ],
    },
  },
  {
    call_id: 'CALL-2026-015',
    agent_id: 'AGT-104',
    department: 'Billing',
    direction: 'Incoming',
    duration_sec: 230,
    dead_air_duration: 4.9,
    talk_to_listen_ratio: 1.02,
    subtext_sentiment: 0.14,
    sentiment_label: 'Neutral',
    average_qa_score: 0.85,
    timestamp: '2026-11-27 16:00',
    summary: {
      transcript: 'Explained usage-based overage tiers for international SIP trunk minutes.',
      segments: [
        { start: '00:00', end: '02:00', speaker: 'Customer', prob: '66.0%', label: 'Neutral', caption: 'Queried itemized international call surcharges' },
        { start: '02:01', end: '03:50', speaker: 'Agent', prob: '86.5%', label: 'Positive', caption: 'Recommended regional bundle to cut rates by 30%' },
      ],
    },
  },
  {
    call_id: 'CALL-2026-016',
    agent_id: 'AGT-103',
    department: 'Technical',
    direction: 'Incoming',
    duration_sec: 380,
    dead_air_duration: 12.8,
    talk_to_listen_ratio: 0.88,
    subtext_sentiment: 0.35,
    sentiment_label: 'Positive',
    average_qa_score: 0.83,
    timestamp: '2026-11-27 16:45',
    summary: {
      transcript: 'Configured custom JSON webhook payload mapping for CRM ticket auto-creation.',
      segments: [
        { start: '00:00', end: '02:40', speaker: 'Customer', prob: '69.5%', label: 'Neutral', caption: 'Needed custom field mapping for Salesforce sync' },
        { start: '02:41', end: '06:20', speaker: 'Agent', prob: '85.0%', label: 'Positive', caption: 'Tested staging webhook and verified field parity' },
      ],
    },
  },
  {
    call_id: 'CALL-2026-017',
    agent_id: 'AGT-101',
    department: 'Customer Support',
    direction: 'Incoming',
    duration_sec: 172,
    dead_air_duration: 2.6,
    talk_to_listen_ratio: 1.14,
    subtext_sentiment: 0.88,
    sentiment_label: 'Positive',
    average_qa_score: 0.96,
    timestamp: '2026-11-27 17:30',
    summary: {
      transcript: 'Enabled role-based access permissions for 12 new quality assurance supervisors.',
      segments: [
        { start: '00:00', end: '01:05', speaker: 'Customer', prob: '82.0%', label: 'Positive', caption: 'Requested read-only audit role for regional leads' },
        { start: '01:06', end: '02:52', speaker: 'Agent', prob: '96.4%', label: 'Positive', caption: 'Assigned RBAC group and confirmed instant access' },
      ],
    },
  },
  {
    call_id: 'CALL-2026-018',
    agent_id: 'AGT-102',
    department: 'Sales',
    direction: 'Incoming',
    duration_sec: 310,
    dead_air_duration: 4.1,
    talk_to_listen_ratio: 1.21,
    subtext_sentiment: 0.81,
    sentiment_label: 'Positive',
    average_qa_score: 0.92,
    timestamp: '2026-11-27 18:15',
    summary: {
      transcript: 'Enterprise security compliance review; shared SOC2 Type II report and finalized MSA.',
      segments: [
        { start: '00:00', end: '02:20', speaker: 'Customer', prob: '79.0%', label: 'Positive', caption: 'Reviewed data retention & encryption-at-rest specs' },
        { start: '02:21', end: '05:10', speaker: 'Agent', prob: '93.1%', label: 'Positive', caption: 'Sent signed security addendum for legal sign-off' },
      ],
    },
  },
];

const TIMEFRAME_MULTIPLIER = { Day: 0.25, Week: 1, Month: 1, Quarter: 3, Year: 12 };

async function convertBlobToTrueWav(blob) {
  const arrayBuffer = await blob.arrayBuffer();
  const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
  const channelData = audioBuffer.getChannelData(0);
  const sampleRate = audioBuffer.sampleRate;
  const numSamples = channelData.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeString = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, channelData[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  await audioCtx.close();
  return new Blob([buffer], { type: 'audio/wav' });
}
function computeEmotionBreakdown(record) {
  const sent = Number(record?.subtext_sentiment ?? 0);
  const qa = Number(record?.average_qa_score ?? 0.85);
  const deadAir = Number(record?.dead_air_duration ?? 0);
  const text = (
    typeof record?.summary === 'string'
      ? record.summary
      : record?.summary?.transcript || ''
  ).toLowerCase();

  let happy = sent > 0.25 ? Math.round(45 + sent * 40) : Math.round(15 + Math.max(0, sent + 0.2) * 20);
  let excited =
    /upgrade|expansion|demo|pilot|5\/5|approved|smoothly|working/.test(text) || sent > 0.75
      ? Math.round(28 + qa * 25)
      : 10;
  let angry =
    sent < -0.1 || /frustrat|timeout|upset|504|delay|locked/.test(text)
      ? Math.round(42 + Math.abs(Math.min(0, sent)) * 55)
      : 6;
  let sad =
    deadAir > 9 || /sorry|unfortunately|expired|cancel|downgrade|issue/.test(text)
      ? Math.round(22 + Math.min(30, deadAir * 1.8))
      : 8;
  let emotional =
    Math.abs(sent) > 0.55 || deadAir > 8
      ? Math.round(25 + Math.abs(sent) * 30)
      : 14;

  const total = happy + sad + angry + emotional + excited || 1;
  const scores = {
    Happy: Math.round((happy / total) * 100),
    Sad: Math.round((sad / total) * 100),
    Angry: Math.round((angry / total) * 100),
    Emotional: Math.round((emotional / total) * 100),
    Excited: Math.round((excited / total) * 100),
  };

  const dominant = Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0];
  return { scores, dominant };
}
export default function App() {
  const [activeNav, setActiveNav] = useState('Dashboard');
  const [activeSubTab, setActiveSubTab] = useState('Voice Overview');
  const [timeframe, setTimeframe] = useState('Month');
  const [department, setDepartment] = useState('All');
  const [agentFilter, setAgentFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(false);

  const [records, setRecords] = useState(SAMPLE_RECORDS);
  const [loading, setLoading] = useState(false);
  const [isPreviewData, setIsPreviewData] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState('');
  const [selectedCall, setSelectedCall] = useState(null);
  const [emotionInspectCall, setEmotionInspectCall] = useState(null);
  const [statusBanner, setStatusBanner] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('live');
  const [formAgent, setFormAgent] = useState('AGT-104');
  const [formDept, setFormDept] = useState('Customer Support');
  const [selectedFile, setSelectedFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState('');
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);

  const extractRecordsFromPayload = (payload) => {
    if (!payload) return [];
    if (Array.isArray(payload)) return payload;
    if (typeof payload === 'object') {
      for (const val of Object.values(payload)) {
        if (Array.isArray(val) && val.length > 0 && typeof val[0] === 'object') return val;
      }
      for (const val of Object.values(payload)) {
        if (val && typeof val === 'object') {
          const nested = extractRecordsFromPayload(val);
          if (nested.length > 0) return nested;
        }
      }
    }
    return [];
  };

  const loadDashboard = async (dept = department) => {
      setLoading(true);
      try {
        const data = await fetchVoiceAnalytics({ department: dept, limit: 100 });
        const rawRows = extractRecordsFromPayload(data);
        const liveRows = rawRows.map((r, i) => {
          const rawQa = Number(r.average_qa_score ?? r.averageQaScore ?? r.qa_score ?? 85);
          const normalizedQa = rawQa > 1 ? rawQa / 100 : rawQa;

          const deadAirSec =
            r.dead_air_duration !== undefined
              ? Number(r.dead_air_duration)
              : r.dead_air_ms !== undefined
                ? Number((Number(r.dead_air_ms) / 1000).toFixed(1))
                : 0;

          const durationSec =
            r.duration_sec !== undefined
              ? Number(r.duration_sec)
              : r.duration_ms !== undefined
                ? Math.round(Number(r.duration_ms) / 1000)
                : 180;

          const rawSent = r.subtext_sentiment ?? r.subtextSentiment;
          const normalizedSent =
            rawSent !== undefined
              ? Number(rawSent)
              : r.overall_sentiment_score !== undefined
                ? Number(((Number(r.overall_sentiment_score) - 50) / 50).toFixed(2))
                : 0.5;

          const rawLabel = r.sentiment_label || r.overall_sentiment_label || '';
          const normalizedLabel = rawLabel
            ? rawLabel.charAt(0).toUpperCase() + rawLabel.slice(1).toLowerCase()
            : normalizedSent > 0.25
              ? 'Positive'
              : normalizedSent < -0.1
                ? 'Negative'
                : 'Neutral';

          const normalizedDirection =
            (r.direction || '').toLowerCase() === 'outbound' ||
            (r.direction || '').toLowerCase() === 'outgoing'
              ? 'Outgoing'
              : 'Incoming';

          const normalizedSummary =
            r.summary && typeof r.summary === 'object'
              ? r.summary
              : {
                  transcript:
                    typeof r.summary === 'string'
                      ? r.summary
                      : r.subtext_insight || 'Analyzed via voice_analyser_v3',
                  segments: [
                    {
                      start: '00:00',
                      end: `00:${String(Math.min(59, durationSec)).padStart(2, '0')}`,
                      speaker: 'Customer',
                      prob: `${Math.round(normalizedQa * 100)}%`,
                      label: normalizedLabel,
                      caption: `${r.topic || 'Call Topic'}: ${r.subtext_insight || r.summary || 'Completed'}`,
                    },
                  ],
                };

          return {
            ...r,
            call_id: r.call_id || r.callId || r.id || r._id || `CALL-DB-${i + 1}`,
            agent_id: r.agent_id || r.agentId || 'AGT-101',
            department: r.department || 'Customer Support',
            direction: normalizedDirection,
            duration_sec: durationSec,
            dead_air_duration: deadAirSec,
            talk_to_listen_ratio: Number(
              r.talk_to_listen_ratio ?? (r.talk_ratio_pct !== undefined ? r.talk_ratio_pct / 100 : 1.0)
            ),
            average_qa_score: normalizedQa,
            subtext_sentiment: normalizedSent,
            sentiment_label: normalizedLabel,
            summary: normalizedSummary,
          };
        });

      const baseline =
        dept === 'All' ? SAMPLE_RECORDS : SAMPLE_RECORDS.filter((r) => r.department === dept);

      const validLiveRows = liveRows.filter(
        (r) => r && (r.call_id || r.callId || r.qa_score !== undefined || r.summary)
      );

      if (validLiveRows.length > 0) {
        setRecords((prev) => {
          const sessionCalls = prev.filter(
            (p) => String(p.call_id).includes('LIVE') || String(p.call_id).includes('UPL')
          );
          const combined = [...sessionCalls, ...validLiveRows, ...baseline];
          const seen = new Set();
          return combined.filter((item) => {
            if (seen.has(item.call_id)) return false;
            seen.add(item.call_id);
            return true;
          });
        });
        setIsPreviewData(false);
      } else {
        setRecords((prev) => {
          const sessionCalls = prev.filter(
            (p) => String(p.call_id).includes('LIVE') || String(p.call_id).includes('UPL')
          );
          return [...sessionCalls, ...baseline];
        });
        setIsPreviewData(true);
      }
    } catch {
      const filtered = dept === 'All' ? SAMPLE_RECORDS : SAMPLE_RECORDS.filter((r) => r.department === dept);
      setRecords((prev) => {
        const sessionCalls = prev.filter((p) => String(p.call_id).includes('LIVE') || String(p.call_id).includes('UPL'));
        return [...sessionCalls, ...filtered];
      });
      setIsPreviewData(true);
    } finally {
      setLastRefreshed(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard(department);
  }, [department]);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(() => loadDashboard(department), 15000);
    return () => clearInterval(id);
  }, [autoRefresh, department]);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (agentFilter !== 'All' && r.agent_id !== agentFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        (r.call_id || '').toLowerCase().includes(q) ||
        (r.agent_id || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q)
      );
    });
  }, [records, agentFilter, searchQuery]);

  const kpis = useMemo(() => {
    const mult = TIMEFRAME_MULTIPLIER[timeframe] || 1;
    const total = filteredRecords.length * mult;
    const incoming = filteredRecords.filter((r) => (r.direction || 'Incoming') === 'Incoming').length * mult;
    const outgoing = total - incoming;
    const totalDurationSec = filteredRecords.reduce((s, r) => s + Number(r.duration_sec ?? 180), 0) * mult;
    const totalDeadAir = filteredRecords.reduce((s, r) => s + Number(r.dead_air_duration ?? 0), 0) * mult;
    const avgQa = filteredRecords.length
      ? Math.round((filteredRecords.reduce((s, r) => s + Number(r.average_qa_score ?? 0.82), 0) / filteredRecords.length) * 100)
      : 0;
    const avgSentiment = filteredRecords.length
      ? (filteredRecords.reduce((s, r) => s + Number(r.subtext_sentiment ?? 0), 0) / filteredRecords.length).toFixed(2)
      : '0.00';

    const formatMMSS = (sec) => {
      const m = Math.floor(sec / 60);
      const s = Math.round(sec % 60);
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };

    return {
      total,
      incoming,
      outgoing,
      totalHours: `${(totalDurationSec / 3600).toFixed(1)}h`,
      deadAirFormatted: formatMMSS(totalDeadAir),
      spokenFormatted: formatMMSS(Math.max(0, totalDurationSec - totalDeadAir)),
      avgQa,
      avgSentiment,
    };
  }, [filteredRecords, timeframe]);

  const sentimentCounts = useMemo(() => {
    let pos = 0,
      neu = 0,
      neg = 0;
    filteredRecords.forEach((r) => {
      const label = r.sentiment_label;
      const score = Number(r.subtext_sentiment ?? 0);
      if (label === 'Positive' || (!label && score > 0.25)) pos++;
      else if (label === 'Negative' || (!label && score < -0.1)) neg++;
      else neu++;
    });
    const total = pos + neu + neg || 1;
    return {
      pos,
      neu,
      neg,
      posPct: Number(((pos / total) * 100).toFixed(1)),
      neuPct: Number(((neu / total) * 100).toFixed(1)),
      negPct: Number(((neg / total) * 100).toFixed(1)),
    };
  }, [filteredRecords]);

  const agentLeaderboard = useMemo(() => {
    const map = {};
    records.forEach((r) => {
      const id = r.agent_id || 'Unknown';
      if (!map[id]) {
        map[id] = { agent_id: id, department: r.department || 'General', calls: 0, qaSum: 0, deadAirSum: 0, sentSum: 0 };
      }
      map[id].calls += 1;
      map[id].qaSum += Number(r.average_qa_score ?? 0.8);
      map[id].deadAirSum += Number(r.dead_air_duration ?? 0);
      map[id].sentSum += Number(r.subtext_sentiment ?? 0);
    });
    return Object.values(map).map((a) => ({
      ...a,
      avgQa: Math.round((a.qaSum / a.calls) * 100),
      avgDeadAir: (a.deadAirSum / a.calls).toFixed(1),
      avgSentiment: (a.sentSum / a.calls).toFixed(2),
    }));
  }, [records]);

  const hourlyLoadOption = useMemo(
    () => ({
      tooltip: { trigger: 'axis' },
      legend: { data: ['Clarity (%)', 'Session Volume'], right: 10, top: 0, textStyle: { color: '#475569' } },
      grid: { left: 42, right: 24, bottom: 28, top: 34 },
      xAxis: {
        type: 'category',
        data: ['09:00', '10:30', '12:00', '14:00', '16:00', '18:00'],
        axisLine: { lineStyle: { color: '#cbd5e1' } },
        axisLabel: { color: '#64748b', fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 100,
        axisLabel: { color: '#64748b', fontSize: 11 },
        splitLine: { lineStyle: { color: '#f1f5f9' } },
      },
      series: [
        {
          name: 'Clarity (%)',
          type: 'line',
          symbol: 'circle',
          symbolSize: 8,
          data: filteredRecords.slice(0, 6).map((r) => Math.round((r.average_qa_score ?? 0.8) * 100)),
          itemStyle: { color: '#10b981' },
          lineStyle: { width: 2.5, color: '#10b981' },
        },
        {
          name: 'Session Volume',
          type: 'line',
          symbol: 'circle',
          symbolSize: 7,
          data: [18, 29, 22, 34, 26, 31],
          itemStyle: { color: '#2563eb' },
          lineStyle: { width: 2, color: '#2563eb' },
        },
      ],
    }),
    [filteredRecords]
  );

  const sentimentTrendOption = useMemo(
    () => ({
      tooltip: { trigger: 'axis' },
      legend: {
        data: ['Positive', 'Neutral', 'Negative'],
        bottom: 0,
        icon: 'circle',
        textStyle: { color: '#475569', fontSize: 11 },
      },
      grid: { left: 42, right: 18, bottom: 36, top: 20 },
      xAxis: {
        type: 'category',
        data: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        axisLine: { lineStyle: { color: '#cbd5e1' } },
        axisLabel: { color: '#64748b', fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 100,
        axisLabel: { formatter: '{value}%', color: '#64748b', fontSize: 11 },
        splitLine: { lineStyle: { color: '#f1f5f9' } },
      },
      series: [
        {
          name: 'Positive',
          type: 'line',
          data: [42, 48, 52, 46, 64, sentimentCounts.posPct || 67],
          itemStyle: { color: '#16a34a' },
          lineStyle: { width: 2.5 },
        },
        {
          name: 'Neutral',
          type: 'line',
          data: [35, 30, 28, 38, 26, sentimentCounts.neuPct || 20],
          itemStyle: { color: '#f59e0b' },
          lineStyle: { width: 2.5 },
        },
        {
          name: 'Negative',
          type: 'line',
          data: [23, 22, 20, 16, 10, sentimentCounts.negPct || 13],
          itemStyle: { color: '#dc2626' },
          lineStyle: { width: 2.5 },
        },
      ],
    }),
    [sentimentCounts]
  );

  const makeDonutOption = (pos, neu, neg) => ({
    tooltip: { trigger: 'item', formatter: '{b}: {c}%' },
    legend: {
      bottom: 0,
      icon: 'circle',
      itemWidth: 8,
      itemHeight: 8,
      textStyle: { color: '#475569', fontSize: 11 },
    },
    series: [
      {
        type: 'pie',
        radius: ['52%', '76%'],
        center: ['50%', '44%'],
        label: { show: false },
        data: [
          { value: pos, name: 'Positive', itemStyle: { color: '#16a34a' } },
          { value: neu, name: 'Neutral', itemStyle: { color: '#fbbf24' } },
          { value: neg, name: 'Negative', itemStyle: { color: '#dc2626' } },
        ],
      },
    ],
  });

  const agentDonutOption = useMemo(
    () => makeDonutOption(sentimentCounts.posPct, sentimentCounts.neuPct, sentimentCounts.negPct),
    [sentimentCounts]
  );

  const customerDonutOption = useMemo(() => makeDonutOption(61.5, 24.5, 14.0), []);

  const deptGroupedBarOption = useMemo(() => {
    const depts = ['Customer Support', 'Sales', 'Billing', 'Technical'];
    const qaScores = depts.map((d) => {
      const rows = records.filter((r) => r.department === d);
      if (!rows.length) return 0;
      return Math.round((rows.reduce((s, r) => s + (r.average_qa_score ?? 0), 0) / rows.length) * 100);
    });
    const deadAirAvg = depts.map((d) => {
      const rows = records.filter((r) => r.department === d);
      if (!rows.length) return 0;
      return Number((rows.reduce((s, r) => s + (r.dead_air_duration ?? 0), 0) / rows.length).toFixed(1));
    });

    return {
      tooltip: { trigger: 'axis' },
      legend: { data: ['Avg Clarity (%)', 'Avg Silence (s)'], right: 10, top: 0, textStyle: { color: '#475569' } },
      grid: { left: 42, right: 20, bottom: 28, top: 34 },
      xAxis: { type: 'category', data: depts, axisLabel: { color: '#64748b', fontSize: 11 } },
      yAxis: { type: 'value', axisLabel: { color: '#64748b', fontSize: 11 }, splitLine: { lineStyle: { color: '#f1f5f9' } } },
      series: [
        { name: 'Avg Clarity (%)', type: 'bar', barMaxWidth: 26, data: qaScores, itemStyle: { color: '#2563eb', borderRadius: [3, 3, 0, 0] } },
        { name: 'Avg Silence (s)', type: 'bar', barMaxWidth: 26, data: deadAirAvg, itemStyle: { color: '#f87171', borderRadius: [3, 3, 0, 0] } },
      ],
    };
  }, [records]);

  const startRecording = async () => {
    try {
      setRecordedBlob(null);
      setRecordedAudioUrl('');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        const rawBlob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        try {
          const wavBlob = await convertBlobToTrueWav(rawBlob);
          setRecordedBlob(wavBlob);
          setRecordedAudioUrl(URL.createObjectURL(wavBlob));
        } catch {
          setRecordedBlob(rawBlob);
          setRecordedAudioUrl(URL.createObjectURL(rawBlob));
        }
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordSeconds(0);
      timerRef.current = setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    } catch {
      alert('Microphone access denied or unavailable.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(timerRef.current);
    }
  };

  const handleAnalyzeSubmit = async (e) => {
    e.preventDefault();
    const targetBlob = modalMode === 'live' ? recordedBlob : selectedFile;
    if (!targetBlob) return;

    setSubmitting(true);
    try {
      const audioBase64 = await blobToBase64(targetBlob);
      const callId = `CALL-2026-${modalMode === 'live' ? 'LIVE' : 'UPL'}-${Math.floor(100 + Math.random() * 900)}`;
      const apiResp = await analyzeAudioCall({
        callId,
        agentId: formAgent,
        department: formDept,
        audioBase64,
        audioFormat: 'wav',
      });

    const isAsyncQueued = Boolean(apiResp?.request_id && !apiResp?.dashboard_analytics);

      const newRecord = {
        call_id: callId,
        agent_id: formAgent,
        department: formDept,
        direction: 'Incoming',
        duration_sec: apiResp?.duration_sec || Math.max(5, recordSeconds || 12),
        dead_air_duration: apiResp?.dead_air_duration ?? 1.2,
        talk_to_listen_ratio: apiResp?.talk_to_listen_ratio ?? 1.1,
        subtext_sentiment: apiResp?.subtext_sentiment ?? 0.72,
        sentiment_label: apiResp?.sentiment_label || 'Positive',
        average_qa_score: apiResp?.average_qa_score ?? 0.88,
        timestamp: new Date().toLocaleString(),
        summary: apiResp?.summary || {
          transcript: isAsyncQueued
            ? `Queued in voice_analyser_v3 (request_id: ${apiResp.request_id}). Audio sent for multilingual diarization & subtext QA.`
            : `Analyzed ${modalMode === 'live' ? 'live microphone' : 'uploaded .WAV'} recording for ${formAgent} (${formDept}).`,
          segments: [
            {
              start: '00:00',
              end: `00:${String(Math.max(5, recordSeconds || 12)).padStart(2, '0')}`,
              speaker: 'Agent',
              prob: '91.0%',
              label: 'Positive',
              caption: isAsyncQueued
                ? `Job ID: ${apiResp.request_id} — processing in voice_analyser_v3`
                : 'Audio processed via voice_analyser_v3 workflow',
            },
          ],
        },
      };

      setRecords((prev) => [newRecord, ...prev]);
      setSelectedCall(newRecord);
      setActiveNav('Session Logs');
      setModalOpen(false);
      setSelectedFile(null);
      setRecordedBlob(null);
      setStatusBanner(
        isAsyncQueued
          ? `Submitted ${callId} to voice_analyser_v3 (request_id: ${apiResp.request_id}) — inspect in Session Logs.`
          : `Saved & analyzed ${callId} via voice_analyser_v3 — inspect details in the drawer or Session Logs.`
      );
      await loadDashboard(department);
    } catch (err) {
      alert(`Workflow execution failed: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const sidebarItems = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Live Capture', icon: PhoneCall },
    { name: 'Session Logs', icon: History },
    { name: 'Emotion Lab', icon: AudioWaveform },
    { name: 'Speakers', icon: Users },
    { name: 'Analytics', icon: BarChart3 },
  ];

  const renderCallLogsTable = () => (
    <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Analyzed Session Logs & Sentiment Labels</h2>
          <p className="text-xs text-slate-500">Click any row to inspect diarized transcript segments and QA scores</p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search session ID or speaker..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      <div className="overflow-x-auto border border-slate-200 rounded-lg">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
            <tr>
              <th className="py-2.5 px-3">Session ID</th>
              <th className="py-2.5 px-3">Speaker</th>
              <th className="py-2.5 px-3">Category</th>
              <th className="py-2.5 px-3">Silence</th>
              <th className="py-2.5 px-3">Clarity Score</th>
              <th className="py-2.5 px-3">Sentiment Label</th>
              <th className="py-2.5 px-3">Transcript Excerpt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filteredRecords.map((row, idx) => {
              const label =
                row.sentiment_label ||
                ((row.subtext_sentiment ?? 0) > 0.25
                  ? 'Positive'
                  : (row.subtext_sentiment ?? 0) < -0.1
                  ? 'Negative'
                  : 'Neutral');
              const badgeStyle =
                label === 'Positive'
                  ? 'bg-emerald-600 text-white'
                  : label === 'Negative'
                  ? 'bg-rose-600 text-white'
                  : 'bg-amber-400 text-slate-900';

              return (
                <tr
                  key={row.call_id || idx}
                  onClick={() => setSelectedCall(row)}
                  className="odd:bg-white even:bg-blue-50/40 hover:bg-blue-100/50 cursor-pointer transition"
                >
                  <td className="py-2.5 px-3 font-mono font-semibold text-blue-700">{row.call_id}</td>
                  <td className="py-2.5 px-3 font-medium">{row.agent_id}</td>
                  <td className="py-2.5 px-3">{row.department}</td>
                  <td className="py-2.5 px-3">{row.dead_air_duration ?? 0}s</td>
                  <td className="py-2.5 px-3 font-bold text-slate-900">
                    {Math.round((row.average_qa_score ?? 0) * 100)}%
                  </td>
                  <td className={`py-2.5 px-3 font-bold text-center ${badgeStyle}`}>{label}</td>
                  <td className="py-2.5 px-3 text-slate-600 max-w-xs truncate">
                    {typeof row.summary === 'string'
                      ? row.summary
                      : row.summary?.transcript || 'Click to view full analysis'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );

  const renderAgentBreakdown = () => (
    <section className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
        <h2 className="text-base font-bold text-slate-900 mb-1">Speaker Clarity & Pacing Leaderboard</h2>
        <p className="text-xs text-slate-500 mb-4">Click any speaker card or row to filter all dashboard metrics for that speaker</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {agentLeaderboard.map((ag) => (
            <div
              key={ag.agent_id}
              onClick={() => {
                setAgentFilter(ag.agent_id);
                setActiveNav('Dashboard');
                setActiveSubTab('Voice Overview');
              }}
              className="border border-slate-200 hover:border-blue-500 rounded-xl p-4 cursor-pointer transition bg-slate-50/50 hover:bg-blue-50/30"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono font-bold text-blue-700 text-sm">{ag.agent_id}</span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                  {ag.avgQa}% Clarity
                </span>
              </div>
              <div className="text-xs text-slate-500 mb-3">{ag.department} • {ag.calls} Sessions</div>
              <div className="flex justify-between text-xs border-t border-slate-200 pt-2">
                <span>Avg Silence: <b>{ag.avgDeadAir}s</b></span>
                <span>Sentiment: <b>{ag.avgSentiment}</b></span>
              </div>
            </div>
          ))}
        </div>
      </div>
      {renderCallLogsTable()}
    </section>
  );
  const renderEmotionLab = () => {
    const activeRec = emotionInspectCall || filteredRecords[0] || records[0];
    if (!activeRec) {
      return <div className="p-6 bg-white rounded-xl border border-slate-200 text-sm">No conversation records available.</div>;
    }
    const { scores, dominant } = computeEmotionBreakdown(activeRec);

    const emotionMeta = [
      { name: 'Happy', color: 'bg-emerald-500', badge: 'bg-emerald-100 text-emerald-800' },
      { name: 'Excited', color: 'bg-amber-400', badge: 'bg-amber-100 text-amber-800' },
      { name: 'Emotional', color: 'bg-purple-500', badge: 'bg-purple-100 text-purple-800' },
      { name: 'Sad', color: 'bg-blue-500', badge: 'bg-blue-100 text-blue-800' },
      { name: 'Angry', color: 'bg-rose-600', badge: 'bg-rose-100 text-rose-800' },
    ];

    const transcriptText =
      typeof activeRec?.summary === 'string'
        ? activeRec.summary
        : activeRec?.summary?.transcript || 'No transcript available.';

    const segments = Array.isArray(activeRec?.summary?.segments) ? activeRec.summary.segments : [];

    return (
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Conversation Excerpts</h2>
            <p className="text-xs text-slate-500">Click any recording to inspect full transcript & emotional weights</p>
          </div>

          <div className="space-y-2.5 max-h-[620px] overflow-y-auto pr-1">
            {filteredRecords.map((rec, idx) => {
              const { dominant: rowEmotion } = computeEmotionBreakdown(rec);
              const isSelected = activeRec?.call_id === rec.call_id;
              const excerpt =
                typeof rec.summary === 'string'
                  ? rec.summary
                  : rec.summary?.transcript || 'Click to inspect transcript';

              return (
                <div
                  key={rec.call_id || idx}
                  onClick={() => setEmotionInspectCall(rec)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/60 shadow-2xs'
                      : 'border-slate-200 bg-slate-50/40 hover:border-blue-400 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono text-xs font-bold text-blue-700">{rec.call_id}</span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-800">
                      Dominant: {rowEmotion}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 line-clamp-2 leading-relaxed">{excerpt}</p>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2">
                    <span>{rec.department}</span>
                    <span>{rec.duration_sec ?? 0}s</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
            <div>
              <h3 className="text-lg font-bold font-mono text-slate-900">{activeRec?.call_id}</h3>
              <p className="text-xs text-slate-500">
                Speaker ID: {activeRec?.agent_id} • Category: {activeRec?.department}
              </p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-600 text-white">
              Primary Tone: {dominant}
            </span>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Emotional State Calculation
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {emotionMeta.map((em) => {
                const pct = scores[em.name] ?? 0;
                return (
                  <div key={em.name} className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                      <span className={`px-2 py-0.5 rounded-md ${em.badge}`}>{em.name}</span>
                      <span className="text-slate-900">{pct}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div style={{ width: `${pct}%` }} className={`h-full ${em.color} rounded-full`} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Full Excerpt</h4>
            <p className="text-sm text-slate-800 leading-relaxed">{transcriptText}</p>
          </div>

          {segments.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Segment-Level Emotion Timeline
              </h4>
              <div className="space-y-2">
                {segments.map((seg, i) => {
                  const segTone =
                    seg.label === 'Negative'
                      ? 'Angry / Sad'
                      : seg.label === 'Positive'
                        ? 'Happy / Excited'
                        : 'Emotional / Calm';
                  return (
                    <div
                      key={i}
                      className="flex items-start justify-between gap-3 p-3 rounded-lg border border-slate-200 bg-white text-xs"
                    >
                      <div>
                        <span className="font-mono text-slate-400 mr-2">
                          [{seg.start}–{seg.end}]
                        </span>
                        <span className="font-bold text-slate-800 mr-2">{seg.speaker}:</span>
                        <span className="text-slate-700">{seg.caption}</span>
                      </div>
                      <span className="shrink-0 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
                        {segTone}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>
    );
  };
  return (
    <div className="min-h-screen flex bg-[#f4f6f9] text-slate-800">
      <aside className="w-20 lg:w-24 bg-[#1f263e] text-slate-300 flex flex-col items-center py-4 shrink-0 select-none">
        <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold shadow-md mb-6">
          <AudioWaveform className="w-6 h-6" />
        </div>

        <nav className="flex-1 w-full space-y-2 px-1.5">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.name;
            return (
              <button
                key={item.name}
                onClick={() => {
                  setActiveNav(item.name);
                  if (item.name === 'Live Capture') {
                    setModalMode('live');
                    setModalOpen(true);
                  }
                }}
                className={`w-full py-2.5 px-1 rounded-lg flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
                  active
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="truncate max-w-full">{item.name}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold text-slate-900">Assisto Voice Intelligence</h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-medium">
              {isPreviewData ? 'Preview Dataset (assisto.call_records)' : `Live MongoDB (${records.length} sessions)`}
            </span>
            <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-semibold">
              View: {activeNav}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-slate-500 hidden sm:inline">
              Refreshed at {lastRefreshed || 'just now'}
            </span>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg">
              {autoRefresh && <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />}
              <span>Auto Refresh</span>
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="accent-blue-600 w-3.5 h-3.5"
              />
            </label>

            <button
              onClick={() => loadDashboard(department)}
              className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition"
              title="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
            </button>

            <button
              onClick={() => {
                setModalMode('live');
                setModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs transition"
            >
              <Mic className="w-3.5 h-3.5" />
              Live Voice Capture
            </button>

            <button
              onClick={() => {
                setModalMode('upload');
                setModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload .WAV
            </button>
          </div>
        </header>

        
          <div className="bg-white border-b border-slate-200 px-6 py-2.5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-6">
              {['Voice Overview', 'Speaker Breakdown', 'Emotion & Transcript'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => {
                    setActiveSubTab(tab);
                    setActiveNav(
                      tab === 'Speaker Breakdown'
                        ? 'Speakers'
                        : tab === 'Emotion & Transcript'
                          ? 'Emotion Lab'
                          : 'Dashboard'
                    );
                  }}
                  className={`pb-2 -mb-2.5 text-sm font-semibold border-b-2 transition ${
                    activeSubTab === tab
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
              {['Day', 'Week', 'Month', 'Quarter', 'Year'].map((tf) => (
                <button
                  key={tf}
                  onClick={() => setTimeframe(tf)}
                  className={`px-2.5 py-1 rounded-md font-medium transition ${
                    timeframe === tf ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-500 font-medium">Category</span>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-700 font-medium focus:outline-none focus:border-blue-500"
              >
                <option value="All">All</option>
                <option value="Customer Support">Customer Support</option>
                <option value="Sales">Sales</option>
                <option value="Billing">Billing</option>
                <option value="Technical">Technical</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-500 font-medium">Speaker</span>
              <select
                value={agentFilter}
                onChange={(e) => setAgentFilter(e.target.value)}
                className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-700 font-medium focus:outline-none focus:border-blue-500"
              >
                <option value="All">All</option>
                <option value="AGT-101">AGT-101</option>
                <option value="AGT-102">AGT-102</option>
                <option value="AGT-103">AGT-103</option>
                <option value="AGT-104">AGT-104</option>
              </select>
            </div>
          </div>
        </div>

        {statusBanner && (
          <div className="bg-emerald-50 border-b border-emerald-200 px-6 py-2.5 flex items-center justify-between text-xs text-emerald-900">
            <div className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{statusBanner}</span>
            </div>
            <button onClick={() => setStatusBanner(null)} className="text-emerald-700 hover:text-emerald-950 font-bold">
              Dismiss
            </button>
          </div>
        )}

        <main className="p-6 max-w-[1440px] w-full mx-auto space-y-5">
          {activeNav === 'Session Logs' ? (
            renderCallLogsTable()
          ) : activeNav === 'Emotion Lab' || activeSubTab === 'Emotion & Transcript' ? (
          renderEmotionLab()
          ) : activeNav === 'Speakers' || activeSubTab === 'Speaker Breakdown' ? (
          renderAgentBreakdown()
          ) : activeNav === 'Analytics' ? (
            <>
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
                  <h2 className="text-sm font-bold text-slate-800 mb-1">Primary Speaker Sentiment</h2>
                  <EChartBox option={agentDonutOption} height="240px" />
                </div>
                <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
                  <h2 className="text-sm font-bold text-slate-800 mb-1">Secondary Participant Sentiment</h2>
                  <EChartBox option={customerDonutOption} height="240px" />
                </div>
                <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
                  <h2 className="text-sm font-bold text-slate-800 mb-1">Sentiment Probability Trend</h2>
                  <EChartBox option={sentimentTrendOption} height="240px" />
                </div>
              </section>
              <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
                  <h2 className="text-sm font-bold text-slate-800 mb-2">Session Load & Clarity Score Trend</h2>
                  <EChartBox option={hourlyLoadOption} height="250px" />
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
                  <h2 className="text-sm font-bold text-slate-800 mb-2">Category Clarity vs. Silence Stats</h2>
                  <EChartBox option={deptGroupedBarOption} height="250px" />
                </div>
              </section>
            </>
          ) : (
            <>
              <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
             <ZohoKpiCard
               title="Live Recordings"
               primaryValue={kpis.incoming}
               primaryLabel="SESSIONS"
               secondaryValue={kpis.totalHours}
               secondaryLabel="HOURS"
               badgeColor="bg-emerald-500"
               barColor="bg-emerald-500"
              barPercent={Math.round((kpis.incoming / (kpis.total || 1)) * 100)}
               icon={<PhoneIncoming className="w-5 h-5 text-white" />}
              />
              <ZohoKpiCard
               title="Uploaded Audio"
               primaryValue={kpis.outgoing}
               primaryLabel="FILES"
               secondaryValue={`${kpis.avgQa}%`}
               secondaryLabel="AVG CLARITY"
               badgeColor="bg-blue-500"
               barColor="bg-blue-500"
               barPercent={kpis.avgQa}
               icon={<PhoneOutgoing className="w-5 h-5 text-white" />}
              />
              <ZohoKpiCard
               title="Silence & Pacing"
               primaryValue={kpis.deadAirFormatted}
               primaryLabel="SILENCE (MM:SS)"
               secondaryValue={kpis.spokenFormatted}
               secondaryLabel="SPOKEN (MM:SS)"
               badgeColor="bg-rose-400"
               barColor="bg-rose-400"
               barPercent={28}
               icon={<Clock className="w-5 h-5 text-white" />}
              />
              <ZohoKpiCard
               title="Analyzed Sessions"
               primaryValue={kpis.total}
               primaryLabel="RECORDINGS"
               secondaryValue={kpis.avgSentiment}
               secondaryLabel="POLARITY"
               badgeColor="bg-amber-500"
               barColor="bg-amber-500"
               barPercent={76}
               icon={<FileAudio className="w-5 h-5 text-white" />}
              />
              <ZohoKpiCard
                title="Speaker Profiles"
               primaryValue="4"
               primaryLabel="ACTIVE"
               secondaryValue="1"
               secondaryLabel="ARCHIVED"
               badgeColor="bg-indigo-600"
               barColor="bg-emerald-500"
               barPercent={80}
               icon={<Users className="w-5 h-5 text-white" />}
              />
              </section>

              <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-bold text-slate-800">Sessions by Sentiment Distribution</h2>
                    <div className="flex items-center gap-3 text-xs text-slate-600">
                      <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" /> Positive</span>
                      <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" /> Neutral</span>
                      <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-xs bg-rose-600 inline-block" /> Negative</span>
                    </div>
                  </div>
                  <div className="w-full h-8 rounded-md overflow-hidden flex text-xs font-bold text-white">
                    <div style={{ width: `${Math.max(10, sentimentCounts.posPct)}%` }} className="bg-emerald-600 flex items-center justify-center">
                      {sentimentCounts.posPct}%
                    </div>
                    <div style={{ width: `${Math.max(10, sentimentCounts.neuPct)}%` }} className="bg-amber-500 flex items-center justify-center">
                      {sentimentCounts.neuPct}%
                    </div>
                    <div style={{ width: `${Math.max(10, sentimentCounts.negPct)}%` }} className="bg-rose-600 flex items-center justify-center">
                      {sentimentCounts.negPct}%
                    </div>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400 mt-1.5">
                    <span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-bold text-slate-800">Vocal Clarity & Benchmark Attainment</h2>
                    <div className="flex items-center gap-3 text-xs text-slate-600">
                      <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-xs bg-blue-600 inline-block" /> High Clarity (&ge;80%)</span>
                      <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-xs bg-slate-500 inline-block" /> Review Flagged</span>
                    </div>
                  </div>
                  <div className="w-full h-8 rounded-md overflow-hidden flex text-xs font-bold text-white">
                    <div style={{ width: `${kpis.avgQa}%` }} className="bg-blue-600 flex items-center justify-center">
                      {kpis.avgQa}%
                    </div>
                    <div style={{ width: `${100 - kpis.avgQa}%` }} className="bg-slate-500 flex items-center justify-center">
                      {100 - kpis.avgQa}%
                    </div>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400 mt-1.5">
                    <span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span>
                  </div>
                </div>
              </section>

              <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
                  <h2 className="text-sm font-bold text-slate-800 mb-1">Primary Speaker Sentiment</h2>
                  <EChartBox option={agentDonutOption} height="230px" />
                </div>
                <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
                  <h2 className="text-sm font-bold text-slate-800 mb-1">Secondary Participant Sentiment</h2>
                  <EChartBox option={customerDonutOption} height="230px" />
                </div>
                <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
                  <h2 className="text-sm font-bold text-slate-800 mb-1">Sentiment Probability Trend</h2>
                  <EChartBox option={sentimentTrendOption} height="230px" />
                </div>
              </section>

              <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
                  <h2 className="text-sm font-bold text-slate-800 mb-2">Session Volume & Clarity Trend</h2>
                  <EChartBox option={hourlyLoadOption} height="240px" />
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
                  <h2 className="text-sm font-bold text-slate-800 mb-2">Category Clarity vs. Silence Stats</h2>
                  <EChartBox option={deptGroupedBarOption} height="240px" />
                </div>
              </section>

              {renderCallLogsTable()}
            </>
          )}
        </main>
      </div>

      {selectedCall && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-2xs z-50 flex justify-end">
          <div className="w-full max-w-xl bg-white border-l border-slate-200 p-6 overflow-y-auto space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-lg font-bold font-mono text-blue-700">{selectedCall.call_id}</h3>
                <p className="text-xs text-slate-500">
                  {selectedCall.agent_id} • {selectedCall.department}
                </p>
              </div>
              <button onClick={() => setSelectedCall(null)} className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200">
                <X className="w-5 h-5 text-slate-700" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                <div className="text-xs text-slate-500">Clarity Score</div>
                <div className="text-xl font-bold text-blue-600">
                  {Math.round((selectedCall.average_qa_score ?? 0) * 100)}%
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                <div className="text-xs text-slate-500">Sentiment</div>
                <div className="text-xl font-bold text-emerald-600">
                  {Number(selectedCall.subtext_sentiment ?? 0).toFixed(2)}
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                <div className="text-xs text-slate-500">Silence</div>
                <div className="text-xl font-bold text-amber-600">{selectedCall.dead_air_duration ?? 0}s</div>
              </div>
            </div>

            {selectedCall.summary?.segments ? (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Diarized Timeline</h4>
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-100 text-slate-700">
                      <tr>
                        <th className="p-2">Start</th>
                        <th className="p-2">End</th>
                        <th className="p-2">Speaker</th>
                        <th className="p-2">Label</th>
                        <th className="p-2">Caption</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {selectedCall.summary.segments.map((seg, i) => (
                        <tr key={i}>
                          <td className="p-2 font-mono">{seg.start}</td>
                          <td className="p-2 font-mono">{seg.end}</td>
                          <td className="p-2 font-semibold">{seg.speaker}</td>
                          <td
                            className={`p-2 font-bold text-center ${
                              seg.label === 'Positive'
                                ? 'bg-emerald-600 text-white'
                                : seg.label === 'Negative'
                                ? 'bg-rose-600 text-white'
                                : 'bg-amber-400 text-slate-900'
                            }`}
                          >
                            {seg.label}
                          </td>
                          <td className="p-2 text-slate-600">{seg.caption}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm text-slate-700">
                {typeof selectedCall.summary === 'string'
                  ? selectedCall.summary
                  : JSON.stringify(selectedCall.summary, null, 2)}
              </div>
            )}
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-2xs z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAnalyzeSubmit}
            className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {modalMode === 'live' ? 'Live Voice Capture & Analysis' : 'Upload .WAV Recording'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  stopRecording();
                  setModalOpen(false);
                }}
                className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-600">Speaker ID</label>
                <input
                  value={formAgent}
                  onChange={(e) => setFormAgent(e.target.value)}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Category</label>
                <select
                  value={formDept}
                  onChange={(e) => setFormDept(e.target.value)}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="Customer Support">Customer Support</option>
                  <option value="Sales">Sales</option>
                  <option value="Billing">Billing</option>
                  <option value="Technical">Technical</option>
                </select>
              </div>
            </div>

            {modalMode === 'live' ? (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 text-center space-y-3">
                <div className="text-2xl font-mono font-bold text-rose-600">
                  00:{String(recordSeconds).padStart(2, '0')}
                </div>
                <p className="text-xs text-slate-500">
                  {isRecording
                    ? 'Recording live microphone audio... Speak now, then click Stop Recording.'
                    : recordedBlob
                    ? `Ready: ${(recordedBlob.size / 1024).toFixed(1)} KB PCM .WAV captured`
                    : '1. Click Start Microphone  2. Speak  3. Click Stop  4. Click Analyze & Save'}
                </p>
                {!isRecording ? (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                  >
                    <Mic className="w-4 h-4" /> {recordedBlob ? 'Re-record Microphone' : 'Start Microphone'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-800 text-white text-xs font-semibold"
                  >
                    <MicOff className="w-4 h-4" /> Stop Recording
                  </button>
                )}

                {recordedAudioUrl && !isRecording && (
                  <audio controls src={recordedAudioUrl} className="w-full h-8 mt-2" />
                )}
              </div>
            ) : (
              <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-5 text-center">
                <input
                  type="file"
                  accept=".wav,.mp3,audio/*"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="text-xs text-slate-700"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || isRecording || (modalMode === 'live' ? !recordedBlob : !selectedFile)}
              className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-40 font-semibold text-sm transition"
            >
              {submitting ? 'Running voice_analyser_v3...' : 'Analyze & Save Session'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function ZohoKpiCard({
  title,
  primaryValue,
  primaryLabel,
  secondaryValue,
  secondaryLabel,
  badgeColor,
  barColor,
  barPercent,
  icon,
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-col justify-between">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs font-semibold text-slate-600 mb-2">{title}</div>
          <div className="flex items-baseline gap-5">
            <div>
              <div className="text-2xl font-bold text-slate-900 leading-none">{primaryValue}</div>
              <div className="text-[10px] font-semibold text-slate-400 mt-1">{primaryLabel}</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900 leading-none">{secondaryValue}</div>
              <div className="text-[10px] font-semibold text-slate-400 mt-1">{secondaryLabel}</div>
            </div>
          </div>
        </div>
        <div className={`w-10 h-10 rounded-lg ${badgeColor} flex items-center justify-center shrink-0 shadow-xs`}>
          {icon}
        </div>
      </div>

      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-3.5">
        <div
          style={{ width: `${Math.min(100, Math.max(8, barPercent))}%` }}
          className={`h-full ${barColor} rounded-full`}
        />
      </div>
    </div>
  );
}
