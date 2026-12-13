/**
 * AMSIC contact intake — Google Apps Script
 *
 * Deploy as a Web App:
 *   Execute as: Me
 *   Who has access: Anyone
 *
 * Then set Script Properties:
 *   AMSIC_SHARED_SECRET = same secret configured as Cloudflare Worker secret
 *   AMSIC_SPREADSHEET_ID = optional; leave empty to auto-create the request sheet
 *
 * The shared secret is checked before any data is stored or emailed.
 */
const RECIPIENT = "tarekelmedeb@gmail.com";
const SHEET_TITLE = "AMSIC Partnership Requests";
const HEADERS = ["Received at", "Name", "Email", "Company", "Country", "Cooperation area", "Subject", "Message"];

function doPost(e) {
  try {
    const props = PropertiesService.getScriptProperties();
    const expected = props.getProperty("AMSIC_SHARED_SECRET");
    const data = JSON.parse((e && e.postData && e.postData.contents) || "{}");

    if (!expected || !data.secret || data.secret !== expected) {
      return json_({ ok: false, error: "Unauthorized" });
    }

    const fields = {
      name: clean_(data.name, 120),
      email: clean_(data.email, 254),
      company: clean_(data.company, 160),
      country: clean_(data.country, 100),
      area: clean_(data.area, 120),
      subject: clean_(data.subject, 180),
      message: clean_(data.message, 5000)
    };
    if (Object.keys(fields).some(k => !fields[k])) {
      return json_({ ok: false, error: "Missing required fields" });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) {
      return json_({ ok: false, error: "Invalid email" });
    }

    const sheet = getSheet_(props);
    sheet.appendRow([new Date(), fields.name, fields.email, fields.company, fields.country,
      fields.area, fields.subject, fields.message]);

    let emailSent = false;
    try {
      MailApp.sendEmail({
        to: RECIPIENT,
        replyTo: fields.email,
        subject: "[AMSIC Website] " + fields.subject,
        body: [
          "A new cooperation request was received through the AMSIC website.",
          "",
          "Name: " + fields.name,
          "Email: " + fields.email,
          "Company: " + fields.company,
          "Country: " + fields.country,
          "Cooperation area: " + fields.area,
          "Subject: " + fields.subject,
          "",
          fields.message
        ].join("\n")
      });
      emailSent = true;
    } catch (mailError) {
      // The request remains safely recorded in the spreadsheet.
      console.error("AMSIC notification email failed: " + mailError);
    }

    return json_({ ok: true, email_sent: emailSent });
  } catch (err) {
    console.error("AMSIC intake error: " + err);
    return json_({ ok: false, error: "Internal error" });
  }
}

function getSheet_(props) {
  let id = props.getProperty("AMSIC_SPREADSHEET_ID");
  let book;
  if (id) {
    book = SpreadsheetApp.openById(id);
  } else {
    book = SpreadsheetApp.create(SHEET_TITLE);
    props.setProperty("AMSIC_SPREADSHEET_ID", book.getId());
  }
  let sheet = book.getSheetByName("Requests");
  if (!sheet) sheet = book.insertSheet("Requests");
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function clean_(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
