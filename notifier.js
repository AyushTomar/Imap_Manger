const axios = require("axios");

// Load secrets from environment variables
const SLACK_WEBHOOK_URL = process.env.SLACK_WEBHOOK_URL;
const CUSTOM_WEBHOOK_URL = process.env.CUSTOM_WEBHOOK_URL;

// Send notification to Slack channel via incoming webhook
async function notifySlack(subject, sender, accountId, uid) {
  try {
    if (!SLACK_WEBHOOK_URL) {
      throw new Error("Slack webhook URL not configured in environment");
    }

    await axios.post(SLACK_WEBHOOK_URL, {
      text: `📩 *Interested Lead Detected!*\n\n*Subject:* ${subject}\n*From:* ${sender}\n*Account:* ${accountId}\n*UID:* ${uid}`,
    });

    console.log(`✅ Slack notified for UID=${uid}`);
  } catch (err) {
    console.error(`❌ Slack notification failed for UID=${uid}:`, err.message);
  }
}

// Trigger external webhook (custom endpoint)
async function triggerWebhook(subject, sender, accountId, uid, folder) {
  try {
    if (!CUSTOM_WEBHOOK_URL) {
      throw new Error("Custom webhook URL not configured in environment");
    }

    await axios.post(CUSTOM_WEBHOOK_URL, {
      accountId,
      uid,
      folder,
      subject,
      sender,
      timestamp: new Date().toISOString(),
      status: "Interested",
    });

    console.log(`✅ Webhook triggered for UID=${uid}`);
  } catch (err) {
    console.error(`❌ Webhook trigger failed for UID=${uid}:`, err.message);
  }
}

module.exports = { notifySlack, triggerWebhook };
