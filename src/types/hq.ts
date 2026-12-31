export type TopicStatus =
  | 'not_started'
  | 'learning'
  | 'practicing'
  | 'needs_revision'
  | 'mastered';

export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export type PriorityLabel =
  | 'Essential'
  | 'Important'
  | 'Advanced'
  | 'Optional'
  | 'Project-based';

export type NavSection =
  | 'dashboard'
  | 'roadmap'
  | 'skills'
  | 'tasks'
  | 'projects'
  | 'notes'
  | 'resources'
  | 'dictionary'
  | 'stickmaniverse'
  | 'career'
  | 'analytics'
  | 'settings';

export type SyncState = 'local' | 'loading' | 'saving' | 'synced' | 'pending' | 'error';

export type SkillCategoryKey =
  | 'python'
  | 'math'
  | 'ml'
  | 'genai'
  | 'rag'
  | 'agents'
  | 'automation'
  | 'production'
  | 'problemSolving'
  | 'communication';

export interface SessionStructure {
  concept: number;
  coding: number;
  debugging: number;
  notes: number;
}

export interface CareerChecklist {
  resume: boolean;
  github: boolean;
  linkedin: boolean;
  portfolio: boolean;
  interviews: boolean;
  communication: boolean;
  presentation: boolean;
}

export interface UserProfile {
  ownerId: string;
  email?: string;
  name: string;
  education: string;
  college: string;
  university: string;
  academicStatus: string;
  primaryGoal: string;
  dailyMinutes: number;
  examModePaused: boolean;
  onboardingCompleted: boolean;
  lastTopicId?: string;
  preferredMode: 'foundations' | 'assessment' | 'custom';
  specializations: string[];
  secondaryInterests: string[];
  sessionStructure: SessionStructure;
  skillRatings: Record<SkillCategoryKey, number>;
  careerChecklist: CareerChecklist;
  createdAt?: string;
  updatedAt?: string;
}

export interface RoadmapTopic {
  id: string;
  stageId: string;
  moduleId: string;
  title: string;
  explanation: string;
  whyItMatters: string;
  subtopics: string[];
  resources: { label: string; url: string }[];
  exercises: string[];
  miniProject: string;
  checklist: string[];
  difficulty: Difficulty;
  priorityLabel: PriorityLabel;
  prerequisites: string[];
  skillCategory?: SkillCategoryKey;
  isCustom?: boolean;
  orderIndex?: number;
}

export interface RoadmapModule {
  id: string;
  stageId: string;
  title: string;
  summary: string;
  practicalProjects?: string[];
  topics: RoadmapTopic[];
}

export interface RoadmapStage {
  id: string;
  stageNumber: number;
  title: string;
  shortTitle: string;
  summary: string;
  completionGoal: string;
  isOptional?: boolean;
  modules: RoadmapModule[];
  tools?: string[];
  capstoneProjects?: string[];
}

export interface TopicProgress {
  ownerId: string;
  topicId: string;
  status: TopicStatus;
  confidence: number;
  notes: string;
  completedChecklistIds: string[];
  completedExerciseIds: string[];
  timeSpentMinutes: number;
  lastStudiedAt?: string;
  updatedAt?: string;
}

export interface CustomTopicRecord {
  ownerId: string;
  id: string;
  stageId: string;
  moduleId: string;
  title: string;
  explanation: string;
  whyItMatters?: string;
  difficulty: Difficulty;
  priorityLabel: PriorityLabel;
  subtopics?: string[];
  exercises?: string[];
  miniProject?: string;
  checklist?: string[];
  prerequisites?: string[];
  orderIndex?: number;
  createdAt?: string;
  updatedAt?: string;
}

