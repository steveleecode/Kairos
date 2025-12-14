import express from 'express';
import { createOAuth2Client, SCOPES } from './auth.js';
import { getCalendar } from './calendar.js';
import { generateWeeklyEvents } from './recurrence.js';
import { MasterTask, parseMasterTaskFromQuery } from './masterTask.js';

export const router = express.Router();

router.get('/auth', (req, res) => {
  try {
    const oauth2Client = createOAuth2Client();
    const url = oauth2Client.generateAuthUrl({ access_type: 'offline', scope: SCOPES });
    res.redirect(url);
  } catch (err) {
    res.status(500).send(String(err));
  }
});

router.get('/auth/callback', async (req, res) => {
  try {
    const oauth2Client = createOAuth2Client();
    const { tokens } = await oauth2Client.getToken(req.query.code as string);
    (req as any).session!.token = tokens.access_token;
  // Redirect to a small page that exposes the token in the URL so the extension can capture it
  res.redirect(`/auth/success?token=${encodeURIComponent(tokens.access_token ?? '')}`);
  } catch (err) {
    res.status(500).send(String(err));
  }
});

router.get('/auth/success', (req, res) => {
  const token = (req.query.token as string) || '';
  // A tiny page showing the token in the URL so extensions can read it
  res.send(`<!doctype html><html><head><meta charset="utf-8"><title>Auth Success</title></head><body>
  <h2>Authentication Successful</h2>
  <p>You can close this window. The extension should have captured the token automatically.</p>
  <pre id="token">${token}</pre>
  </body></html>`);
});

router.get('/session', (req, res) => {
  const token = (req as any).session?.token as string | undefined;
  res.json({ authenticated: Boolean(token), token: token ?? null });
});

router.get('/create', async (req, res) => {
  // Allow passing a token via query param (e.g. from an extension), otherwise use session
  const accessToken = (req.query.token as string) || (req as any).session?.token;
  if (!accessToken) {
    res.status(401).send('Not authenticated. Visit /auth first.');
    return;
  }

  const calendar = getCalendar(accessToken);

  // Parse the query into a MasterTask; supports masterTask JSON or query args
  const masterTask = parseMasterTaskFromQuery(req.query as any);

  const startDate = masterTask.startDate ? new Date(masterTask.startDate) : new Date();
  const endDate = masterTask.endDate ? new Date(masterTask.endDate) : new Date(Date.now() + 14 * 86400000);

  const dates = generateWeeklyEvents(startDate, endDate, masterTask.daysOfWeek);

  const [startHour, startMinute] = masterTask.startTime.split(':').map((s: string) => parseInt(s, 10));
  const [endHour, endMinute] = masterTask.endTime.split(':').map((s: string) => parseInt(s, 10));

  const created: any[] = [];

  for (let i = 0; i < dates.length; i++) {
    const start = new Date(dates[i]);
    start.setHours(startHour || 0, startMinute || 0, 0, 0);

    const end = new Date(start);
    end.setHours(endHour || startHour || 0, endMinute || startMinute || 0, 0, 0);

    const resp = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: {
        summary: masterTask.title,
        description: masterTask.description,
        start: { dateTime: start.toISOString() },
        end: { dateTime: end.toISOString() },
        extendedProperties: {
          private: {
            app: masterTask.app || 'smart-calendar',
            masterTaskId: masterTask.id,
            sequenceIndex: String(i),
          },
        },
      },
    });

    created.push({ id: resp.data?.id, start: start.toISOString(), end: end.toISOString() });
  }

  res.json({ status: 'ok', created });
});

// List master tasks: group events by extendedProperties.private.masterTaskId
router.get('/tasks', async (req, res) => {
  const accessToken = (req.query.token as string) || (req as any).session?.token;
  if (!accessToken) {
    res.status(401).send('Not authenticated');
    return;
  }

  const calendar = getCalendar(accessToken);
  const timeMin = new Date(Date.now() - 365 * 86400000).toISOString();
  const timeMax = new Date(Date.now() + 365 * 86400000).toISOString();

  const tasks: Record<string, { id: string; title?: string; count: number; sampleStart?: string }> = {};
  let pageToken: string | undefined = undefined;

  try {
    do {
      const resp: any = await calendar.events.list({
        calendarId: 'primary',
        timeMin,
        timeMax,
        singleEvents: true,
        orderBy: 'startTime',
        pageToken,
        maxResults: 250,
      });

      const items = resp.data.items || [];
      for (const it of items) {
        const master = it.extendedProperties?.private?.masterTaskId;
        if (!master) continue;
        if (!tasks[master]) tasks[master] = { id: master, title: it.summary, count: 0, sampleStart: it.start?.dateTime || it.start?.date };
        tasks[master].count += 1;
      }

      pageToken = resp.data.nextPageToken || undefined;
    } while (pageToken);

    res.json({ status: 'ok', tasks: Object.values(tasks) });
  } catch (err) {
    res.status(500).json({ status: 'error', message: String(err) });
  }
});

// Delete all events for a master task
router.delete('/tasks/:id', async (req, res) => {
  const accessToken = (req.query.token as string) || (req as any).session?.token;
  if (!accessToken) {
    res.status(401).send('Not authenticated');
    return;
  }

  const masterId = req.params.id;
  const calendar = getCalendar(accessToken);
  let pageToken: string | undefined = undefined;
  const deleted: string[] = [];

  try {
    // Use privateExtendedProperty filter to list only matching events where supported
    do {
      const resp: any = await calendar.events.list({
        calendarId: 'primary',
        privateExtendedProperty: [`masterTaskId=${masterId}`] as any,
        singleEvents: true,
        pageToken,
        maxResults: 250,
      });

      const items = resp.data.items || [];
      for (const it of items) {
        if (it.id) {
          await calendar.events.delete({ calendarId: 'primary', eventId: it.id });
          deleted.push(it.id);
        }
      }

      pageToken = resp.data.nextPageToken || undefined;
    } while (pageToken);

    res.json({ status: 'ok', deleted });
  } catch (err) {
    res.status(500).json({ status: 'error', message: String(err) });
  }
});
