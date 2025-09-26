const axios = require("axios"); 

// Send notification to Slack channel via incoming webhook
async function notifySlack(subject, sender, accountId, uid) {
  try {
    // Post a formatted message to Slack
    await axios.post(
      "https://hooks.slack.com/services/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",
      {
        text: `📩 *Interested Lead Detected!*\n\n*Subject:* ${subject}\n*From:* ${sender}\n*Account:* ${accountId}\n*UID:* ${uid}`,
      }
    );

    console.log(`Slack notified for UID=${uid}`);
  } catch (err) {
    // If Slack webhook fails, log the error
    console.error(`Slack notification failed for UID=${uid}:`, err.message);
  }
}

// Trigger external webhook (custom endpoint)
async function triggerWebhook(subject, sender, accountId, uid, folder) {
  try {
    // Send a JSON payload to webhook.site endpoint
    await axios.post("https://webhook.site/82ffe0b7-42c0-4b3c-9f85-c105994362b9", {
      accountId,                     // Account identifier
      uid,                           // Email UID
      folder,                        // Folder name 
      subject,                       // Email subject
      sender,                        // Email sender
      timestamp: new Date().toISOString(), // Current time (ISO format)
      status: "Interested",          // Hardcoded category for leads
    });

    console.log(`Webhook triggered for UID=${uid}`);
  } catch (err) {
    // If webhook call fails, log the error
    console.error(`Webhook trigger failed for UID=${uid}:`, err.message);
  }
}

// Export functions so other modules can use them
module.exports = { notifySlack, triggerWebhook };
