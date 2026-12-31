import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isQuotaExceededError,
  OperationType,
  testConnection,
} from '../lib/firebase';
import {
  clampList,
  clampNum,
  clampStr,
  makeId,
  mergeStagesWithCustomTopics,
  toIsoString,
} from '../lib/hqUtils';
import { ROADMAP_STAGES } from '../data/roadmapStages';
import {
  SEED_CONTENT_IDEAS,
  SEED_DICTIONARY,
  SEED_INTERVIEW_QUESTIONS,
  SEED_PROJECTS,
  SEED_PROJECT_ITEMS,
  SEED_RESOURCES,
} from '../data/seedContent';
import {
  CareerOpportunity,
  ContentIdea,
  CustomTopicRecord,
  DailyTask,
  DEFAULT_PROFILE,
  DictionaryTerm,
  HQDataBundle,
  InterviewQuestion,
  LearningNote,
  NavSection,
  PortfolioProject,
  ProjectItem,
  ResourceItem,
  RoadmapStage,
  RoadmapTopic,
  StudySession,
  SyncState,
  TopicProgress,
  UserProfile,
  WeeklyReview,
} from '../types/hq';

const LOCAL_STORAGE_KEY = 'guru_ai_hq_local_v1';

interface LocalSnapshot {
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

function loadLocalSnapshot(): LocalSnapshot {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalSnapshot>;
      return {
        profile: {
          ...DEFAULT_PROFILE,
          ...(parsed.profile || {}),
          sessionStructure: {
            ...DEFAULT_PROFILE.sessionStructure,
            ...(parsed.profile?.sessionStructure || {}),
          },
          skillRatings: {
            ...DEFAULT_PROFILE.skillRatings,
            ...(parsed.profile?.skillRatings || {}),
          },
          careerChecklist: {
            ...DEFAULT_PROFILE.careerChecklist,
            ...(parsed.profile?.careerChecklist || {}),
          },
        },
        topicProgress: parsed.topicProgress || {},
        customTopics: parsed.customTopics || [],
        tasks: parsed.tasks || [],
        projects: parsed.projects || [],
        projectItems: parsed.projectItems || [],
        notes: parsed.notes || [],
        resources: parsed.resources || [],
        dictionary: parsed.dictionary || [],
        contentIdeas: parsed.contentIdeas || [],
        opportunities: parsed.opportunities || [],
        interviewQuestions: parsed.interviewQuestions || [],
        weeklyReviews: parsed.weeklyReviews || [],
        studySessions: parsed.studySessions || [],
      };
    }
  } catch {
    // ignore corrupt localStorage
  }
  return {
    profile: { ...DEFAULT_PROFILE },
    topicProgress: {},
    customTopics: [],
    tasks: [],
    projects: [],
    projectItems: [],
    notes: [],
    resources: [],
    dictionary: [],
    contentIdeas: [],
    opportunities: [],
    interviewQuestions: [],
    weeklyReviews: [],
    studySessions: [],
  };
}

function mergeById<T extends { id: string }>(seeds: T[], overrides: T[]): T[] {
  const map = new Map<string, T>();
  for (const s of seeds) map.set(s.id, s);
  for (const o of overrides) map.set(o.id, o);
  return Array.from(map.values());
}

interface HQContextValue {
  user: User | null;
  authReady: boolean;
  syncState: SyncState;
  lastSyncError: string | null;
  lastSavedAt: string | null;
  isCloudMode: boolean;
  activeNav: NavSection;
  setActiveNav: (nav: NavSection) => void;
  selectedTopicId: string | null;
  setSelectedTopicId: (id: string | null) => void;
  openTopic: (topicId: string) => void;
  selectedProjectId: string | null;
  setSelectedProjectId: (id: string | null) => void;

  // Profile
  profile: UserProfile;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;

  // Roadmap & progress
  stages: RoadmapStage[];
  allTopics: RoadmapTopic[];
  topicsById: Record<string, RoadmapTopic>;
  topicProgress: Record<string, TopicProgress>;
  customTopics: CustomTopicRecord[];
  saveTopicProgress: (topicId: string, patch: Partial<TopicProgress>) => Promise<void>;
  saveCustomTopic: (topic: Omit<CustomTopicRecord, 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteCustomTopic: (topicId: string) => Promise<void>;

  // Tasks
  tasks: DailyTask[];
  addTask: (task: Omit<DailyTask, 'ownerId' | 'id' | 'createdAt' | 'updatedAt'>) => Promise<DailyTask>;
  updateTask: (id: string, patch: Partial<DailyTask>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;

  // Projects & sub-items
  projects: PortfolioProject[];
  saveProject: (project: Partial<PortfolioProject> & { title: string; category: string }) => Promise<PortfolioProject>;
  deleteProject: (id: string) => Promise<void>;
  projectItems: ProjectItem[];
  saveProjectItem: (item: Partial<ProjectItem> & { projectId: string; itemType: ProjectItem['itemType']; title: string }) => Promise<ProjectItem>;
  deleteProjectItem: (id: string) => Promise<void>;

  // Notes
  notes: LearningNote[];
  saveNote: (note: Partial<LearningNote> & { title: string; category: string }) => Promise<LearningNote>;
  deleteNote: (id: string) => Promise<void>;

  // Resources
  resources: ResourceItem[];
  saveResource: (res: Partial<ResourceItem> & { title: string; category: string; url: string }) => Promise<ResourceItem>;
  deleteResource: (id: string) => Promise<void>;

  // Dictionary
  dictionary: DictionaryTerm[];
  saveDictionaryTerm: (term: Partial<DictionaryTerm> & { term: string; simpleDef: string; technicalDef: string }) => Promise<DictionaryTerm>;
  deleteDictionaryTerm: (id: string) => Promise<void>;

  // STICKMANIVERSE
  contentIdeas: ContentIdea[];
  saveContentIdea: (idea: Partial<ContentIdea> & { title: string }) => Promise<ContentIdea>;
  deleteContentIdea: (id: string) => Promise<void>;

  // Career
  opportunities: CareerOpportunity[];
  saveOpportunity: (opp: Partial<CareerOpportunity> & { company: string; role: string }) => Promise<CareerOpportunity>;
  deleteOpportunity: (id: string) => Promise<void>;
  interviewQuestions: InterviewQuestion[];
  saveInterviewQuestion: (q: Partial<InterviewQuestion> & { category: string; question: string }) => Promise<InterviewQuestion>;
  deleteInterviewQuestion: (id: string) => Promise<void>;

  // Weekly reviews & sessions
  weeklyReviews: WeeklyReview[];
  saveWeeklyReview: (r: Partial<WeeklyReview> & { label: string; learned: string }) => Promise<WeeklyReview>;
  deleteWeeklyReview: (id: string) => Promise<void>;
  studySessions: StudySession[];
  logStudySession: (s: Omit<StudySession, 'ownerId' | 'id' | 'createdAt'>) => Promise<StudySession>;
  deleteStudySession: (id: string) => Promise<void>;

  // Auth & backup
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  exportBackupJson: () => string;
  importBackupJson: (jsonText: string) => Promise<{ ok: boolean; message: string }>;
  resetAllProgress: () => Promise<void>;
  syncNow: () => Promise<void>;
}

const HQContext = createContext<HQContextValue | null>(null);

export const HQProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialLocal = useMemo(() => loadLocalSnapshot(), []);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncState, setSyncState] = useState<SyncState>('local');
  const [lastSyncError, setLastSyncError] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>('proj-vtu-copilot');

  const [profile, setProfile] = useState<UserProfile>(initialLocal.profile);
  const [topicProgress, setTopicProgress] = useState<Record<string, TopicProgress>>(initialLocal.topicProgress);
  const [customTopics, setCustomTopics] = useState<CustomTopicRecord[]>(initialLocal.customTopics);
  const [tasks, setTasks] = useState<DailyTask[]>(initialLocal.tasks);
  const [projectOverrides, setProjectOverrides] = useState<PortfolioProject[]>(initialLocal.projects);
  const [projectItemOverrides, setProjectItemOverrides] = useState<ProjectItem[]>(initialLocal.projectItems);
  const [notes, setNotes] = useState<LearningNote[]>(initialLocal.notes);
  const [resourceOverrides, setResourceOverrides] = useState<ResourceItem[]>(initialLocal.resources);
  const [dictionaryOverrides, setDictionaryOverrides] = useState<DictionaryTerm[]>(initialLocal.dictionary);
  const [contentOverrides, setContentOverrides] = useState<ContentIdea[]>(initialLocal.contentIdeas);
  const [opportunities, setOpportunities] = useState<CareerOpportunity[]>(initialLocal.opportunities);
  const [interviewOverrides, setInterviewOverrides] = useState<InterviewQuestion[]>(initialLocal.interviewQuestions);
  const [weeklyReviews, setWeeklyReviews] = useState<WeeklyReview[]>(initialLocal.weeklyReviews);
  const [studySessions, setStudySessions] = useState<StudySession[]>(initialLocal.studySessions);

