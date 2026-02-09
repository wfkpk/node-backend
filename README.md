# Backend API

XML-based user auth API with Swagger UI.

## Quick Start

```bash
npm install
npm start
```

Server: `http://localhost:3000`
API Docs: `http://localhost:3000/api-docs`

## Endpoints

All endpoints require header `x-token: pk-backend`. All responses are XML.

---

### POST `/sign-in` — Register

**Input (JSON):**

```json
{ "mail": "newuser@example.com", "password": "pass123", "profile_image": "" }
```

`profile_image` is optional.

**Output — 201:**

```xml
<user>
  <guid>generated-uuid</guid>
  <mail>newuser@example.com</mail>
  <profile_image></profile_image>
  <session_token>generated-uuid</session_token>
</user>
```

**Errors:** `400` missing fields, `401` bad token, `409` account exists.

---

### POST `/get-token` — Login

**Input (JSON):**

```json
{ "mail": "test@test.com", "password": "test" }
```

**Output — 200:**

```xml
<token>
  <guid>a1b2c3d4-e5f6-7890-abcd-ef1234567890</guid>
  <session_token>generated-uuid</session_token>
</token>
```

**Errors:** `400` missing fields, `401` invalid credentials.

---

### POST `/account-info` — Get Account Details

**Input (JSON):**

```json
{ "guid": "a1b2c3d4-e5f6-7890-abcd-ef1234567890", "session_token": "your-session-token" }
```

**Output — 200:**

```xml
<account>
  <guid>a1b2c3d4-e5f6-7890-abcd-ef1234567890</guid>
  <mail>test@test.com</mail>
  <profile_image></profile_image>
  <tokens>
    <item>session-token-1</item>
    <item>session-token-2</item>
  </tokens>
</account>
```

**Errors:** `400` missing fields, `401` bad token or invalid session, `404` user not found.

---

### POST `/sign-out` — Logout

**Input (JSON):**

```json
{ "guid": "a1b2c3d4-e5f6-7890-abcd-ef1234567890", "session_token": "your-session-token" }
```

**Output — 200:**

```xml
<response>
  <message>Signed out successfully.</message>
</response>
```

**Errors:** `400` missing fields, `401` bad token, `404` user not found.

---

## Error Format

All errors return XML:

```xml
<error>
  <message>Description of the error.</message>
</error>
```

## Test Accounts

| Email               | Password   |
| ------------------- | ---------- |
| test@test.com       | test       |
| alice@example.com   | alice123   |
| bob@example.com     | bob123     |
| charlie@example.com | charlie123 |