export type TaskCategory = 'main' | 'coding' | 'project' | 'exercise';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface DailyTask {
  ownerId: string;
  id: string;
  title: string;
  category: TaskCategory;
  priority: TaskPriority;
  estimatedMinutes: number;
  actualMinutes: number;
  completed: boolean;
  notes?: string;
  linkedTopicId?: string;
  scheduledLabel?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type ProjectStatus = 'planning' | 'in_progress' | 'testing' | 'completed' | 'paused';

export interface PortfolioProject {
  ownerId: string;
  id: string;
  title: string;
  category: string;
  summary?: string;
  problemStatement?: string;
  targetUsers?: string;
  architecture?: string;
  techStack: string[];
  features: string[];
  status: ProjectStatus;
  githubUrl?: string;
  demoUrl?: string;
  docsUrl?: string;
  isFlagship: boolean;
  learningNotes?: string;
  evaluationNotes?: string;
  screenshots: string[];
  createdAt?: string;
  updatedAt?: string;
}

export type ProjectItemType = 'task' | 'bug' | 'test' | 'eval_question';
export type ProjectItemStatus = 'open' | 'in_progress' | 'done' | 'passed' | 'failed';

export interface ProjectItem {
  ownerId: string;
  id: string;
  projectId: string;
  itemType: ProjectItemType;
  title: string;
  status: ProjectItemStatus;
  detail?: string;
  expectedAnswer?: string;
  retrievalScore?: number;
  correctnessScore?: number;
  citationAccurate?: boolean;
  grounded?: boolean;
  hallucination?: boolean;
  latencyMs?: number;
  costUsd?: number;
  feedback?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface LearningNote {
  ownerId: string;
  id: string;
  title: string;
  description?: string;
  category: string;
  tags: string[];
  linkedTopicId?: string;
  linkedProjectId?: string;
  codeBlock?: string;
  codeLanguage?: string;
  referenceUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ResourceItem {
  ownerId: string;
  id: string;
  title: string;
  category: string;
  url: string;
  description?: string;
  relatedTopic?: string;
  isFree: boolean;
  resourceType?: string;
  completed: boolean;
  rating: number;
  isCustom?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface DictionaryTerm {
  ownerId: string;
  id: string;
  term: string;
  simpleDef: string;
  technicalDef: string;
  example?: string;
  whyItMatters?: string;
  relatedConcepts: string[];
  stageId?: string;
  personalNotes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type ProductionStepStatus = 'not_started' | 'in_progress' | 'done';
export type PublishingStatus = 'idea' | 'scripting' | 'producing' | 'scheduled' | 'published';

export interface ContentIdea {
  ownerId: string;
  id: string;
  title: string;
  format: 'long' | 'short';
  researchNotes?: string;
  script?: string;
  voiceOverStatus: ProductionStepStatus;
  animationStatus: ProductionStepStatus;
  editingStatus: ProductionStepStatus;
  publishingStatus: PublishingStatus;
  videoUrl?: string;
  views: number;
  subscribersGained: number;
  createdAt?: string;
  updatedAt?: string;
}

export type OpportunityStatus =
  | 'saved'
  | 'preparing'
  | 'applied'
  | 'interviewing'
  | 'accepted'
  | 'rejected'
  | 'closed';

export interface CareerOpportunity {
  ownerId: string;
  id: string;
  company: string;
  role: string;
  oppType?: string;
  requirements?: string;
  link?: string;
  status: OpportunityStatus;
  notes?: string;
  result?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface InterviewQuestion {
  ownerId: string;
  id: string;
  category: string;
  question: string;
  keyPoints?: string;
  myAnswer?: string;
  confidence: number;
  practiced: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface WeeklyReview {
  ownerId: string;
  id: string;
  label: string;
  learned: string;
  built?: string;
  problemsSolved?: string;
  unclearConcepts?: string;
  mistakes?: string;
  toRevise?: string;
  nextTask?: string;
  generatedPlan?: string;
  hoursStudied?: number;
  topicsStudied?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface StudySession {
  ownerId: string;
  id: string;
  topicId?: string;
  topicTitle?: string;
  minutes: number;
  category: string;
  note?: string;
  sessionDate: string;
  createdAt?: string;
}

export interface HQDataBundle {
  version: number;
  exportedAt: string;
  profile: UserProfile;
  topicProgress: Record<string, TopicProgress>;
  customTopics: CustomTopicRecord[];
  tasks: DailyTask[];
  projects: PortfolioProject[];
  projectItems: ProjectItem[];
  notes: LearningNote[];
  resources: ResourceItem[];
  dictionary: DictionaryTerm[];
  contentIdeas: ContentIdea[];
  opportunities: CareerOpportunity[];
  interviewQuestions: InterviewQuestion[];
  weeklyReviews: WeeklyReview[];
  studySessions: StudySession[];
}

export const SKILL_CATEGORIES: { key: SkillCategoryKey; label: string; short: string }[] = [
  { key: 'python', label: 'Python', short: 'Python' },
  { key: 'math', label: 'Mathematics', short: 'Math' },
  { key: 'ml', label: 'Machine Learning', short: 'ML' },
  { key: 'genai', label: 'Generative AI', short: 'GenAI' },
  { key: 'rag', label: 'RAG', short: 'RAG' },
  { key: 'agents', label: 'AI Agents', short: 'Agents' },
  { key: 'automation', label: 'Automation', short: 'Automation' },
  { key: 'production', label: 'Production Engineering', short: 'Production' },
  { key: 'problemSolving', label: 'Problem Solving', short: 'DSA & Logic' },
  { key: 'communication', label: 'Communication', short: 'Comm' },
];

export const DEFAULT_PROFILE: UserProfile = {
  ownerId: 'local-user',
  name: 'Guru',
  education: 'B.E. Artificial Intelligence and Machine Learning',
  college: 'KNS Institute of Technology (KNSIT)',
  university: 'Visvesvaraya Technological University (VTU)',
  academicStatus: 'Second-year engineering student',
  primaryGoal: 'Applied AI Engineer',
  dailyMinutes: 120,
  examModePaused: false,
  onboardingCompleted: false,
  preferredMode: 'foundations',
  specializations: [
    'Generative AI',
    'Large Language Models',
    'Retrieval-Augmented Generation (RAG)',
    'AI Agents',
    'AI Automation',
    'AI Systems Engineering',
  ],
  secondaryInterests: [
    'Technology entrepreneurship',
    'Educational technology',
    'AI-powered productivity tools',
    'Teaching and explaining technology',
    'Building useful products',
    'Open-source development',
    'Technical content creation',
  ],
  sessionStructure: {
    concept: 20,
    coding: 70,
    debugging: 20,
    notes: 10,
  },
  skillRatings: {
    python: 0,
    math: 0,
    ml: 0,
    genai: 0,
    rag: 0,
    agents: 0,
    automation: 0,
    production: 0,
    problemSolving: 0,
    communication: 0,
  },
  careerChecklist: {
    resume: false,
    github: false,
    linkedin: false,
    portfolio: false,
    interviews: false,
    communication: false,
    presentation: false,
  },
};
