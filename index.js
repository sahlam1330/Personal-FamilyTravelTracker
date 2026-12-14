import express from "express";
import bodyParser from "body-parser";
import env from "dotenv";
import pg from "pg";


const app = express();
const port = 3000;
env.config();
 

app.use(session({
  secret: process.env.SESSION_SCRET,
  resave: false,
  saveUninitialized: true,
}));

const db = new pg.Client({
  user: process.env.PG_USER,
  host: process.env.PG_HOST,
  database: process.env.PG_DATABASE,
  password: process.env.PG_PASSWORD,
  port: process.env.PG_PORT,
});
db.connect();

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

let currentUserId = null;

let users = [

];

//show where selected users visited
async function checkVisisted() {
  if (!currentUserId) return [];
  const result = await db.query(
    "SELECT country_code FROM visited_countries WHERE user_id = $1",
    [currentUserId]
  );
  return result.rows.map((row) => row.country_code);
}

//show selected users stored in databasee
async function getCurrentUser() {
  const result = await db.query("SELECT * FROM users ORDER BY id");
  users = result.rows;

  const match = users.find((user) => user.id == currentUserId);
  if (match) return match;

  if (users.length > 0) {
    currentUserId = users[0].id; // e.g. after the first user is added
    return users[0];
  }
  return null; // table is empty
}

app.get("/", async (req, res) => {
  const currentUser = await getCurrentUser();
  const countries = await checkVisisted();
  res.render("index.ejs", {
    countries: countries,
    total: countries.length,
    users: users,
    color: currentUser ? currentUser.color : "#cccccc",
  });
});

//insert new country
app.post("/add", async (req, res) => {
  if (!currentUserId) return res.redirect("/");
  const input = req.body["country"];
  const currentUser = await getCurrentUser();

  try {
    const result = await db.query(
      "SELECT country_code FROM countries WHERE LOWER(country_name) LIKE '%' || $1 || '%';",
      [input.toLowerCase()]
    );

    const data = result.rows[0];
    const countryCode = data.country_code;
    try {
      await db.query(
        "INSERT INTO visited_countries (country_code, user_id) VALUES ($1, $2)",
        [countryCode, currentUserId]
      );
      res.redirect("/");
    } catch (err) {
      console.log(err);
    }
  } catch (err) {
    console.log(err);
  }
});


//show new.ejs page 
app.post("/user", async (req, res) => {

  if (req.body.add === "new") {
    res.render("new.ejs");
  } else {
    currentUserId = req.body.user;
    res.redirect("/")
  }

});


//add new users 
app.post("/new", async (req, res) => {
  //Hint: The RETURNING keyword can return the data that was inserted.
  //https://www.postgresql.org/docs/current/dml-returning.html

  const { name, color } = req.body;

  const result = await db.query(
    "INSERT INTO users (name, color) VALUES ($1, $2) RETURNING *;",
    [name, color]
  );

  currentUserId = result.rows[0].id;
  res.redirect("/");
});


app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
