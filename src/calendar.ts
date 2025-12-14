import { google } from 'googleapis';
import { createOAuth2Client } from './auth.js';

export function getCalendar(accessToken: string) {
  const client = createOAuth2Client();
  client.setCredentials({ access_token: accessToken });

  return google.calendar({
    version: 'v3',
    auth: client,
  });
}
