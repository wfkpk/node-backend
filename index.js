const express = require("express");
const cors = require("cors");
const { v4: uuidv4 } = require("uuid");
const { create } = require("xmlbuilder2");
const swaggerUi = require("swagger-ui-express");
const swaggerDoc = require("./swagger.json");
const db = require("./lib/db");

const app = express();
const PORT = 3000;
const AUTH_TOKEN = "pk-backend";

// ── middleware ────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ── Swagger UI ───────────────────────────────────────────────────────
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDoc));

function toXml(rootName, obj) {
  const doc = create({ version: "1.0", encoding: "UTF-8" });
  const root = doc.ele(rootName);

  function build(parent, data) {
    if (Array.isArray(data)) {
      data.forEach((item) => {
        const child = parent.ele("item");
        build(child, item);
      });
    } else if (data !== null && typeof data === "object") {
      for (const [key, value] of Object.entries(data)) {
        if (Array.isArray(value)) {
          const listEl = parent.ele(key);
          value.forEach((v) => {
            listEl.ele("item").txt(String(v));
          });
        } else if (value !== null && typeof value === "object") {
          const child = parent.ele(key);
          build(child, value);
        } else {
          parent.ele(key).txt(value == null ? "" : String(value));
        }
      }
    } else {
      parent.txt(data == null ? "" : String(data));
    }
  }

  build(root, obj);
  return doc.end({ prettyPrint: true });
}

function sendXml(res, status, rootName, data) {
  res.status(status).set("Content-Type", "application/xml").send(toXml(rootName, data));
}

function authMiddleware(req, res, next) {
  const token = req.headers["x-token"];
  if (token !== AUTH_TOKEN) {
    return sendXml(res, 401, "error", { message: "Unauthorized. Invalid or missing x-token header." });
  }
  next();
}

// ── POST /sign-in ─────────────────────────────────────────────────────
// Body: { mail, password }
// Creates a new user account and returns the user with a session token.
app.post("/sign-in", authMiddleware, (req, res) => {
  const { mail, password, profile_image } = req.body;

  if (!mail || !password) {
    return sendXml(res, 400, "error", { message: "mail and password are required." });
  }

  const existing = db.findByMail(mail);
  if (existing) {
    return sendXml(res, 409, "error", { message: "An account with this mail already exists." });
  }

  const sessionToken = uuidv4();
  const user = {
    guid: uuidv4(),
    mail,
    password,
    profile_image: profile_image || "",
    tokens: [sessionToken],
  };

  db.saveUser(user);

  sendXml(res, 201, "user", {
    guid: user.guid,
    mail: user.mail,
    profile_image: user.profile_image,
    session_token: sessionToken,
  });
});

// ── POST /sign-out ────────────────────────────────────────────────────
// Body: { guid, session_token }
// Removes the session token from the user's token list.
app.post("/sign-out", authMiddleware, (req, res) => {
  const { guid, session_token } = req.body;

  if (!guid || !session_token) {
    return sendXml(res, 400, "error", { message: "guid and session_token are required." });
  }

  const user = db.findByGuid(guid);
  if (!user) {
    return sendXml(res, 404, "error", { message: "User not found." });
  }

  user.tokens = user.tokens.filter((t) => t !== session_token);
  db.saveUser(user);

  sendXml(res, 200, "response", { message: "Signed out successfully." });
});

// ── POST /get-token ───────────────────────────────────────────────────
// Body: { mail, password }
// Authenticates and returns a new session token.
app.post("/get-token", authMiddleware, (req, res) => {
  const { mail, password } = req.body;

  if (!mail || !password) {
    return sendXml(res, 400, "error", { message: "mail and password are required." });
  }

  const user = db.findByMail(mail);
  if (!user || user.password !== password) {
    return sendXml(res, 401, "error", { message: "Invalid mail or password." });
  }

  const sessionToken = uuidv4();
  user.tokens.push(sessionToken);
  db.saveUser(user);

  sendXml(res, 200, "token", {
    guid: user.guid,
    session_token: sessionToken,
  });
});

// ── POST /account-info ───────────────────────────────────────────────
// Body: { guid, session_token }
// Returns account details for the given user.
app.post("/account-info", authMiddleware, (req, res) => {
  const { guid, session_token } = req.body;

  if (!guid || !session_token) {
    return sendXml(res, 400, "error", { message: "guid and session_token are required." });
  }

  const user = db.findByGuid(guid);
  if (!user) {
    return sendXml(res, 404, "error", { message: "User not found." });
  }

  if (!user.tokens.includes(session_token)) {
    return sendXml(res, 401, "error", { message: "Invalid session token." });
  }

  sendXml(res, 200, "account", {
    guid: user.guid,
    mail: user.mail,
    profile_image: user.profile_image,
    tokens: user.tokens,
  });
});

// ── start ────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`API docs at   http://localhost:${PORT}/api-docs`);
});
