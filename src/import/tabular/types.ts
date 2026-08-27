export interface ColumnMapping {
  /** Column header or index for subject name */
  subject: string | number;
  teacher: string | number;
  students: string | number;
  duration?: string | number;
  /** Weekly repeat count (HoursPerWeek); expands into multiple activities */
  count?: string | number;
  activityId?: string | number;
  room?: string | number;
}

export interface TabularActivityRow {
  activityId?: string;
  subject: string;
  teacher: string;
  students: string;
  duration: number;
  room?: string;
}

export interface TabularParseResult {
  headers: string[];
  rows: Record<string, string>[];
}
