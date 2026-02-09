const fs = require("fs");
const path = require("path");

const DATA_FILE = path.join(__dirname, "..", "data", "users.json");

function readUsers() {
  const raw = fs.readFileSync(DATA_FILE, "utf-8");
  return JSON.parse(raw);
}

function writeUsers(users) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(users, null, 2), "utf-8");
}

function findByMail(mail) {
  return readUsers().find((u) => u.mail === mail) || null;
}

function findByGuid(guid) {
  return readUsers().find((u) => u.guid === guid) || null;
}

function findByToken(token) {
  return readUsers().find(
    (u) => u.tokens && u.tokens.includes(token)
  ) || null;
}

function saveUser(user) {
  const users = readUsers();
  const idx = users.findIndex((u) => u.guid === user.guid);
  if (idx === -1) {
    users.push(user);
  } else {
    users[idx] = user;
  }
  writeUsers(users);
}

module.exports = { readUsers, writeUsers, findByMail, findByGuid, findByToken, saveUser };
