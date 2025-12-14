export interface MasterTask {
  id: string;
  title: string;
  description?: string;
  startTime: string;
  endTime: string;
  daysOfWeek: number[];
  startDate?: string;
  endDate?: string;
  app?: string;
}

export function parseMasterTaskFromQuery(q: Record<string, any>): MasterTask;
