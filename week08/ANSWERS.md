# Week 8 answers

### 1. 401 and 403

`GET /auth/me` without a valid bearer token returns 401 because the request has not proved who the user is. An authenticated student trying `POST /events` gets 403 because the API knows who they are but their role does not allow event creation.

### 2. Password hashes

Argon2 stores a one-way, salted password hash, so the leaked `passwordHash` cannot be decoded to recover Dara's password; an attacker can only try guesses and check them. Plain SHA-256 without a salt is fast and produces the same result for the same password, making common-password lookup tables and large-scale guessing much easier.

### 3. Editing a JWT role

`JwtAuthGuard` calls `verifyAsync`, which checks the token signature before it trusts the payload and sets `request.user`. Changing `STUDENT` to `ORGANISER` changes the signed content, so verification fails and the request is rejected with 401 unless the attacker also knows the server's secret.

### 4. API role check

The router guard only controls navigation in the browser and can be bypassed by changing client code or sending a request directly. The API's `JwtAuthGuard` and `RolesGuard` enforce identity and role on the server for every protected request.

### 5. localStorage and httpOnly cookies

JavaScript running through an XSS flaw can read a token from localStorage and send it to an attacker, who could use it until it expires. An `httpOnly` cookie cannot be read by page JavaScript, which blocks that token theft route, though XSS could still perform actions through the victim's browser.
