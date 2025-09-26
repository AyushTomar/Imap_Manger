const express = require("express");
const createConnection = require("../ImapManager");

const router = express.Router();
const connections = {}; // store imap connections per email

router.post("/", (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const imap = createConnection(email, password);
  connections[email] = imap;

  res.json({ success: true, message: "IMAP connection started", email });
});

module.exports = router;
