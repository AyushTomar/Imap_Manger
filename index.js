const express = require("express");
const bodyParser = require("body-parser");
const path = require("path");
const addRoute = require("./routes/add");
const searchRoute = require("./routes/search");
const emailsRoute = require("./routes/emails")
const app = express();
const PORT = process.env.PORT || 3000;

app.use(bodyParser.json());

//Serve Index.html
app.use(express.static(path.join(__dirname, "public")));

//Routes
app.use("/add", addRoute);
app.use("/search", searchRoute);
app.use("/emails", emailsRoute); 

//Starting server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
