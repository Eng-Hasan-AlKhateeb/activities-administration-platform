// utils/googleCalendar.js
const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');

// 1. Load your credentials JSON
const credPath = path.join(__dirname, 'credentials.json');  // adjust if needed
const credentials = JSON.parse(fs.readFileSync(credPath, 'utf-8'));

// 2. Destructure the web/client block
const { client_id, client_secret, redirect_uris } = credentials.web;

// 3. Create the OAuth2 client instance
const oAuth2Client = new google.auth.OAuth2(
  client_id,
  client_secret,
  redirect_uris[0]
);

// 4. Your createEvent helper
async function createEvent(userTokens, activity) {
  console.log('🔔 createEvent called for:', activity.title);
  oAuth2Client.setCredentials(userTokens);

  const calendar = google.calendar({ version: 'v3', auth: oAuth2Client });
  const event = {
    summary:     activity.title,
    location:    activity.location,
    description: activity.description,
    start:       { dateTime: activity.startDate.toISOString(), timeZone: 'UTC' },
    end:         { dateTime: (activity.endDate || activity.startDate).toISOString(), timeZone: 'UTC' },
  };

  console.log('🔔 Event payload:', event);
  const res = await calendar.events.insert({
    calendarId: 'primary',
    resource:   event
  });
  console.log('✅ Google event created:', res.data.htmlLink);
  return res.data;
}

// 5. Export both
module.exports = {
  oAuth2Client,
  createEvent
};
