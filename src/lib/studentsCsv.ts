import type { Department } from "@/types";
import type { StudentDoc } from "@/integrations/firebase";

export type ParsedStudentRow = Omit<StudentDoc, "createdAt" | "updatedAt">;

type RawRow = Record<string, string | undefined>;

function normalizeHeader(h: string) {
  return h.trim().toLowerCase().replace(/\s+/g, "_");
}

function parseCsvText(csvText: string): { headers: string[]; rows: string[][] } {
  const text = csvText.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const rows: string[][] = [];

  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (inQuotes) {
      if (char === '"') {
        const next = text[i + 1];
        if (next === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
      continue;
    }

    if (char === ",") {
      row.push(field);
      field = "";
      continue;
    }

    if (char === "\n") {
      row.push(field);
      field = "";
      const isEmptyRow = row.every((cell) => (cell ?? "").trim() === "");
      if (!isEmptyRow) rows.push(row);
      row = [];
      continue;
    }

    field += char;
  }

  // last field
  row.push(field);
  const isEmptyRow = row.every((cell) => (cell ?? "").trim() === "");
  if (!isEmptyRow) rows.push(row);

  if (rows.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = rows[0].map((h) => normalizeHeader(h));
  const dataRows = rows.slice(1);
  return { headers, rows: dataRows };
}

function getCell(row: RawRow, ...keys: string[]): string | undefined {
  for (const k of keys) {
    const v = row[normalizeHeader(k)];
    if (v !== undefined && v.trim() !== "") return v.trim();
  }
  return undefined;
}

function normalizeDepartment(value: string): Department | null {
  const v = value.trim().toUpperCase();
  const map: Record<string, Department> = {
    CS: "CS",
    CSE: "CS",
    EC: "EC",
    ECE: "EC",
    ME: "ME",
    MECH: "ME",
    CE: "CE",
    CIVIL: "CE",
    EE: "EE",
    EEE: "EE",
    IT: "IT",
  };
  return map[v] ?? null;
}

export async function parseStudentsCsvFile(file: File): Promise<{
  students: ParsedStudentRow[];
  errors: string[];
  preview: ParsedStudentRow[];
}> {
  const text = await file.text();
  const { headers, rows } = parseCsvText(text);

  const errors: string[] = [];
  if (headers.length === 0) {
    return { students: [], errors: ["CSV appears empty."], preview: [] };
  }

  const normalizedHeaders = new Set(headers);
  const requiredAny = [
    ["rollNumber", "roll_number", "rollno", "roll_no", "regno", "reg_no"],
    ["name", "student_name", "full_name"],
    ["department", "dept", "branch"],
    ["year", "yr"],
  ];

  // quick check: ensure we can map required headers
  for (const group of requiredAny) {
    const has = group.some((k) => normalizedHeaders.has(normalizeHeader(k)));
    if (!has) {
      errors.push(`Missing required column: one of [${group.join(", ")}]`);
    }
  }

  const result: ParsedStudentRow[] = [];

  rows.forEach((cells, index) => {
    const raw: RawRow = {};
    headers.forEach((h, i) => {
      raw[h] = cells[i];
    });

    const rowNum = index + 2; // header is line 1
    const rollNumber = getCell(raw, "rollNumber", "roll_number", "rollno", "roll_no", "regno", "reg_no");
    const name = getCell(raw, "name", "student_name", "full_name");
    const deptRaw = getCell(raw, "department", "dept", "branch");
    const yearRaw = getCell(raw, "year", "yr");
    const subject = getCell(raw, "subject", "course", "paper") ?? "";
    const password = getCell(raw, "password", "pass") ?? "student123";
    const email = getCell(raw, "email", "mail");

    if (!rollNumber || !name || !deptRaw || !yearRaw) {
      errors.push(`Row ${rowNum}: missing rollNumber/name/department/year`);
      return;
    }

    const department = normalizeDepartment(deptRaw);
    if (!department) {
      errors.push(`Row ${rowNum}: invalid department '${deptRaw}'`);
      return;
    }

    const year = Number(yearRaw);
    if (!Number.isFinite(year) || year < 1 || year > 6) {
      errors.push(`Row ${rowNum}: invalid year '${yearRaw}'`);
      return;
    }

    result.push({
      rollNumber,
      name,
      department,
      year,
      subject,
      password,
      email,
    });
  });

  // Deduplicate by roll number (last one wins)
  const byRoll = new Map<string, ParsedStudentRow>();
  result.forEach((s) => byRoll.set(s.rollNumber, s));
  const students = Array.from(byRoll.values());

  return {
    students,
    errors,
    preview: students.slice(0, 10),
  };
}
