const express = require("express")
const bodyParser = require("body-parser")
const port = 3000;
const Imap = require('imap');
const { simpleParser } = require('mailparser');
const createConnection = require("./ImapManager");
const { Client } = require('@elastic/elasticsearch');
const es = new Client({ node: 'http://localhost:9200' });



const app = express();
const connections = {};

app.use(bodyParser.json());

app.post("/add", (req, res) => {
    const {email, password} = req.body;
    const imap = createConnection(email, password);
    connections[email] = imap;

    
    res.json({success:true, message : "Email recieved"})

})

app.post("/search", async (req, res) => {
  const { email, folder, text } = req.body;

  if (!text) {
    return res.status(400).json({ error: "Search text is required" });
  }

  try {
    let accountId = null;

    // ✅ Only lookup accountId if email is provided
    if (email) {
      const [rows] = await pool.query("SELECT id FROM accounts WHERE email = ?", [email]);
      if (rows.length === 0) {
        return res.status(404).json({ error: "Email not found in accounts table" });
      }
      accountId = rows[0].id;
    }

    // Build ES query dynamically
    const must = [{ match: { body: text } }];
    const filter = [];

    if (accountId) filter.push({ term: { accountId } });
    if (folder) filter.push({ term: { folder } });

    const result = await es.search({
      index: "emails",
      query: { bool: { must, filter } }
    });

    res.json(
      result.hits.hits.map(hit => ({
        accountId: hit._source.accountId,
        folder: hit._source.folder,
        uid: hit._source.uid
      }))
    );
  } catch (err) {
    console.error("❌ Error searching:", err);
    res.status(500).json({ error: err.message });
  }
});


app.listen(port, () => console.log("Server running on 3000"));


