const Imap = require("imap");
const { simpleParser } = require("mailparser");
const saveAccount = require("./emailProcessor").saveAccount;
const saveEmail = require("./emailProcessor").saveEmail;

//Creating IMAP connection with gmail account
function createConnections(email, password) {
  //IMAP object
  const imap = new Imap({
    user: email,
    password,
    host: "imap.gmail.com",
    port: 993,
    tls: true,
    tlsOptions: { rejectUnauthorized: false },
  });

  let lastUID = 0;

  //Event trigger for once IMAP succesfully connects
  imap.once("ready", async function () {
    console.log(`IMAP connection established with: ${email}`);
    const accountId = await saveAccount(email);

    //Open INBOX folder
    imap.openBox("INBOX", false, (err, box) => {
      if (err) throw err;
      console.log(`INBOX opened for: ${email}`);

      //Last UID in the folder
      lastUID = box.uidnext - 1;

      //Setting date for searching
      const sinceDate = new Date();
      sinceDate.setDate(sinceDate.getDate() - 1);

      //Helper function to fetch the emails
      const fetchEmails = (targetUIDs) => {

        //Request emails with targetUIDs
        const fetcher = imap.fetch(targetUIDs, { bodies: "", struct: true });

        // When an email message is fetched
        fetcher.on("message", (msg) => {
          let uid;

          // Capture UID of the message
          msg.on("attributes", (attrs) => {
            uid = attrs.uid;
          });

          // Parse the body of the email
          msg.on("body", async (stream) => {
            try {
              // Convert raw email stream → structured object
              const parsed = await simpleParser(stream);
              // Save email to database 
              await saveEmail(
                accountId,
                "INBOX",
                uid,
                parsed.subject || "",
                parsed.from?.text || "",
                parsed.date || new Date(),
                parsed.text || ""
              );
            } catch (err) {
              console.error(`Error processing email UID=${uid}:`, err.message);
            }
          });
        });

        // Handle fetch errors
        fetcher.once("error", (fetchErr) => {
          console.error(`Error fetching emails for ${email}:`, fetchErr.message);
        });

        // Log when fetch is complete
        fetcher.once("end", () => {
          console.log(`Finished fetching for ${email}`);
        });
      };

      // Initial fetch when folder is openend
      imap.search([["SINCE", sinceDate]], (err, results) => {
        if (err) {
          console.error(`Error searching ${email}:`, err.message);
          return;
        }
        fetchEmails(results);
      });

      // Listen for new mail
      imap.on("mail", () => {
        // Search for all emails with UID > lastUID
        imap.search([["UID", `${lastUID + 1}:*`]], (err, results) => {
          if (err) {
            console.error(`Error searching for new emails for ${email}:`, err.message);
            return;
          }

          // If new emails exist, update lastUID and fetch them
          if (results && results.length > 0) {
            lastUID = Math.max(...results);
            fetchEmails(results);
          }
        });
      });
    });
  });

  // Connection error
  imap.once("error", function (err) {
    console.error(`IMAP connection failed for ${email}:`, err.message);
  });

  // Connection closed
  imap.once("end", function () {
    console.log(`Connection closed for ${email}`);
  });

  // Start connection
  imap.connect();
  return imap;
}

module.exports = createConnections;