  // Track which doc IDs actually exist in Firestore so we choose create vs update cleanly
  const cloudIdsRef = useRef<Record<string, Set<string>>>({});
  const profileExistsInCloudRef = useRef(false);
  const isCloudMode = Boolean(user && user.emailVerified);

  const hasCloudId = (col: string, id: string) => cloudIdsRef.current[col]?.has(id) || false;
  const markCloudId = (col: string, id: string) => {
    if (!cloudIdsRef.current[col]) cloudIdsRef.current[col] = new Set();
    cloudIdsRef.current[col].add(id);
  };
  const unmarkCloudId = (col: string, id: string) => {
    cloudIdsRef.current[col]?.delete(id);
  };

  // Persist local snapshot automatically whenever in local mode
  useEffect(() => {
    if (isCloudMode || !authReady) return;
    const snap: LocalSnapshot = {
      profile,
      topicProgress,
      customTopics,
      tasks,
      projects: projectOverrides,
      projectItems: projectItemOverrides,
      notes,
      resources: resourceOverrides,
      dictionary: dictionaryOverrides,
      contentIdeas: contentOverrides,
      opportunities,
      interviewQuestions: interviewOverrides,
      weeklyReviews,
      studySessions,
    };
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(snap));
    } catch {
      // ignore storage quota errors
    }
  }, [
    isCloudMode,
    authReady,
    profile,
    topicProgress,
    customTopics,
    tasks,
    projectOverrides,
    projectItemOverrides,
    notes,
    resourceOverrides,
    dictionaryOverrides,
    contentOverrides,
    opportunities,
    interviewOverrides,
    weeklyReviews,
    studySessions,
  ]);

  // Startup connection check
  useEffect(() => {
    testConnection().catch(() => {});
  }, []);

  const loadCloudData = useCallback(async (uid: string, email?: string | null, displayName?: string | null) => {
    setSyncState('loading');
    setLastSyncError(null);
    try {
      const profileRef = doc(db, 'users', uid);
      const fetchSub = async <T,>(subName: string): Promise<Array<{ id: string; data: T }>> => {
        const path = `users/${uid}/${subName}`;
        try {
          const q = query(collection(db, path), where('ownerId', '==', uid), limit(300));
          const snap = await getDocs(q);
          cloudIdsRef.current[subName] = new Set(snap.docs.map((d) => d.id));
          return snap.docs.map((d) => {
            const raw = d.data() as Record<string, unknown>;
            const normalized: Record<string, unknown> = { ...raw };
            if ('createdAt' in raw) normalized.createdAt = toIsoString(raw.createdAt);
            if ('updatedAt' in raw) normalized.updatedAt = toIsoString(raw.updatedAt);
            return { id: d.id, data: normalized as T };
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, path);
        }
      };

      let profileSnap;
      try {
        profileSnap = await getDoc(profileRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }

      if (profileSnap.exists()) {
        profileExistsInCloudRef.current = true;
        const p = profileSnap.data() as Record<string, unknown>;
        setProfile({
          ...DEFAULT_PROFILE,
          ...(p as Partial<UserProfile>),
          ownerId: uid,
          sessionStructure: {
            ...DEFAULT_PROFILE.sessionStructure,
            ...((p.sessionStructure as Partial<UserProfile['sessionStructure']>) || {}),
          },
          skillRatings: {
            ...DEFAULT_PROFILE.skillRatings,
            ...((p.skillRatings as Partial<UserProfile['skillRatings']>) || {}),
          },
          careerChecklist: {
            ...DEFAULT_PROFILE.careerChecklist,
            ...((p.careerChecklist as Partial<UserProfile['careerChecklist']>) || {}),
          },
          createdAt: toIsoString(p.createdAt),
          updatedAt: toIsoString(p.updatedAt),
        });
      } else {
        profileExistsInCloudRef.current = false;
        const baseProfile: UserProfile = {
          ...DEFAULT_PROFILE,
          ownerId: uid,
          email: email || '',
          name: DEFAULT_PROFILE.name || displayName || 'Guru',
          onboardingCompleted: false,
        };
        setProfile(baseProfile);
        try {
          await setDoc(profileRef, {
            ownerId: uid,
            email: clampStr(baseProfile.email, 254),
            name: clampStr(baseProfile.name, 100) || 'Guru',
            education: clampStr(baseProfile.education, 150),
            college: clampStr(baseProfile.college, 150),
            university: clampStr(baseProfile.university, 150),
            academicStatus: clampStr(baseProfile.academicStatus, 120),
            primaryGoal: clampStr(baseProfile.primaryGoal, 150),
            dailyMinutes: clampNum(baseProfile.dailyMinutes, 15, 720, 120),
            examModePaused: Boolean(baseProfile.examModePaused),
            onboardingCompleted: Boolean(baseProfile.onboardingCompleted),
            preferredMode: baseProfile.preferredMode,
            specializations: clampList(baseProfile.specializations, 12),
            secondaryInterests: clampList(baseProfile.secondaryInterests, 15),
            sessionStructure: baseProfile.sessionStructure,
            skillRatings: baseProfile.skillRatings,
            careerChecklist: baseProfile.careerChecklist,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          profileExistsInCloudRef.current = true;
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
        }
      }

      const [
        tpRows,
        ctRows,
        taskRows,
        projRows,
        piRows,
        noteRows,
        resRows,
        dictRows,
        contentRows,
        oppRows,
        iqRows,
        revRows,
        sessRows,
      ] = await Promise.all([
        fetchSub<TopicProgress>('topicProgress'),
        fetchSub<CustomTopicRecord>('customTopics'),
        fetchSub<DailyTask>('tasks'),
        fetchSub<PortfolioProject>('projects'),
        fetchSub<ProjectItem>('projectItems'),
        fetchSub<LearningNote>('notes'),
        fetchSub<ResourceItem>('resources'),
        fetchSub<DictionaryTerm>('dictionary'),
        fetchSub<ContentIdea>('contentIdeas'),
        fetchSub<CareerOpportunity>('opportunities'),
        fetchSub<InterviewQuestion>('interviewQuestions'),
        fetchSub<WeeklyReview>('weeklyReviews'),
        fetchSub<StudySession>('studySessions'),
      ]);

      const tpMap: Record<string, TopicProgress> = {};
      for (const r of tpRows) tpMap[r.id] = r.data;
      setTopicProgress(tpMap);
      setCustomTopics(ctRows.map((r) => r.data));
      setTasks(taskRows.map((r) => r.data));
      setProjectOverrides(projRows.map((r) => r.data));
      setProjectItemOverrides(piRows.map((r) => r.data));
      setNotes(noteRows.map((r) => r.data));
      setResourceOverrides(resRows.map((r) => r.data));
      setDictionaryOverrides(dictRows.map((r) => r.data));
      setContentOverrides(contentRows.map((r) => r.data));
      setOpportunities(oppRows.map((r) => r.data));
      setInterviewOverrides(iqRows.map((r) => r.data));
      setWeeklyReviews(revRows.map((r) => r.data));
      setStudySessions(sessRows.map((r) => r.data));

      setSyncState('synced');
      setLastSavedAt(new Date().toISOString());
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setSyncState('error');
      setLastSyncError(
        isQuotaExceededError(err)
          ? 'Daily Firestore quota exceeded. Quota resets midnight Pacific. Use JSON backup or local mode temporarily.'
          : msg
      );
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
      if (fbUser && fbUser.emailVerified) {
        loadCloudData(fbUser.uid, fbUser.email, fbUser.displayName);
      } else {
        cloudIdsRef.current = {};
        profileExistsInCloudRef.current = false;
        setSyncState('local');
        setLastSyncError(null);
      }
    });
    return unsub;
  }, [loadCloudData]);

  const handleCloudMutation = useCallback(
    async (op: () => Promise<void>, opType: OperationType, path: string) => {
      if (!isCloudMode) {
        setLastSavedAt(new Date().toISOString());
        return;
      }
      setSyncState('saving');
      setLastSyncError(null);
      try {
        await op();
        setSyncState('synced');
        setLastSavedAt(new Date().toISOString());
      } catch (err) {
        setSyncState('error');
        if (isQuotaExceededError(err)) {
          setLastSyncError('Daily Firestore quota exceeded. Quota resets midnight Pacific.');
        } else {
          setLastSyncError(err instanceof Error ? err.message : String(err));
        }
        handleFirestoreError(err, opType, path);
      }
    },
    [isCloudMode]
  );

  // Merged datasets (static seed + user overrides)
  const stages = useMemo(
    () => mergeStagesWithCustomTopics(ROADMAP_STAGES, customTopics),
    [customTopics]
  );
  const allTopics = useMemo(
    () => stages.flatMap((s) => s.modules.flatMap((m) => m.topics)),
    [stages]
  );
  const topicsById = useMemo(
    () => Object.fromEntries(allTopics.map((t) => [t.id, t])),
    [allTopics]
  );
  const projects = useMemo(
    () => mergeById(SEED_PROJECTS, projectOverrides),
    [projectOverrides]
  );
  const projectItems = useMemo(
    () => mergeById(SEED_PROJECT_ITEMS, projectItemOverrides),
    [projectItemOverrides]
  );
  const resources = useMemo(
    () => mergeById(SEED_RESOURCES, resourceOverrides),
    [resourceOverrides]
  );
  const dictionary = useMemo(
    () => mergeById(SEED_DICTIONARY, dictionaryOverrides),
    [dictionaryOverrides]
  );
  const contentIdeas = useMemo(
    () => mergeById(SEED_CONTENT_IDEAS, contentOverrides),
    [contentOverrides]
  );
  const interviewQuestions = useMemo(
    () => mergeById(SEED_INTERVIEW_QUESTIONS, interviewOverrides),
    [interviewOverrides]
  );

  const openTopic = useCallback((topicId: string) => {
    setSelectedTopicId(topicId);
    setActiveNav('roadmap');
  }, []);

  // --- Mutations ---
  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      const uid = isCloudMode && user ? user.uid : 'local-user';
      const next: UserProfile = {
        ...profile,
        ...patch,
        ownerId: uid,
        name: clampStr(patch.name ?? profile.name, 100) || 'Guru',
        education: clampStr(patch.education ?? profile.education, 150),
        college: clampStr(patch.college ?? profile.college, 150),
        university: clampStr(patch.university ?? profile.university, 150),
        academicStatus: clampStr(patch.academicStatus ?? profile.academicStatus, 120),
        primaryGoal: clampStr(patch.primaryGoal ?? profile.primaryGoal, 150),
        dailyMinutes: clampNum(patch.dailyMinutes ?? profile.dailyMinutes, 15, 720, 120),
        lastTopicId: clampStr(patch.lastTopicId ?? profile.lastTopicId, 128),
        specializations: clampList(patch.specializations ?? profile.specializations, 12),
        secondaryInterests: clampList(patch.secondaryInterests ?? profile.secondaryInterests, 15),
        updatedAt: new Date().toISOString(),
      };
      setProfile(next);

      if (isCloudMode && user) {
        const ref = doc(db, 'users', user.uid);
        await handleCloudMutation(
          async () => {
            const payload = {
              email: clampStr(next.email, 254),
              name: next.name,
              education: next.education,
              college: next.college,
              university: next.university,
              academicStatus: next.academicStatus,
              primaryGoal: next.primaryGoal,
              dailyMinutes: next.dailyMinutes,
              examModePaused: Boolean(next.examModePaused),
              onboardingCompleted: Boolean(next.onboardingCompleted),
              lastTopicId: next.lastTopicId || '',
              preferredMode: next.preferredMode,
              specializations: next.specializations,
              secondaryInterests: next.secondaryInterests,
              sessionStructure: next.sessionStructure,
              skillRatings: next.skillRatings,
              careerChecklist: next.careerChecklist,
              updatedAt: serverTimestamp(),
            };
            if (profileExistsInCloudRef.current) {
              await updateDoc(ref, payload);
            } else {
              await setDoc(ref, { ownerId: user.uid, ...payload, createdAt: serverTimestamp() });
              profileExistsInCloudRef.current = true;
            }
          },
          profileExistsInCloudRef.current ? OperationType.UPDATE : OperationType.CREATE,
          `users/${user.uid}`
        );
      }
    },
    [profile, isCloudMode, user, handleCloudMutation]
  );

  const saveTopicProgress = useCallback(
    async (topicId: string, patch: Partial<TopicProgress>) => {
      const uid = isCloudMode && user ? user.uid : 'local-user';
      const existing = topicProgress[topicId];
      const next: TopicProgress = {
        ownerId: uid,
        topicId,
        status: patch.status ?? existing?.status ?? 'not_started',
        confidence: clampNum(patch.confidence ?? existing?.confidence ?? 0, 0, 5, 0),
        notes: clampStr(patch.notes ?? existing?.notes ?? '', 12000),
        completedChecklistIds: clampList(patch.completedChecklistIds ?? existing?.completedChecklistIds ?? [], 30, 80),
        completedExerciseIds: clampList(patch.completedExerciseIds ?? existing?.completedExerciseIds ?? [], 30, 80),
        timeSpentMinutes: clampNum(patch.timeSpentMinutes ?? existing?.timeSpentMinutes ?? 0, 0, 100000, 0),
        lastStudiedAt: clampStr(patch.lastStudiedAt ?? existing?.lastStudiedAt ?? new Date().toISOString(), 64),
        updatedAt: new Date().toISOString(),
      };
      setTopicProgress((prev) => ({ ...prev, [topicId]: next }));

      if (isCloudMode && user) {
        const ref = doc(db, 'users', user.uid, 'topicProgress', topicId);
        const exists = hasCloudId('topicProgress', topicId);
        await handleCloudMutation(
          async () => {
            if (exists) {
              await updateDoc(ref, {
                status: next.status,
                confidence: next.confidence,
                notes: next.notes,
                completedChecklistIds: next.completedChecklistIds,
                completedExerciseIds: next.completedExerciseIds,
                timeSpentMinutes: next.timeSpentMinutes,
                lastStudiedAt: next.lastStudiedAt,
                updatedAt: serverTimestamp(),
              });
            } else {
              await setDoc(ref, {
                ownerId: user.uid,
                topicId,
                status: next.status,
                confidence: next.confidence,
                notes: next.notes,
                completedChecklistIds: next.completedChecklistIds,
                completedExerciseIds: next.completedExerciseIds,
                timeSpentMinutes: next.timeSpentMinutes,
                lastStudiedAt: next.lastStudiedAt,
                updatedAt: serverTimestamp(),
              });
              markCloudId('topicProgress', topicId);
            }
          },
          exists ? OperationType.UPDATE : OperationType.CREATE,
          `users/${user.uid}/topicProgress/${topicId}`
        );
      }
    },
    [topicProgress, isCloudMode, user, handleCloudMutation]
  );

  const saveCustomTopic = useCallback(
    async (input: Omit<CustomTopicRecord, 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const uid = isCloudMode && user ? user.uid : 'local-user';
      const id = input.id || makeId('ct');
      const now = new Date().toISOString();
      const existing = customTopics.find((c) => c.id === id);
      const record: CustomTopicRecord = {
        ownerId: uid,
        id,
        stageId: clampStr(input.stageId, 64),
        moduleId: clampStr(input.moduleId, 64),
        title: clampStr(input.title, 180),
        explanation: clampStr(input.explanation, 2000),
        whyItMatters: clampStr(input.whyItMatters, 1200),
        difficulty: input.difficulty,
        priorityLabel: input.priorityLabel,
        subtopics: clampList(input.subtopics, 20),
        exercises: clampList(input.exercises, 15),
        miniProject: clampStr(input.miniProject, 1000),
        checklist: clampList(input.checklist, 15),
        prerequisites: clampList(input.prerequisites, 15),
        orderIndex: clampNum(input.orderIndex ?? 100, 0, 10000, 100),
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      setCustomTopics((prev) => mergeById(prev, [record]));

      if (isCloudMode && user) {
        const ref = doc(db, 'users', user.uid, 'customTopics', id);
        const exists = hasCloudId('customTopics', id);
        await handleCloudMutation(
          async () => {
            const body = {
              stageId: record.stageId,
              moduleId: record.moduleId,
              title: record.title,
              explanation: record.explanation,
              whyItMatters: record.whyItMatters || '',
              difficulty: record.difficulty,
              priorityLabel: record.priorityLabel,
              subtopics: record.subtopics || [],
              exercises: record.exercises || [],
              miniProject: record.miniProject || '',
              checklist: record.checklist || [],
              prerequisites: record.prerequisites || [],
              orderIndex: record.orderIndex ?? 100,
              updatedAt: serverTimestamp(),
            };
            if (exists) {
              await updateDoc(ref, body);
            } else {
              await setDoc(ref, { ownerId: user.uid, id, ...body, createdAt: serverTimestamp() });
              markCloudId('customTopics', id);
            }
          },
          exists ? OperationType.UPDATE : OperationType.CREATE,
          `users/${user.uid}/customTopics/${id}`
        );
      }
    },
    [customTopics, isCloudMode, user, handleCloudMutation]
  );

  const deleteCustomTopic = useCallback(
    async (topicId: string) => {
      setCustomTopics((prev) => prev.filter((c) => c.id !== topicId));
      if (isCloudMode && user && hasCloudId('customTopics', topicId)) {
        await handleCloudMutation(
          async () => {
            await deleteDoc(doc(db, 'users', user.uid, 'customTopics', topicId));
            unmarkCloudId('customTopics', topicId);
          },
          OperationType.DELETE,
          `users/${user.uid}/customTopics/${topicId}`
        );
      }
    },
    [isCloudMode, user, handleCloudMutation]
  );

  const addTask = useCallback(
    async (input: Omit<DailyTask, 'ownerId' | 'id' | 'createdAt' | 'updatedAt'>): Promise<DailyTask> => {
      const uid = isCloudMode && user ? user.uid : 'local-user';
      const id = makeId('task');
      const now = new Date().toISOString();
      const record: DailyTask = {
        ownerId: uid,
        id,
        title: clampStr(input.title, 200),
        category: input.category,
        priority: input.priority,
        estimatedMinutes: clampNum(input.estimatedMinutes, 1, 720, 30),
        actualMinutes: clampNum(input.actualMinutes, 0, 1440, 0),
        completed: Boolean(input.completed),
        notes: clampStr(input.notes, 4000),
        linkedTopicId: clampStr(input.linkedTopicId, 128),
        scheduledLabel: clampStr(input.scheduledLabel, 64),
        createdAt: now,
        updatedAt: now,
      };
      setTasks((prev) => [record, ...prev]);

      if (isCloudMode && user) {
        const ref = doc(db, 'users', user.uid, 'tasks', id);
        await handleCloudMutation(
          async () => {
            await setDoc(ref, {
              ownerId: user.uid,
              id,
              title: record.title,
              category: record.category,
              priority: record.priority,
              estimatedMinutes: record.estimatedMinutes,
              actualMinutes: record.actualMinutes,
              completed: record.completed,
              notes: record.notes || '',
              linkedTopicId: record.linkedTopicId || '',
              scheduledLabel: record.scheduledLabel || '',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            markCloudId('tasks', id);
          },
          OperationType.CREATE,
          `users/${user.uid}/tasks/${id}`
        );
      }
      return record;
    },
    [isCloudMode, user, handleCloudMutation]
  );

  const updateTask = useCallback(
    async (id: string, patch: Partial<DailyTask>) => {
      const existing = tasks.find((t) => t.id === id);
      if (!existing) return;
      const next: DailyTask = {
        ...existing,
        ...patch,
        title: clampStr(patch.title ?? existing.title, 200),
        estimatedMinutes: clampNum(patch.estimatedMinutes ?? existing.estimatedMinutes, 1, 720, 30),
        actualMinutes: clampNum(patch.actualMinutes ?? existing.actualMinutes, 0, 1440, 0),
        notes: clampStr(patch.notes ?? existing.notes, 4000),
        linkedTopicId: clampStr(patch.linkedTopicId ?? existing.linkedTopicId, 128),
        scheduledLabel: clampStr(patch.scheduledLabel ?? existing.scheduledLabel, 64),
        updatedAt: new Date().toISOString(),
      };
      setTasks((prev) => prev.map((t) => (t.id === id ? next : t)));

      if (isCloudMode && user && hasCloudId('tasks', id)) {
        const ref = doc(db, 'users', user.uid, 'tasks', id);
        await handleCloudMutation(
          async () => {
            await updateDoc(ref, {
              title: next.title,
              category: next.category,
              priority: next.priority,
              estimatedMinutes: next.estimatedMinutes,
              actualMinutes: next.actualMinutes,
              completed: Boolean(next.completed),
              notes: next.notes || '',
              linkedTopicId: next.linkedTopicId || '',
              scheduledLabel: next.scheduledLabel || '',
              updatedAt: serverTimestamp(),
            });
          },
          OperationType.UPDATE,
          `users/${user.uid}/tasks/${id}`
        );
      }
    },
    [tasks, isCloudMode, user, handleCloudMutation]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      setTasks((prev) => prev.filter((t) => t.id !== id));
      if (isCloudMode && user && hasCloudId('tasks', id)) {
        await handleCloudMutation(
          async () => {
            await deleteDoc(doc(db, 'users', user.uid, 'tasks', id));
            unmarkCloudId('tasks', id);
          },
          OperationType.DELETE,
          `users/${user.uid}/tasks/${id}`
        );
      }
    },
    [isCloudMode, user, handleCloudMutation]
  );

  const saveProject = useCallback(
    async (input: Partial<PortfolioProject> & { title: string; category: string }): Promise<PortfolioProject> => {
      const uid = isCloudMode && user ? user.uid : 'local-user';
      const id = input.id || makeId('proj');
      const existing = projects.find((p) => p.id === id);
      const now = new Date().toISOString();
      const record: PortfolioProject = {
        ownerId: uid,
        id,
        title: clampStr(input.title, 160),
        category: clampStr(input.category, 80),
        summary: clampStr(input.summary ?? existing?.summary, 1200),
        problemStatement: clampStr(input.problemStatement ?? existing?.problemStatement, 2000),
        targetUsers: clampStr(input.targetUsers ?? existing?.targetUsers, 600),
        architecture: clampStr(input.architecture ?? existing?.architecture, 2000),
        techStack: clampList(input.techStack ?? existing?.techStack, 25, 80),
        features: clampList(input.features ?? existing?.features, 30, 200),
        status: input.status ?? existing?.status ?? 'planning',
        githubUrl: clampStr(input.githubUrl ?? existing?.githubUrl, 500),
        demoUrl: clampStr(input.demoUrl ?? existing?.demoUrl, 500),
        docsUrl: clampStr(input.docsUrl ?? existing?.docsUrl, 500),
        isFlagship: Boolean(input.isFlagship ?? existing?.isFlagship ?? false),
        learningNotes: clampStr(input.learningNotes ?? existing?.learningNotes, 8000),
        evaluationNotes: clampStr(input.evaluationNotes ?? existing?.evaluationNotes, 4000),
        screenshots: clampList(input.screenshots ?? existing?.screenshots, 10, 500),
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      setProjectOverrides((prev) => mergeById(prev, [record]));

      if (isCloudMode && user) {
        const ref = doc(db, 'users', user.uid, 'projects', id);
        const exists = hasCloudId('projects', id);
        await handleCloudMutation(
          async () => {
            const body = {
              title: record.title,
              category: record.category,
              summary: record.summary || '',
              problemStatement: record.problemStatement || '',
              targetUsers: record.targetUsers || '',
              architecture: record.architecture || '',
              techStack: record.techStack,
              features: record.features,
              status: record.status,
              githubUrl: record.githubUrl || '',
              demoUrl: record.demoUrl || '',
              docsUrl: record.docsUrl || '',
              isFlagship: record.isFlagship,
              learningNotes: record.learningNotes || '',
              evaluationNotes: record.evaluationNotes || '',
              screenshots: record.screenshots,
              updatedAt: serverTimestamp(),
            };
            if (exists) await updateDoc(ref, body);
            else {
              await setDoc(ref, { ownerId: user.uid, id, ...body, createdAt: serverTimestamp() });
              markCloudId('projects', id);
            }
          },
          exists ? OperationType.UPDATE : OperationType.CREATE,
          `users/${user.uid}/projects/${id}`
        );
      }
      return record;
    },
    [projects, isCloudMode, user, handleCloudMutation]
  );

  const deleteProject = useCallback(
    async (id: string) => {
      setProjectOverrides((prev) => prev.filter((p) => p.id !== id));
      if (isCloudMode && user && hasCloudId('projects', id)) {
        await handleCloudMutation(
          async () => {
            await deleteDoc(doc(db, 'users', user.uid, 'projects', id));
            unmarkCloudId('projects', id);
          },
          OperationType.DELETE,
          `users/${user.uid}/projects/${id}`
        );
      }
    },
    [isCloudMode, user, handleCloudMutation]
  );

  const saveProjectItem = useCallback(
    async (
      input: Partial<ProjectItem> & { projectId: string; itemType: ProjectItem['itemType']; title: string }
    ): Promise<ProjectItem> => {
      const uid = isCloudMode && user ? user.uid : 'local-user';
      const id = input.id || makeId('pi');
      const existing = projectItems.find((i) => i.id === id);
      const now = new Date().toISOString();
      const record: ProjectItem = {
        ownerId: uid,
        id,
        projectId: clampStr(input.projectId, 128),
        itemType: input.itemType,
        title: clampStr(input.title, 400),
        status: input.status ?? existing?.status ?? 'open',
        detail: clampStr(input.detail ?? existing?.detail, 2000),
        expectedAnswer: clampStr(input.expectedAnswer ?? existing?.expectedAnswer, 2000),
        retrievalScore: clampNum(input.retrievalScore ?? existing?.retrievalScore, 0, 5, 0),
        correctnessScore: clampNum(input.correctnessScore ?? existing?.correctnessScore, 0, 5, 0),
        citationAccurate: Boolean(input.citationAccurate ?? existing?.citationAccurate ?? false),
        grounded: Boolean(input.grounded ?? existing?.grounded ?? false),
        hallucination: Boolean(input.hallucination ?? existing?.hallucination ?? false),
        latencyMs: clampNum(input.latencyMs ?? existing?.latencyMs, 0, 600000, 0),
        costUsd: clampNum(input.costUsd ?? existing?.costUsd, 0, 100, 0),
        feedback: clampStr(input.feedback ?? existing?.feedback, 1000),
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      setProjectItemOverrides((prev) => mergeById(prev, [record]));

      if (isCloudMode && user) {
        const ref = doc(db, 'users', user.uid, 'projectItems', id);
        const exists = hasCloudId('projectItems', id);
        await handleCloudMutation(
          async () => {
            const body = {
              itemType: record.itemType,
              title: record.title,
              status: record.status,
              detail: record.detail || '',
              expectedAnswer: record.expectedAnswer || '',
              retrievalScore: record.retrievalScore ?? 0,
              correctnessScore: record.correctnessScore ?? 0,
              citationAccurate: Boolean(record.citationAccurate),
              grounded: Boolean(record.grounded),
              hallucination: Boolean(record.hallucination),
              latencyMs: record.latencyMs ?? 0,
              costUsd: record.costUsd ?? 0,
              feedback: record.feedback || '',
              updatedAt: serverTimestamp(),
            };
            if (exists) await updateDoc(ref, body);
            else {
              await setDoc(ref, {
                ownerId: user.uid,
                id,
                projectId: record.projectId,
                ...body,
                createdAt: serverTimestamp(),
              });
              markCloudId('projectItems', id);
            }
          },
          exists ? OperationType.UPDATE : OperationType.CREATE,
          `users/${user.uid}/projectItems/${id}`
        );
      }
      return record;
    },
    [projectItems, isCloudMode, user, handleCloudMutation]
  );

  const deleteProjectItem = useCallback(
    async (id: string) => {
      setProjectItemOverrides((prev) => prev.filter((i) => i.id !== id));
      if (isCloudMode && user && hasCloudId('projectItems', id)) {
        await handleCloudMutation(
          async () => {
            await deleteDoc(doc(db, 'users', user.uid, 'projectItems', id));
            unmarkCloudId('projectItems', id);
          },
          OperationType.DELETE,
          `users/${user.uid}/projectItems/${id}`
        );
      }
    },
    [isCloudMode, user, handleCloudMutation]
  );

  const saveNote = useCallback(
    async (input: Partial<LearningNote> & { title: string; category: string }): Promise<LearningNote> => {
      const uid = isCloudMode && user ? user.uid : 'local-user';
      const id = input.id || makeId('note');
      const existing = notes.find((n) => n.id === id);
      const now = new Date().toISOString();
      const record: LearningNote = {
        ownerId: uid,
        id,
        title: clampStr(input.title, 200),
        description: clampStr(input.description ?? existing?.description, 15000),
        category: clampStr(input.category, 80),
        tags: clampList(input.tags ?? existing?.tags, 12, 40),
        linkedTopicId: clampStr(input.linkedTopicId ?? existing?.linkedTopicId, 128),
        linkedProjectId: clampStr(input.linkedProjectId ?? existing?.linkedProjectId, 128),
        codeBlock: clampStr(input.codeBlock ?? existing?.codeBlock, 12000),
        codeLanguage: clampStr(input.codeLanguage ?? existing?.codeLanguage ?? 'python', 40),
        referenceUrl: clampStr(input.referenceUrl ?? existing?.referenceUrl, 500),
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      setNotes((prev) => mergeById([record], prev));

      if (isCloudMode && user) {
        const ref = doc(db, 'users', user.uid, 'notes', id);
        const exists = hasCloudId('notes', id);
        await handleCloudMutation(
          async () => {
            const body = {
              title: record.title,
              description: record.description || '',
              category: record.category,
              tags: record.tags,
              linkedTopicId: record.linkedTopicId || '',
              linkedProjectId: record.linkedProjectId || '',
              codeBlock: record.codeBlock || '',
              codeLanguage: record.codeLanguage || '',
              referenceUrl: record.referenceUrl || '',
              updatedAt: serverTimestamp(),
            };
            if (exists) await updateDoc(ref, body);
            else {
              await setDoc(ref, { ownerId: user.uid, id, ...body, createdAt: serverTimestamp() });
              markCloudId('notes', id);
            }
          },
          exists ? OperationType.UPDATE : OperationType.CREATE,
          `users/${user.uid}/notes/${id}`
        );
      }
      return record;
    },
    [notes, isCloudMode, user, handleCloudMutation]
  );

  const deleteNote = useCallback(
    async (id: string) => {
      setNotes((prev) => prev.filter((n) => n.id !== id));
      if (isCloudMode && user && hasCloudId('notes', id)) {
        await handleCloudMutation(
          async () => {
            await deleteDoc(doc(db, 'users', user.uid, 'notes', id));
            unmarkCloudId('notes', id);
          },
          OperationType.DELETE,
          `users/${user.uid}/notes/${id}`
        );
      }
    },
    [isCloudMode, user, handleCloudMutation]
  );

  const saveResource = useCallback(
    async (input: Partial<ResourceItem> & { title: string; category: string; url: string }): Promise<ResourceItem> => {
      const uid = isCloudMode && user ? user.uid : 'local-user';
      const id = input.id || makeId('res');
      const existing = resources.find((r) => r.id === id);
      const now = new Date().toISOString();
      const record: ResourceItem = {
        ownerId: uid,
        id,
        title: clampStr(input.title, 200),
        category: clampStr(input.category, 80),
        url: clampStr(input.url, 500),
        description: clampStr(input.description ?? existing?.description, 1000),
        relatedTopic: clampStr(input.relatedTopic ?? existing?.relatedTopic, 160),
        isFree: Boolean(input.isFree ?? existing?.isFree ?? true),
        resourceType: clampStr(input.resourceType ?? existing?.resourceType ?? 'Official Docs', 60),
        completed: Boolean(input.completed ?? existing?.completed ?? false),
        rating: clampNum(input.rating ?? existing?.rating, 0, 5, 0),
        isCustom: Boolean(input.isCustom ?? existing?.isCustom ?? !input.id),
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      setResourceOverrides((prev) => mergeById(prev, [record]));

      if (isCloudMode && user) {
        const ref = doc(db, 'users', user.uid, 'resources', id);
        const exists = hasCloudId('resources', id);
        await handleCloudMutation(
          async () => {
            const body = {
              title: record.title,
              category: record.category,
              url: record.url,
              description: record.description || '',
              relatedTopic: record.relatedTopic || '',
              isFree: record.isFree,
              resourceType: record.resourceType || '',
              completed: record.completed,
              rating: record.rating,
              isCustom: Boolean(record.isCustom),
              updatedAt: serverTimestamp(),
            };
            if (exists) await updateDoc(ref, body);
            else {
              await setDoc(ref, { ownerId: user.uid, id, ...body, createdAt: serverTimestamp() });
              markCloudId('resources', id);
            }
          },
          exists ? OperationType.UPDATE : OperationType.CREATE,
          `users/${user.uid}/resources/${id}`
        );
      }
      return record;
    },
    [resources, isCloudMode, user, handleCloudMutation]
  );

  const deleteResource = useCallback(
    async (id: string) => {
      setResourceOverrides((prev) => prev.filter((r) => r.id !== id));
      if (isCloudMode && user && hasCloudId('resources', id)) {
        await handleCloudMutation(
          async () => {
            await deleteDoc(doc(db, 'users', user.uid, 'resources', id));
            unmarkCloudId('resources', id);
          },
          OperationType.DELETE,
          `users/${user.uid}/resources/${id}`
        );
      }
    },
    [isCloudMode, user, handleCloudMutation]
  );

  const saveDictionaryTerm = useCallback(
    async (
      input: Partial<DictionaryTerm> & { term: string; simpleDef: string; technicalDef: string }
    ): Promise<DictionaryTerm> => {
      const uid = isCloudMode && user ? user.uid : 'local-user';
      const id = input.id || makeId('dict');
      const existing = dictionary.find((d) => d.id === id);
      const now = new Date().toISOString();
      const record: DictionaryTerm = {
        ownerId: uid,
        id,
        term: clampStr(input.term, 120),
        simpleDef: clampStr(input.simpleDef, 1500),
        technicalDef: clampStr(input.technicalDef, 2000),
        example: clampStr(input.example ?? existing?.example, 1500),
        whyItMatters: clampStr(input.whyItMatters ?? existing?.whyItMatters, 1500),
        relatedConcepts: clampList(input.relatedConcepts ?? existing?.relatedConcepts, 15, 60),
        stageId: clampStr(input.stageId ?? existing?.stageId, 64),
        personalNotes: clampStr(input.personalNotes ?? existing?.personalNotes, 3000),
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      setDictionaryOverrides((prev) => mergeById(prev, [record]));

      if (isCloudMode && user) {
        const ref = doc(db, 'users', user.uid, 'dictionary', id);
        const exists = hasCloudId('dictionary', id);
        await handleCloudMutation(
          async () => {
            const body = {
              term: record.term,
              simpleDef: record.simpleDef,
              technicalDef: record.technicalDef,
              example: record.example || '',
              whyItMatters: record.whyItMatters || '',
              relatedConcepts: record.relatedConcepts,
              stageId: record.stageId || '',
              personalNotes: record.personalNotes || '',
              updatedAt: serverTimestamp(),
            };
            if (exists) await updateDoc(ref, body);
            else {
              await setDoc(ref, { ownerId: user.uid, id, ...body, createdAt: serverTimestamp() });
              markCloudId('dictionary', id);
            }
          },
          exists ? OperationType.UPDATE : OperationType.CREATE,
          `users/${user.uid}/dictionary/${id}`
        );
      }
      return record;
    },
    [dictionary, isCloudMode, user, handleCloudMutation]
  );

  const deleteDictionaryTerm = useCallback(
    async (id: string) => {
      setDictionaryOverrides((prev) => prev.filter((d) => d.id !== id));
      if (isCloudMode && user && hasCloudId('dictionary', id)) {
        await handleCloudMutation(
          async () => {
            await deleteDoc(doc(db, 'users', user.uid, 'dictionary', id));
            unmarkCloudId('dictionary', id);
          },
          OperationType.DELETE,
          `users/${user.uid}/dictionary/${id}`
        );
      }
    },
    [isCloudMode, user, handleCloudMutation]
  );

  const saveContentIdea = useCallback(
    async (input: Partial<ContentIdea> & { title: string }): Promise<ContentIdea> => {
      const uid = isCloudMode && user ? user.uid : 'local-user';
      const id = input.id || makeId('vid');
      const existing = contentIdeas.find((c) => c.id === id);
      const now = new Date().toISOString();
      const record: ContentIdea = {
        ownerId: uid,
        id,
        title: clampStr(input.title, 200),
        format: input.format ?? existing?.format ?? 'long',
        researchNotes: clampStr(input.researchNotes ?? existing?.researchNotes, 6000),
        script: clampStr(input.script ?? existing?.script, 15000),
        voiceOverStatus: input.voiceOverStatus ?? existing?.voiceOverStatus ?? 'not_started',
        animationStatus: input.animationStatus ?? existing?.animationStatus ?? 'not_started',
        editingStatus: input.editingStatus ?? existing?.editingStatus ?? 'not_started',
        publishingStatus: input.publishingStatus ?? existing?.publishingStatus ?? 'idea',
        videoUrl: clampStr(input.videoUrl ?? existing?.videoUrl, 500),
        views: clampNum(input.views ?? existing?.views, 0, 1000000000, 0),
        subscribersGained: clampNum(input.subscribersGained ?? existing?.subscribersGained, 0, 100000000, 0),
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      setContentOverrides((prev) => mergeById(prev, [record]));

      if (isCloudMode && user) {
        const ref = doc(db, 'users', user.uid, 'contentIdeas', id);
        const exists = hasCloudId('contentIdeas', id);
        await handleCloudMutation(
          async () => {
            const body = {
              title: record.title,
              format: record.format,
              researchNotes: record.researchNotes || '',
              script: record.script || '',
              voiceOverStatus: record.voiceOverStatus,
              animationStatus: record.animationStatus,
              editingStatus: record.editingStatus,
              publishingStatus: record.publishingStatus,
              videoUrl: record.videoUrl || '',
              views: record.views,
              subscribersGained: record.subscribersGained,
              updatedAt: serverTimestamp(),
            };
            if (exists) await updateDoc(ref, body);
            else {
              await setDoc(ref, { ownerId: user.uid, id, ...body, createdAt: serverTimestamp() });
              markCloudId('contentIdeas', id);
            }
          },
          exists ? OperationType.UPDATE : OperationType.CREATE,
          `users/${user.uid}/contentIdeas/${id}`
        );
      }
      return record;
    },
    [contentIdeas, isCloudMode, user, handleCloudMutation]
  );

  const deleteContentIdea = useCallback(
    async (id: string) => {
      setContentOverrides((prev) => prev.filter((c) => c.id !== id));
      if (isCloudMode && user && hasCloudId('contentIdeas', id)) {
        await handleCloudMutation(
          async () => {
            await deleteDoc(doc(db, 'users', user.uid, 'contentIdeas', id));
            unmarkCloudId('contentIdeas', id);
          },
          OperationType.DELETE,
          `users/${user.uid}/contentIdeas/${id}`
        );
      }
    },
    [isCloudMode, user, handleCloudMutation]
  );

  const saveOpportunity = useCallback(
    async (input: Partial<CareerOpportunity> & { company: string; role: string }): Promise<CareerOpportunity> => {
      const uid = isCloudMode && user ? user.uid : 'local-user';
      const id = input.id || makeId('opp');
      const existing = opportunities.find((o) => o.id === id);
      const now = new Date().toISOString();
      const record: CareerOpportunity = {
        ownerId: uid,
        id,
        company: clampStr(input.company, 160),
        role: clampStr(input.role, 160),
        oppType: clampStr(input.oppType ?? existing?.oppType ?? 'Internship', 60),
        requirements: clampStr(input.requirements ?? existing?.requirements, 3000),
        link: clampStr(input.link ?? existing?.link, 500),
        status: input.status ?? existing?.status ?? 'saved',
        notes: clampStr(input.notes ?? existing?.notes, 3000),
        result: clampStr(input.result ?? existing?.result, 400),
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      setOpportunities((prev) => mergeById([record], prev));

      if (isCloudMode && user) {
        const ref = doc(db, 'users', user.uid, 'opportunities', id);
        const exists = hasCloudId('opportunities', id);
        await handleCloudMutation(
          async () => {
            const body = {
              company: record.company,
              role: record.role,
              oppType: record.oppType || '',
              requirements: record.requirements || '',
              link: record.link || '',
              status: record.status,
              notes: record.notes || '',
              result: record.result || '',
              updatedAt: serverTimestamp(),
            };
            if (exists) await updateDoc(ref, body);
            else {
              await setDoc(ref, { ownerId: user.uid, id, ...body, createdAt: serverTimestamp() });
              markCloudId('opportunities', id);
            }
          },
          exists ? OperationType.UPDATE : OperationType.CREATE,
          `users/${user.uid}/opportunities/${id}`
        );
      }
      return record;
    },
    [opportunities, isCloudMode, user, handleCloudMutation]
  );

  const deleteOpportunity = useCallback(
    async (id: string) => {
      setOpportunities((prev) => prev.filter((o) => o.id !== id));
      if (isCloudMode && user && hasCloudId('opportunities', id)) {
        await handleCloudMutation(
          async () => {
            await deleteDoc(doc(db, 'users', user.uid, 'opportunities', id));
            unmarkCloudId('opportunities', id);
          },
          OperationType.DELETE,
          `users/${user.uid}/opportunities/${id}`
        );
      }
    },
    [isCloudMode, user, handleCloudMutation]
  );

  const saveInterviewQuestion = useCallback(
    async (input: Partial<InterviewQuestion> & { category: string; question: string }): Promise<InterviewQuestion> => {
      const uid = isCloudMode && user ? user.uid : 'local-user';
      const id = input.id || makeId('iq');
      const existing = interviewQuestions.find((q) => q.id === id);
      const now = new Date().toISOString();
      const record: InterviewQuestion = {
        ownerId: uid,
        id,
        category: clampStr(input.category, 80),
        question: clampStr(input.question, 500),
        keyPoints: clampStr(input.keyPoints ?? existing?.keyPoints, 3000),
        myAnswer: clampStr(input.myAnswer ?? existing?.myAnswer, 6000),
        confidence: clampNum(input.confidence ?? existing?.confidence, 0, 5, 0),
        practiced: Boolean(input.practiced ?? existing?.practiced ?? false),
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      setInterviewOverrides((prev) => mergeById(prev, [record]));

      if (isCloudMode && user) {
        const ref = doc(db, 'users', user.uid, 'interviewQuestions', id);
        const exists = hasCloudId('interviewQuestions', id);
        await handleCloudMutation(
          async () => {
            const body = {
              category: record.category,
              question: record.question,
              keyPoints: record.keyPoints || '',
              myAnswer: record.myAnswer || '',
              confidence: record.confidence,
              practiced: record.practiced,
              updatedAt: serverTimestamp(),
            };
            if (exists) await updateDoc(ref, body);
            else {
              await setDoc(ref, { ownerId: user.uid, id, ...body, createdAt: serverTimestamp() });
              markCloudId('interviewQuestions', id);
            }
          },
          exists ? OperationType.UPDATE : OperationType.CREATE,
          `users/${user.uid}/interviewQuestions/${id}`
        );
      }
      return record;
    },
    [interviewQuestions, isCloudMode, user, handleCloudMutation]
  );

  const deleteInterviewQuestion = useCallback(
    async (id: string) => {
      setInterviewOverrides((prev) => prev.filter((q) => q.id !== id));
      if (isCloudMode && user && hasCloudId('interviewQuestions', id)) {
        await handleCloudMutation(
          async () => {
            await deleteDoc(doc(db, 'users', user.uid, 'interviewQuestions', id));
            unmarkCloudId('interviewQuestions', id);
          },
          OperationType.DELETE,
          `users/${user.uid}/interviewQuestions/${id}`
        );
      }
    },
    [isCloudMode, user, handleCloudMutation]
  );

  const saveWeeklyReview = useCallback(
    async (input: Partial<WeeklyReview> & { label: string; learned: string }): Promise<WeeklyReview> => {
      const uid = isCloudMode && user ? user.uid : 'local-user';
      const id = input.id || makeId('rev');
      const existing = weeklyReviews.find((r) => r.id === id);
      const now = new Date().toISOString();
      const record: WeeklyReview = {
        ownerId: uid,
        id,
        label: clampStr(input.label, 120),
        learned: clampStr(input.learned, 4000),
        built: clampStr(input.built ?? existing?.built, 4000),
        problemsSolved: clampStr(input.problemsSolved ?? existing?.problemsSolved, 4000),
        unclearConcepts: clampStr(input.unclearConcepts ?? existing?.unclearConcepts, 4000),
        mistakes: clampStr(input.mistakes ?? existing?.mistakes, 4000),
        toRevise: clampStr(input.toRevise ?? existing?.toRevise, 4000),
        nextTask: clampStr(input.nextTask ?? existing?.nextTask, 1000),
        generatedPlan: clampStr(input.generatedPlan ?? existing?.generatedPlan, 6000),
        hoursStudied: clampNum(input.hoursStudied ?? existing?.hoursStudied, 0, 200, 0),
        topicsStudied: clampNum(input.topicsStudied ?? existing?.topicsStudied, 0, 500, 0),
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      setWeeklyReviews((prev) => mergeById([record], prev));

      if (isCloudMode && user) {
        const ref = doc(db, 'users', user.uid, 'weeklyReviews', id);
        const exists = hasCloudId('weeklyReviews', id);
        await handleCloudMutation(
          async () => {
            const body = {
              label: record.label,
              learned: record.learned,
              built: record.built || '',
              problemsSolved: record.problemsSolved || '',
              unclearConcepts: record.unclearConcepts || '',
              mistakes: record.mistakes || '',
              toRevise: record.toRevise || '',
              nextTask: record.nextTask || '',
              generatedPlan: record.generatedPlan || '',
              hoursStudied: record.hoursStudied ?? 0,
              topicsStudied: record.topicsStudied ?? 0,
              updatedAt: serverTimestamp(),
            };
            if (exists) await updateDoc(ref, body);
            else {
              await setDoc(ref, { ownerId: user.uid, id, ...body, createdAt: serverTimestamp() });
              markCloudId('weeklyReviews', id);
            }
          },
          exists ? OperationType.UPDATE : OperationType.CREATE,
          `users/${user.uid}/weeklyReviews/${id}`
        );
      }
      return record;
    },
    [weeklyReviews, isCloudMode, user, handleCloudMutation]
  );

  const deleteWeeklyReview = useCallback(
    async (id: string) => {
      setWeeklyReviews((prev) => prev.filter((r) => r.id !== id));
      if (isCloudMode && user && hasCloudId('weeklyReviews', id)) {
        await handleCloudMutation(
          async () => {
            await deleteDoc(doc(db, 'users', user.uid, 'weeklyReviews', id));
            unmarkCloudId('weeklyReviews', id);
          },
          OperationType.DELETE,
          `users/${user.uid}/weeklyReviews/${id}`
        );
      }
    },
    [isCloudMode, user, handleCloudMutation]
  );

  const logStudySession = useCallback(
    async (input: Omit<StudySession, 'ownerId' | 'id' | 'createdAt'>): Promise<StudySession> => {
      const uid = isCloudMode && user ? user.uid : 'local-user';
      const id = makeId('sess');
      const now = new Date().toISOString();
      const record: StudySession = {
        ownerId: uid,
        id,
        topicId: clampStr(input.topicId, 128),
        topicTitle: clampStr(input.topicTitle, 200),
        minutes: clampNum(input.minutes, 1, 720, 30),
        category: clampStr(input.category, 60) || 'Learning',
        note: clampStr(input.note, 1000),
        sessionDate: clampStr(input.sessionDate, 32),
        createdAt: now,
      };
      setStudySessions((prev) => [record, ...prev]);

      if (isCloudMode && user) {
        const ref = doc(db, 'users', user.uid, 'studySessions', id);
        await handleCloudMutation(
          async () => {
            await setDoc(ref, {
              ownerId: user.uid,
              id,
              topicId: record.topicId || '',
              topicTitle: record.topicTitle || '',
              minutes: record.minutes,
              category: record.category,
              note: record.note || '',
              sessionDate: record.sessionDate,
              createdAt: serverTimestamp(),
            });
            markCloudId('studySessions', id);
          },
          OperationType.CREATE,
          `users/${user.uid}/studySessions/${id}`
        );
      }

      // Also bump timeSpentMinutes on linked topic if provided
      if (record.topicId) {
        const current = topicProgress[record.topicId]?.timeSpentMinutes || 0;
        await saveTopicProgress(record.topicId, {
          timeSpentMinutes: current + record.minutes,
          lastStudiedAt: now,
        });
      }
      return record;
    },
    [isCloudMode, user, handleCloudMutation, topicProgress, saveTopicProgress]
  );

  const deleteStudySession = useCallback(
    async (id: string) => {
      setStudySessions((prev) => prev.filter((s) => s.id !== id));
      if (isCloudMode && user && hasCloudId('studySessions', id)) {
        await handleCloudMutation(
          async () => {
            await deleteDoc(doc(db, 'users', user.uid, 'studySessions', id));
            unmarkCloudId('studySessions', id);
          },
          OperationType.DELETE,
          `users/${user.uid}/studySessions/${id}`
        );
      }
    },
    [isCloudMode, user, handleCloudMutation]
  );

  const signInWithGoogle = useCallback(async () => {
    setLastSyncError(null);
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    const local = loadLocalSnapshot();
    setProfile(local.profile);
    setTopicProgress(local.topicProgress);
    setCustomTopics(local.customTopics);
    setTasks(local.tasks);
    setProjectOverrides(local.projects);
    setProjectItemOverrides(local.projectItems);
    setNotes(local.notes);
    setResourceOverrides(local.resources);
    setDictionaryOverrides(local.dictionary);
    setContentOverrides(local.contentIdeas);
    setOpportunities(local.opportunities);
    setInterviewOverrides(local.interviewQuestions);
    setWeeklyReviews(local.weeklyReviews);
    setStudySessions(local.studySessions);
    setSyncState('local');
  }, []);

  const exportBackupJson = useCallback(() => {
    const bundle: HQDataBundle = {
      version: 1,
      exportedAt: new Date().toISOString(),
      profile,
      topicProgress,
      customTopics,
      tasks,
      projects: projectOverrides,
      projectItems: projectItemOverrides,
      notes,
      resources: resourceOverrides,
      dictionary: dictionaryOverrides,
      contentIdeas: contentOverrides,
      opportunities,
      interviewQuestions: interviewOverrides,
      weeklyReviews,
      studySessions,
    };
    return JSON.stringify(bundle, null, 2);
  }, [
    profile,
    topicProgress,
    customTopics,
    tasks,
    projectOverrides,
    projectItemOverrides,
    notes,
    resourceOverrides,
    dictionaryOverrides,
    contentOverrides,
    opportunities,
    interviewOverrides,
    weeklyReviews,
    studySessions,
  ]);

  const importBackupJson = useCallback(
    async (jsonText: string): Promise<{ ok: boolean; message: string }> => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<HQDataBundle>;
        if (!parsed || typeof parsed !== 'object' || !parsed.profile) {
          return { ok: false, message: 'Invalid backup file: missing profile object.' };
        }
        const nextProfile: UserProfile = {
          ...DEFAULT_PROFILE,
          ...parsed.profile,
          ownerId: isCloudMode && user ? user.uid : 'local-user',
          onboardingCompleted: true,
        };
        setProfile(nextProfile);
        if (parsed.topicProgress) setTopicProgress(parsed.topicProgress);
        if (Array.isArray(parsed.customTopics)) setCustomTopics(parsed.customTopics);
        if (Array.isArray(parsed.tasks)) setTasks(parsed.tasks);
        if (Array.isArray(parsed.projects)) setProjectOverrides(parsed.projects);
        if (Array.isArray(parsed.projectItems)) setProjectItemOverrides(parsed.projectItems);
        if (Array.isArray(parsed.notes)) setNotes(parsed.notes);
        if (Array.isArray(parsed.resources)) setResourceOverrides(parsed.resources);
        if (Array.isArray(parsed.dictionary)) setDictionaryOverrides(parsed.dictionary);
        if (Array.isArray(parsed.contentIdeas)) setContentOverrides(parsed.contentIdeas);
        if (Array.isArray(parsed.opportunities)) setOpportunities(parsed.opportunities);
        if (Array.isArray(parsed.interviewQuestions)) setInterviewOverrides(parsed.interviewQuestions);
        if (Array.isArray(parsed.weeklyReviews)) setWeeklyReviews(parsed.weeklyReviews);
        if (Array.isArray(parsed.studySessions)) setStudySessions(parsed.studySessions);

        if (isCloudMode && user) {
          await updateProfile(nextProfile);
          // Sync imported records in bounded chunks to avoid large batches
          const uid = user.uid;
          const syncList = async (sub: string, items: Array<Record<string, unknown>>, idKey = 'id') => {
            const slice = items.slice(0, 120);
            for (let i = 0; i < slice.length; i += 25) {
              const batch = writeBatch(db);
              for (const raw of slice.slice(i, i + 25)) {
                const docId = clampStr(String(raw[idKey] || makeId(sub)), 120).replace(/[^a-zA-Z0-9_-]/g, '');
                if (!docId) continue;
                const ref = doc(db, 'users', uid, sub, docId);
                const clean: Record<string, unknown> = { ...raw, ownerId: uid, updatedAt: serverTimestamp() };
                if (sub === 'studySessions') {
                  delete clean.updatedAt;
                }
                if (sub !== 'topicProgress') {
                  clean.createdAt = serverTimestamp();
                  clean.id = docId;
                } else {
                  clean.topicId = docId;
                }
                batch.set(ref, clean);
                markCloudId(sub, docId);
              }
              await batch.commit();
            }
          };

          setSyncState('saving');
          if (parsed.topicProgress) {
            await syncList('topicProgress', Object.values(parsed.topicProgress) as unknown as Array<Record<string, unknown>>, 'topicId');
          }
          if (Array.isArray(parsed.tasks)) await syncList('tasks', parsed.tasks as unknown as Array<Record<string, unknown>>);
          if (Array.isArray(parsed.notes)) await syncList('notes', parsed.notes as unknown as Array<Record<string, unknown>>);
          if (Array.isArray(parsed.projects)) await syncList('projects', parsed.projects as unknown as Array<Record<string, unknown>>);
          setSyncState('synced');
          setLastSavedAt(new Date().toISOString());
        }

        return { ok: true, message: 'Backup restored successfully.' };
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Failed to parse JSON backup.',
        };
      }
    },
    [isCloudMode, user, updateProfile]
  );

  const resetAllProgress = useCallback(async () => {
    setTopicProgress({});
    setCustomTopics([]);
    setTasks([]);
    setProjectOverrides([]);
    setProjectItemOverrides([]);
    setNotes([]);
    setResourceOverrides([]);
    setDictionaryOverrides([]);
    setContentOverrides([]);
    setOpportunities([]);
    setInterviewOverrides([]);
    setWeeklyReviews([]);
    setStudySessions([]);
    const resetProfile: UserProfile = {
      ...DEFAULT_PROFILE,
      ownerId: isCloudMode && user ? user.uid : 'local-user',
      email: profile.email,
      name: profile.name,
      onboardingCompleted: true,
    };
    setProfile(resetProfile);

    if (isCloudMode && user) {
      setSyncState('saving');
      try {
        const subNames = [
          'topicProgress',
          'customTopics',
          'tasks',
          'projects',
          'projectItems',
          'notes',
          'resources',
          'dictionary',
          'contentIdeas',
          'opportunities',
          'interviewQuestions',
          'weeklyReviews',
          'studySessions',
        ];
        for (const sub of subNames) {
          const ids = Array.from(cloudIdsRef.current[sub] || []);
          for (let i = 0; i < ids.length; i += 25) {
            const batch = writeBatch(db);
            for (const id of ids.slice(i, i + 25)) {
              batch.delete(doc(db, 'users', user.uid, sub, id));
            }
            await batch.commit();
          }
          cloudIdsRef.current[sub] = new Set();
        }
        await updateProfile(resetProfile);
        setSyncState('synced');
      } catch (err) {
        setSyncState('error');
        setLastSyncError(err instanceof Error ? err.message : String(err));
      }
    } else {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
      setLastSavedAt(new Date().toISOString());
    }
  }, [isCloudMode, user, profile.email, profile.name, updateProfile]);

  const syncNow = useCallback(async () => {
    if (!isCloudMode || !user) return;
    await loadCloudData(user.uid, user.email, user.displayName);
  }, [isCloudMode, user, loadCloudData]);

  const value: HQContextValue = {
    user,
    authReady,
    syncState,
    lastSyncError,
    lastSavedAt,
    isCloudMode,
    activeNav,
    setActiveNav,
    selectedTopicId,
    setSelectedTopicId,
    openTopic,
    selectedProjectId,
    setSelectedProjectId,
    profile,
    updateProfile,
    stages,
    allTopics,
    topicsById,
    topicProgress,
    customTopics,
    saveTopicProgress,
    saveCustomTopic,
    deleteCustomTopic,
    tasks,
    addTask,
    updateTask,
    deleteTask,
    projects,
    saveProject,
    deleteProject,
    projectItems,
    saveProjectItem,
    deleteProjectItem,
    notes,
    saveNote,
    deleteNote,
    resources,
    saveResource,
    deleteResource,
    dictionary,
    saveDictionaryTerm,
    deleteDictionaryTerm,
    contentIdeas,
    saveContentIdea,
    deleteContentIdea,
    opportunities,
    saveOpportunity,
    deleteOpportunity,
    interviewQuestions,
    saveInterviewQuestion,
    deleteInterviewQuestion,
    weeklyReviews,
    saveWeeklyReview,
    deleteWeeklyReview,
    studySessions,
    logStudySession,
    deleteStudySession,
    signInWithGoogle,
    signOut,
    exportBackupJson,
    importBackupJson,
    resetAllProgress,
    syncNow,
  };

  return <HQContext.Provider value={value}>{children}</HQContext.Provider>;
};

export function useHQ(): HQContextValue {
  const ctx = useContext(HQContext);
  if (!ctx) throw new Error('useHQ must be used inside HQProvider');
  return ctx;
}
