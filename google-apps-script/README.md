# AMSIC contact form backend

This folder contains the Google Apps Script endpoint used by the website contact form.

## What it does
- Appends each valid request to a Google spreadsheet (creates the spreadsheet automatically on first submission).
- Sends a notification email to tarekelmedeb@gmail.com.
- Checks a shared secret before accepting or storing a request.
- Keeps the website's email and WhatsApp fallback available if the endpoint is not configured.

## One-time Google setup
1. Open https://script.google.com/ and create a new standalone project.
2. Replace the starter code in `Code.gs` with the contents of this folder's `Code.gs`.
3. In **Project Settings → Script Properties**, add:
   - `AMSIC_SHARED_SECRET` — the shared secret supplied for the AMSIC Worker.
   - `AMSIC_SPREADSHEET_ID` — leave this unset; the script creates the spreadsheet automatically.
4. Choose **Deploy → New deployment → Web app**.
5. Set **Execute as: Me** and **Who has access: Anyone**, then deploy and authorize the requested Google permissions.
6. Copy the Web app URL ending in `/exec`. Send that URL to the AMSIC site administrator so it can be stored as the Worker secret `CONTACT_WEBHOOK_URL`.

Do not put the shared secret in website HTML, GitHub source, or a public document. Keep it only in Apps Script Project Properties and Cloudflare Worker Secrets.

## Important
The form backend is not active until the Google Web App is deployed and its URL and shared secret are configured in the existing Cloudflare Worker. Until then, the website falls back to the visitor's email app and WhatsApp.
