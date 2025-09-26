const pool = require("./db");                
const es = require("./esClient");             
const { getClassifier } = require("./classifier"); 
const { notifySlack, triggerWebhook } = require("./notifier"); 

// Making email body fit for classifying
function sanitizeBody(body) {
  if (!body || typeof body !== "string") return "";

  let clean = body
    .replace(/<\/?[^>]+(>|$)/g, " ")      // Remove HTML tags
    .replace(/\s+/g, " ")                 // Collapse multiple spaces/newlines
    .replace(/[^\x20-\x7E]/g, " ")        // Remove non-ASCII characters
    .replace(/[.,;:!?()-]/g, " ")         // Remove punctuation
    .trim();

  // Ignore very short or non-textual bodies
  if (clean.length < 50 || !/[a-zA-Z]/.test(clean)) return "";

  // Limit overly long text to 1000 chars
  if (clean.length > 1000) clean = clean.substring(0, 1000);

  return clean;
}

// Saving account
async function saveAccount(email) {
  // Check if account already exists
  const [rows] = await pool.query("SELECT id FROM accounts WHERE email = ?", [email]);
  if (rows.length > 0) return rows[0].id;

  // Otherwise insert a new one
  const [result] = await pool.query("INSERT INTO accounts (email) VALUES (?)", [email]);
  return result.insertId;
}

// Save email metadata and run classification on email body
async function saveEmail(accountId, folder, uid, subject, sender, receivedAt, body = "") {
  let category = "Uncategorized"; // Default category if classification fails

  try {
    const cleanBody = sanitizeBody(body);

    // Run classification only if body looks valid
    if (cleanBody && cleanBody.length >= 50) {
      try {
        const classifier = await getClassifier();
        const labels = ["Interested", "Meeting Booked", "Not Interested", "Spam", "Out of Office"];

        // Run classifier with a 10s timeout safety net
        const classificationPromise = classifier(cleanBody, labels);
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Classification timeout")), 10000)
        );

        //If classification takes more than 10 seconds, result will be empty
        const result = await Promise.race([classificationPromise, timeoutPromise]);

        // If classifier returns valid label with a score > 0.1, assign it
        if (result?.labels?.length > 0 && result?.scores?.[0] > 0.1) {
          category = result.labels[0];
        }
      } catch (err) {
        console.warn(`⚠️ Classifier failed for UID=${uid}:`, err.message);
      }
    }

    // Save into MySQL (Prevent duplication) ---
    await pool.query(
      `INSERT IGNORE INTO emails (account_id, folder, uid, subject, sender, received_at, category)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [accountId, folder, uid, subject, sender, receivedAt, category]
    );

    // Save into Elasticsearch for full-text search
    await es.index({
      index: "emails",
      id: `${accountId}-${uid}`, // Unique ID = account+UID combo
      document: { accountId, folder, uid, subject, sender, receivedAt, body, category },
    });

    // Trigger notifications if lead is "Interested"
    if (category === "Interested") {
      notifySlack(subject, sender, accountId, uid);                 // Send Slack alert
      triggerWebhook(subject, sender, accountId, uid, folder);      // Call webhook
    }

    console.log(`Indexed email UID=${uid} with category=${category}`);
  } catch (err) {
    console.error(` Error saving email UID=${uid}:`, err);
  }
}

module.exports = { saveAccount, saveEmail };
