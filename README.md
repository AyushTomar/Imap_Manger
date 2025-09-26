======================================FEATURES======================================

IMAP Connection: Fetches emails in real-time from Gmail IMAP.

MySQL Storage: Saves account + email metadata (with deduplication via UID).

Elasticsearch Indexing: Full-text search on email bodies.

AI Classification: Categorizes emails into:

Interested

Meeting Booked

Not Interested

Spam

Out of Office

Integrations:

Slack webhook → Notifies when a lead is "Interested".

Custom webhook → Sends structured JSON payload externally.

Frontend:

Add new email accounts

Fetch and display stored emails in a table

Filter by account email




=========================TECH STACk============================

Backend: Node.js (Express)

Database: MySQL / MariaDB

Search: Elasticsearch + Kibana

AI/ML: @xenova/transformers (Zero-shot classification)

Frontend: HTML + JavaScript

Infrastructure: AWS EC2 (Amazon Linux 2023), Docker (for ES + Kibana)



=======================================SETUP=======================================

1. Install Node.js (v18+)

Download the Windows installer from: Node.js Official Site

2. Install MySQL Community Server

Download from: MySQL Installer for Windows

During setup:

Select MySQL Server and MySQL Workbench.

Choose a root password("pass123" is hardcoded)

Verify:

mysql -u root -p

3. Install Docker Desktop

Download from: Docker Desktop for Windows

Enable WSL2 Backend during installation.

4. Install Git

Download from: Git for Windows

5. Clone and Install Dependencies
   
git clone https://github.com/AyushTomar/Imap_Manger.git
cd Imap_Manger

npm install

7. Setup Database

Login to MySQL:

mysql -u root -p

Since ORM is not used, table creation has to be done.
Run these SQL commands:

CREATE DATABASE mail_metadata;
USE mail_metadata;

CREATE TABLE accounts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE emails (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  account_id INT NOT NULL,
  folder VARCHAR(100) NOT NULL,
  uid BIGINT NOT NULL,
  subject TEXT,
  sender VARCHAR(500),
  received_at DATETIME,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  category VARCHAR(50),
  UNIQUE KEY uniq_email (account_id, folder, uid),
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
);


Update db.js with your MySQL root password:

const pool = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "pass123", // use your own if changed
  database: "mail_metadata"
});

8. Start Elasticsearch + Kibana (via Docker Compose)

From project root:

docker-compose up -d

9. Start the Backend
node index.js


Open in browser:

http://localhost:3000/
