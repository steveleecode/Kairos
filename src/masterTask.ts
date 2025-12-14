export interface MasterTask {
  id: string;
  title: string;
  description?: string;
  startTime: string; // 'HH:mm'
  endTime: string; // 'HH:mm'
  daysOfWeek: number[]; // 0-6
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  app?: string;
}

export function parseMasterTaskFromQuery(q: Record<string, any>): MasterTask {
  const id = (q.masterTaskId || q.masterTask?.id || 'demo-task') as string;
  const title = (q.summary || q.title || 'Study Physics') as string;
  const startTime = (q.startTime || q.start || '16:00') as string;
  const endTime = (q.endTime || q.end || '18:00') as string;
  const startDate = (q.startDate || q.sdate) as string | undefined;
  const endDate = (q.endDate || q.edate) as string | undefined;
  const app = (q.app || 'smart-calendar') as string;

  const daysRaw = (q.days || q.daysOfWeek || q.d) as string | string[] | undefined;
  let daysOfWeek: number[] = [1, 3, 5];
  if (typeof daysRaw === 'string') {
    daysOfWeek = daysRaw.split(',').map((s) => parseInt(s.trim(), 10)).filter((n) => !Number.isNaN(n));
  } else if (Array.isArray(daysRaw)) {
    daysOfWeek = daysRaw.map((s: any) => parseInt(String(s).trim(), 10)).filter((n) => !Number.isNaN(n));
  }

  return {
    id,
    title,
    description: q.description,
    startTime,
    endTime,
    daysOfWeek,
    startDate,
    endDate,
    app,
  };
}
