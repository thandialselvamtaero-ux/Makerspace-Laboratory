import {
  ExperimentId,
  ExperimentRecord,
  ObservationRow,
  StudentProfile,
  TableColumn,
} from '../types/lab';

const STORAGE_KEY_RECORDS = 'makerspace_vlab_records_v1';
const STORAGE_KEY_PROFILE = 'makerspace_vlab_student_profile_v1';

export const DEFAULT_STUDENT_PROFILE: StudentProfile = {
  name: 'Alex Morgan',
  rollNumber: 'ME2026-042',
  department: 'Mechanical & Manufacturing Engineering',
  institution: 'Institute of Engineering & Makerspace Technology',
  course: 'Makerspace Engineering Practice (ME-104L)',
  semester: 'Semester II',
};

export function loadStudentProfile(): StudentProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PROFILE);
    if (!raw) return DEFAULT_STUDENT_PROFILE;
    return { ...DEFAULT_STUDENT_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_STUDENT_PROFILE;
  }
}

export function saveStudentProfile(profile: StudentProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function createEmptyRecord(experimentId: ExperimentId): ExperimentRecord {
  return {
    experimentId,
    openedAt: null,
    lastUpdatedAt: null,
    completed: false,
    observations: [],
    conclusion: '',
    revealedVivaIds: [],
  };
}

export function loadAllRecords(
  experimentIds: ExperimentId[]
): Record<ExperimentId, ExperimentRecord> {
  const base = {} as Record<ExperimentId, ExperimentRecord>;
  for (const id of experimentIds) {
    base[id] = createEmptyRecord(id);
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY_RECORDS);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<Record<ExperimentId, ExperimentRecord>>;
    for (const id of experimentIds) {
      if (parsed[id]) {
        base[id] = {
          ...createEmptyRecord(id),
          ...parsed[id],
        };
      }
    }
    return base;
  } catch {
    return base;
  }
}

export function saveAllRecords(
  records: Record<ExperimentId, ExperimentRecord>
): void {
  try {
    localStorage.setItem(STORAGE_KEY_RECORDS, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors
  }
}

export function exportObservationsToCSV(
  experimentTitle: string,
  columns: TableColumn[],
  rows: ObservationRow[]
): void {
  const headers = [
    'Trial No.',
    'Timestamp',
    'Source',
    ...columns.map((c) => (c.unit ? `${c.label} (${c.unit})` : c.label)),
  ];

  const escapeCsv = (val: string | number | undefined): string => {
    const str = val === undefined ? '' : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.map(escapeCsv).join(','),
    ...rows.map((r) =>
      [
        r.trialNo,
        r.timestamp,
        r.isSample ? 'Sample Demo Data' : 'Recorded Trial',
        ...columns.map((c) => r.data[c.key] ?? ''),
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = experimentTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  link.href = url;
  link.download = `${slug}-observations.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
