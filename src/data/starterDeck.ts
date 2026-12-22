import { QAItem } from '../types/interview';

const now = Date.now();

export const STARTER_DECK: QAItem[] = [
  {
    id: 'starter-1',
    category: 'Behavioral',
    question: 'Tell me about a time you resolved a disagreement with a teammate.',
    answer: 'I scheduled a brief one-on-one to understand their concerns, aligned on shared user goals, and proposed a small experiment to test both approaches.',
    notes: 'Focus on empathy, shared metrics, and data-driven resolution.',
    masteryCount: 0,
    attempts: 0,
    createdAt: now - 500000,
  },
  {
    id: 'starter-2',
    category: 'Technical',
    question: 'How do you approach debugging a slow web application?',
    answer: 'First I reproduce the bottleneck in profiler tools, isolate whether the delay is network, rendering, or main-thread work, then benchmark before and after fixing.',
    notes: 'Show structured triage before jumping to optimizations.',
    masteryCount: 0,
    attempts: 0,
    createdAt: now - 400000,
  },
  {
    id: 'starter-3',
    category: 'Leadership',
    question: 'How do you prioritize competing requests from different stakeholders?',
    answer: 'I clarify business impact and urgency, make trade-offs visible in a shared roadmap, and communicate clear timelines early so expectations stay aligned.',
    notes: 'Highlight transparency and outcome-based prioritization.',
    masteryCount: 0,
    attempts: 0,
    createdAt: now - 300000,
  },
  {
    id: 'starter-4',
    category: 'System Design',
    question: 'Why would you add a caching layer, and what risks come with it?',
    answer: 'Caching reduces database load and speeds up repeated reads, though it introduces cache invalidation complexity and potential stale data if TTLs are misconfigured.',
    notes: 'Always mention both the benefit and the invalidation trade-off.',
    masteryCount: 0,
    attempts: 0,
    createdAt: now - 200000,
  },
  {
    id: 'starter-5',
    category: 'Behavioral',
    question: 'Why are you interested in this role right now?',
    answer: 'This role lets me combine hands-on product engineering with cross-functional ownership at a stage where shipping fast directly shapes customer retention.',
    notes: 'Connect your strengths directly to the company stage.',
    masteryCount: 0,
    attempts: 0,
    createdAt: now - 100000,
  },
];
