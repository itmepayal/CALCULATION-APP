export type GradeBand = { minPercentage: number; grade: string; gradePoint?: number };
export type CreditGrade = { credits: number; gradePoint: number; id?: string };
export type SemesterGrade = { credits: number; gpa: number; id?: string };
export type MarksSubject = { obtained: number; maximum: number; id?: string };

function finite(value: number, label: string): number {
  if (!Number.isFinite(value)) throw new Error(`${label} must be a finite number`);
  return value;
}

function positive(value: number, label: string): number {
  finite(value, label);
  if (value <= 0) throw new Error(`${label} must be greater than zero`);
  return value;
}

function uniqueIds<T extends { id?: string }>(rows: readonly T[], label: string): void {
  const ids = rows.flatMap((row) => row.id ? [row.id.trim()] : []);
  if (ids.some((id) => !id) || new Set(ids).size !== ids.length) throw new Error(`${label} contains a blank or duplicate ID`);
}

function weightedAverage(total: number, denominator: number, label: string): number {
  const value = total / denominator;
  if (!Number.isFinite(value)) throw new Error(`${label} is outside the supported numeric range`);
  return value;
}

export function calculateCreditWeightedGpa(rows: readonly CreditGrade[]): { gpa: number; totalCredits: number } {
  if (!rows.length) throw new Error("Enter at least one graded course");
  uniqueIds(rows, "Courses");
  let weighted = 0;
  let credits = 0;
  for (const row of rows) {
    const credit = positive(row.credits, "Course credits");
    const point = finite(row.gradePoint, "Grade point");
    if (point < 0) throw new Error("Grade point cannot be negative");
    weighted += credit * point;
    credits += credit;
  }
  positive(credits, "Total credits");
  return { gpa: weightedAverage(weighted, credits, "GPA"), totalCredits: credits };
}

export function calculateCreditWeightedCgpa(rows: readonly SemesterGrade[]): { cgpa: number; totalCredits: number } {
  if (!rows.length) throw new Error("Enter at least one completed semester");
  uniqueIds(rows, "Semesters");
  let weighted = 0;
  let credits = 0;
  for (const row of rows) {
    const credit = positive(row.credits, "Semester credits");
    const gpa = finite(row.gpa, "Semester GPA");
    if (gpa < 0) throw new Error("Semester GPA cannot be negative");
    weighted += credit * gpa;
    credits += credit;
  }
  return { cgpa: weightedAverage(weighted, positive(credits, "Total credits"), "CGPA"), totalCredits: credits };
}

export function calculateMarksPercentage(obtained: number, maximum: number): number {
  const score = finite(obtained, "Obtained marks");
  const total = positive(maximum, "Maximum marks");
  if (score < 0) throw new Error("Obtained marks cannot be negative");
  if (score > total) throw new Error("Obtained marks cannot exceed maximum marks");
  return weightedAverage(score / total * 100, 1, "Percentage");
}

export function calculateCombinedMarksPercentage(rows: readonly MarksSubject[]): number {
  if (!rows.length) throw new Error("Enter at least one subject");
  uniqueIds(rows, "Subjects");
  let obtained = 0;
  let maximum = 0;
  for (const row of rows) {
    const score = finite(row.obtained, "Obtained marks");
    const total = positive(row.maximum, "Maximum marks");
    if (score < 0 || score > total) throw new Error("Subject marks must be between zero and the maximum");
    obtained += score;
    maximum += total;
  }
  return calculateMarksPercentage(obtained, maximum);
}

export function calculateWeightedScore(rows: readonly { score: number; weight: number }[]): number {
  if (!rows.length) throw new Error("Enter at least one weighted score");
  let weighted = 0;
  let weightTotal = 0;
  for (const row of rows) {
    const score = finite(row.score, "Score");
    if (score < 0 || score > 100) throw new Error("Score must be between 0 and 100");
    const weight = finite(row.weight, "Weight");
    if (weight < 0) throw new Error("Weight cannot be negative");
    weighted += score * weight;
    weightTotal += weight;
  }
  return weightedAverage(weighted, positive(weightTotal, "Total weight"), "Weighted score");
}

export function gradeForPercentage(percentage: number, scale: readonly GradeBand[]): GradeBand {
  const pct = finite(percentage, "Percentage");
  if (pct < 0 || pct > 100) throw new Error("Percentage must be between 0 and 100");
  if (!scale.length) throw new Error("A grading scale must be configured");
  const sorted = [...scale].sort((a, b) => b.minPercentage - a.minPercentage);
  if (sorted.some((band, i) => !Number.isFinite(band.minPercentage) || band.minPercentage < 0 || band.minPercentage > 100 || !band.grade.trim() || (band.gradePoint !== undefined && (!Number.isFinite(band.gradePoint) || band.gradePoint < 0)) || (i > 0 && band.minPercentage === sorted[i - 1].minPercentage)) || sorted[sorted.length - 1].minPercentage !== 0) {
    throw new Error("Grading scale has invalid or duplicate boundaries");
  }
  const grade = sorted.find((band) => pct >= band.minPercentage);
  if (!grade) throw new Error("Grading scale does not cover this percentage");
  return grade;
}

export const EXAMPLE_PERCENTAGE_SCALE: readonly GradeBand[] = [
  { minPercentage: 90, grade: "A+" },
  { minPercentage: 80, grade: "A" },
  { minPercentage: 70, grade: "B" },
  { minPercentage: 60, grade: "C" },
  { minPercentage: 50, grade: "D" },
  { minPercentage: 0, grade: "F" },
];

export function attendancePercentage(attended: number, held: number): number {
  const present = finite(attended, "Classes attended");
  const total = positive(held, "Classes held");
  if (present < 0 || present > total) throw new Error("Classes attended must be between zero and classes held");
  return weightedAverage(present / total * 100, 1, "Attendance percentage");
}
