//  Add Account 
document.getElementById("addBtn").addEventListener("click", async () => {
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value.trim();
  const responseDiv = document.getElementById("response");

  if (!email || !password) {
    responseDiv.innerHTML = "Please enter both email and password.";
    responseDiv.style.color = "red";
    return;
  }

  try {
    const res = await fetch("/add", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();
    if (res.ok) {
      // Will now display "IMAP connection established ..." 
      responseDiv.innerHTML = data.message;
      responseDiv.style.color = "green";
    } else {
      responseDiv.innerHTML = data.error || "Something went wrong";
      responseDiv.style.color = "red";
    }
  } catch (err) {
    responseDiv.innerHTML = "Failed to connect to server.";
    responseDiv.style.color = "red";
  }
});

// Fetch Emails
document.getElementById("fetchBtn").addEventListener("click", async () => {
  const account = document.getElementById("filterAccount").value.trim();
  const folder = document.getElementById("filterFolder").value.trim();

  const params = new URLSearchParams();
  if (account) params.append("account", account);
  if (folder) params.append("folder", folder);

  const tableBody = document.querySelector("#emailsTable tbody");
  tableBody.innerHTML = "<tr><td colspan='6'>Loading...</td></tr>";

  try {
    const res = await fetch(`/emails?${params.toString()}`);
    const data = await res.json();

    tableBody.innerHTML = "";

    if (data.length === 0) {
      tableBody.innerHTML = "<tr><td colspan='6'>No emails found</td></tr>";
      return;
    }

    data.forEach(email => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${email.accountEmail}</td>
        <td>${email.folder}</td>
        <td>${email.sender}</td>
        <td>${email.subject}</td>
        <td>${new Date(email.received_at).toLocaleString()}</td>
        <td><span class="category ${email.category}">${email.category}</span></td>
      `;
      tableBody.appendChild(row);
    });
  } catch (err) {
    tableBody.innerHTML = "<tr><td colspan='6'>Failed to fetch emails</td></tr>";
  }
});

// Search Emails (ElasticSearch)
document.getElementById("searchBtn").addEventListener("click", async () => {
  const account = document.getElementById("filterAccount").value.trim();
  const folder = document.getElementById("filterFolder").value.trim();
  const text = document.getElementById("searchText").value.trim();

  const tableBody = document.querySelector("#emailsTable tbody");
  tableBody.innerHTML = "<tr><td colspan='6'>Searching...</td></tr>";

  if (!text) {
    tableBody.innerHTML = "<tr><td colspan='6'>Please enter search text</td></tr>";
    return;
  }

  try {
    const res = await fetch("/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: account, folder, text }),
    });

    const data = await res.json();
    tableBody.innerHTML = "";

    if (!res.ok) {
      tableBody.innerHTML = `<tr><td colspan='6'>${data.error || "Search failed"}</td></tr>`;
      return;
    }

    if (data.length === 0) {
      tableBody.innerHTML = "<tr><td colspan='6'>No matching emails found</td></tr>";
      return;
    }

    data.forEach(email => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${email.accountEmail || account}</td>
        <td>${email.folder}</td>
        <td>${email.sender}</td>
        <td>${email.subject}</td>
        <td>${new Date(email.received_at).toLocaleString()}</td>
        <td><span class="category ${email.category}">${email.category}</span></td>
      `;
      tableBody.appendChild(row);
    });
  } catch (err) {
    tableBody.innerHTML = "<tr><td colspan='6'>Failed to search</td></tr>";
  }
});
