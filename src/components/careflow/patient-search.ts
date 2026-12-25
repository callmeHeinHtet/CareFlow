import { useEffect, useEffectEvent, useState } from "react";
import type { PatientFilter, PatientResults, PatientRow, PatientSort } from "../../lib/types";
import { patientFromVisit, patientWithoutVisit } from "../../lib/visit-patient";

type Request = {
  query: string;
  offset?: number;
  limit?: number;
  filter?: PatientFilter;
  sort?: PatientSort;
};

export async function searchRecords(request: Request, signal?: AbortSignal): Promise<PatientResults> {
  const response = await fetch("/api/patients/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    cache: "no-store",
    signal,
  });
  if (!response.ok) throw new Error("Search failed");
  return (await response.json()).data;
}

export function usePatientSearch(request: Request | null, version: string, onResults?: (page: PatientResults) => void) {
  const resolved = useEffectEvent((page: PatientResults) => onResults?.(page));
  const [attempt, setAttempt] = useState(0);
  const [response, setResponse] = useState<{ key: string; results?: PatientResults }>();
  const { query, filter, offset, sort, limit } = request ?? {};
  const key = JSON.stringify([query, filter, offset, sort, limit, version, attempt]);

  useEffect(() => {
    if (query === undefined) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const results = await searchRecords({ query, filter, offset, sort, limit }, controller.signal);
        if (controller.signal.aborted) return;
        setResponse({ key, results });
        resolved(results);
      } catch {
        if (!controller.signal.aborted) setResponse({ key });
      }
    }, query && !offset ? 150 : 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [key, query, filter, offset, sort, limit]);

  const current = response?.key === key ? response : undefined;
  return {
    results: current?.results,
    failed: !!current && !current.results,
    retry: () => setAttempt(value => value + 1),
  };
}

export async function loadRecord(row: PatientRow, signal: AbortSignal) {
  const path = row.visitId ? `/api/visits/${row.visitId}` : `/api/patients/${row.id}`;
  const response = await fetch(path, { cache: "no-store", signal });
  if (!response.ok) throw new Error("Could not open the selected record.");
  const { data } = await response.json();
  return row.visitId ? patientFromVisit(data.visit) : patientWithoutVisit(data.patient);
}
