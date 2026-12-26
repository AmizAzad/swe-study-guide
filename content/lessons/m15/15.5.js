/* Lesson 15.5 — OAuth2 & OIDC: roles, authorization code + PKCE, JWT validation, resource servers.
   Facts: RFC 6749 roles, RFC 7636 (PKCE), RFC 7519 (JWT), RFC 6750 (Bearer), RFC 7662 (introspection), RFC 9700
   (OAuth 2.0 Security BCP), RFC 9728 (protected resource metadata), draft-ietf-oauth-v2-1-18, OpenID Connect Core 1.0,
   Spring Security 7.2 reference. Every request, response, token claim and error string below was captured from a real
   in-process run: Spring Security 7.2.0's built-in authorization server, two JWT resource servers, an opaque-token
   resource server and an oauth2Login client, all Spring Boot 4.2.0 on Temurin 25.0.5.1 (SCRATCH/verify/g15b,
   2026-12-15). Keys and client secrets were throwaway values generated for that run. */
(function () {
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function pre(text, lang) { return '<pre><code class="language-' + (lang || 'bash') + '">' + esc(text) + '</code></pre>'; }

  /* A small sequence diagram: five lanes, zero or more arrows. kind: 'ok' | 'bad' */
  var LANES = ['Browser', 'Client app', 'Auth server', 'Token endpoint', 'Resource server'];
  var X = [64, 192, 320, 448, 576];
  var svgN = 0;
  function seq(title, arrows, focus) {
    var id = 'oa' + (++svgN), h = 70 + Math.max(arrows.length, 1) * 48;
    var s = '<svg viewBox="0 0 640 ' + h + '" width="640" style="max-width:100%;height:auto" role="img" aria-labelledby="' + id + 't">' +
      '<title id="' + id + 't">' + esc(title) + '</title>' +
      '<defs><marker id="' + id + 'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker></defs>';
    LANES.forEach(function (n, i) {
      var on = focus && focus.indexOf(i) >= 0;
      s += '<rect x="' + (X[i] - 58) + '" y="6" width="116" height="30" rx="6" fill="' + (on ? 'var(--accent-soft)' : 'none') + '" stroke="currentColor" stroke-width="' + (on ? 2 : 1) + '"/>' +
        '<text x="' + X[i] + '" y="26" text-anchor="middle" font-size="15" fill="currentColor">' + n + '</text>' +
        '<line x1="' + X[i] + '" y1="36" x2="' + X[i] + '" y2="' + (h - 6) + '" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="4 4"/>';
    });
    arrows.forEach(function (a, k) {
      var y = 74 + k * 48, x1 = X[a[0]], x2 = X[a[1]], col = a[3] === 'bad' ? 'var(--danger)' : 'var(--accent)';
      s += '<g color="' + col + '"><line x1="' + x1 + '" y1="' + y + '" x2="' + (x2 + (x2 > x1 ? -4 : 4)) + '" y2="' + y + '" stroke="currentColor" stroke-width="2.5" marker-end="url(#' + id + 'a)"/>' +
        '<text x="' + ((x1 + x2) / 2) + '" y="' + (y - 8) + '" text-anchor="middle" font-size="15" fill="currentColor">' + esc(a[2]) + '</text></g>';
    });
    return s + '</svg>';
  }

  var STEPS = [
    { title: '1. The client prepares PKCE values',
      html: seq('The client app creates secrets before redirecting', [], [1]) + pre(
'code_verifier  = v7epoHS3erzJVkY2BrfeSTlzaYMK4KqixfT5PEeYHBU   # 43 chars, random\n' +
'code_challenge = BASE64URL(SHA-256(code_verifier))\n' +
'               = wypuuln-57aYtMHciMM2etqLqu8mNS1FosXvDSO5zJQ\n' +
'state          = ClFKQSFbqKbcwpgVvURSOw    # ties the answer to this browser session\n' +
'nonce          = U59YLdpAQyURUyTlue2VIA    # will come back inside the ID token'),
      caption: 'Nothing has been sent yet. The client keeps <code>code_verifier</code>, <code>state</code> and <code>nonce</code> in its session. Only the <em>hash</em> of the verifier will travel through the browser.' },
    { title: '2. Authorization request (front channel)',
      html: seq('Browser sent to the authorization endpoint', [[0, 2, 'GET /oauth2/authorize'], [2, 0, '302 /login']], [0, 2]) + pre(
'GET /oauth2/authorize?response_type=code\n' +
'    &client_id=orders-web\n' +
'    &redirect_uri=http://127.0.0.1:18174/login/oauth2/code/orders-web\n' +
'    &scope=openid profile orders.read\n' +
'    &state=ClFKQSFbqKbcwpgVvURSOw\n' +
'    &nonce=U59YLdpAQyURUyTlue2VIA\n' +
'    &code_challenge=wypuuln-57aYtMHciMM2etqLqu8mNS1FosXvDSO5zJQ\n' +
'    &code_challenge_method=S256\n' +
'<<< 302  Location: /login            # no session at the auth server yet'),
      caption: 'The client redirects the browser to the authorization server. Everything in this URL is visible to the browser, extensions and logs, which is why it carries a challenge, not a secret. <code>openid</code> in the scope turns OAuth into OIDC sign-in.' },
    { title: '3. The user signs in at the authorization server',
      html: seq('User authenticates at the authorization server', [[0, 2, 'POST /login'], [2, 0, '302 back to /oauth2/authorize']], [0, 2]) + pre(
'POST /login   username=c-42&password=…&_csrf=…\n' +
'<<< 302  Location: /oauth2/authorize?…same parameters…&continue'),
      caption: 'The password goes only to the authorization server, never to the client app. This client was registered without a consent screen, so the server goes straight on.' },
    { title: '4. The code comes back through the browser',
      html: seq('Authorization server redirects back with a code', [[2, 0, '302 redirect_uri?code&state'], [0, 1, 'GET /login/oauth2/code/…']], [0, 1]) + pre(
'<<< 302  Location: http://127.0.0.1:18174/login/oauth2/code/orders-web\n' +
'           ?code=9fUqrHr7UfWU…  (128 chars, single use, valid 5 min)\n' +
'           &state=ClFKQSFbqKbcwpgVvURSOw      # client checks: matches what it sent'),
      caption: 'The code is short-lived and single-use, but it does pass through the browser, so assume it can leak. The client compares <code>state</code> with its session to reject answers it never asked for.' },
    { title: '5. Token request (back channel) with code_verifier',
      html: seq('Client redeems the code server to server', [[1, 3, 'POST /oauth2/token']], [1, 3]) + pre(
'POST /oauth2/token\n' +
'Authorization: Basic b3JkZXJzLXdlYjp3ZWItc2VjcmV0     # orders-web:web-secret\n' +
'grant_type=authorization_code\n' +
'&code=9fUqrHr7UfWU…\n' +
'&redirect_uri=http://127.0.0.1:18174/login/oauth2/code/orders-web\n' +
'&code_verifier=v7epoHS3erzJVkY2BrfeSTlzaYMK4KqixfT5PEeYHBU'),
      caption: 'Now the client reveals the verifier, over a direct HTTPS call the browser never sees. The token endpoint hashes it and compares the result with the challenge from step 2. This confidential client also proves itself with its secret.' },
    { title: '6. Token response',
      html: seq('Token endpoint answers', [[3, 1, '200 tokens']], [1, 3]) + pre(
'{"access_token":"eyJraWQiOiJnMTViLTQ0YWE…",\n' +
' "refresh_token":"bhWE7jbaG5sc…",          # 128 chars, opaque\n' +
' "scope":"openid profile orders.read",\n' +
' "id_token":"eyJraWQiOiJnMTViLTQ0YWE…",\n' +
' "token_type":"Bearer",\n' +
' "expires_in":300}', 'json'),
      caption: 'Three tokens with three jobs: the <strong>access token</strong> is for the API, the <strong>ID token</strong> tells the client who signed in, and the <strong>refresh token</strong> gets new access tokens later. The access token lives 300 s, the default here.' },
    { title: '7. What is inside the two JWTs',
      html: seq('Decoded tokens', [], [1]) + pre(
'access_token header : {"kid":"g15b-44aa3c52","alg":"RS256"}\n' +
'access_token claims : {"sub":"c-42","aud":"orders-api","nbf":1797314038,\n' +
'   "scope":["openid","profile","orders.read"],"roles":["USER"],\n' +
'   "iss":"http://127.0.0.1:18171","exp":1797314338,"iat":1797314038,"jti":"b96c8782-…"}\n\n' +
'id_token claims     : {"sub":"c-42","aud":"orders-web","azp":"orders-web",\n' +
'   "auth_time":1797314031,"iss":"http://127.0.0.1:18171","exp":1797315838,\n' +
'   "iat":1797314038,"nonce":"U59YLdpAQyURUyTlue2VIA","sid":"zZVZ…","jti":"3c72…"}', 'json'),
      caption: 'Same issuer and key (<code>kid</code>), different audiences: <code>orders-api</code> for the access token, the client id <code>orders-web</code> for the ID token. The ID token echoes the <code>nonce</code> from step 1. The <code>roles</code> claim is a custom addition by this lab\'s authorization server.' },
    { title: '8. Calling the API',
      html: seq('Client calls the resource server', [[1, 4, 'GET /api/orders + Bearer'], [4, 1, '200']], [1, 4]) + pre(
'GET /api/orders\n' +
'Authorization: Bearer eyJraWQiOiJnMTViLTQ0YWE…\n' +
'<<< 200 {"name":"c-42","aud":"[orders-api]",\n' +
'         "authorities":["FACTOR_BEARER","ROLE_USER","SCOPE_openid","SCOPE_orders.read","SCOPE_profile"]}'),
      caption: 'The resource server validates the JWT locally with the public key from the auth server\'s JWKS, without calling the auth server per request. Scopes became <code>SCOPE_*</code> authorities, and a converter mapped the <code>roles</code> claim to <code>ROLE_*</code>.' },
    { title: 'Toggle: an attacker intercepts the code',
      html: seq('Stolen code without the verifier', [[0, 3, 'POST /oauth2/token (stolen code)', 'bad'], [3, 0, '400 invalid_grant', 'bad'], [1, 3, 'POST with right verifier'], [3, 1, '200 tokens']], [3]) + pre(
'# a fresh code GXCRIxrpM0dU… leaks to an attacker who also knows the client secret\n' +
'grant_type=authorization_code&code=GXCRIxrpM0dU…&redirect_uri=…          -> 400 {"error":"invalid_grant"}\n' +
'… &code_verifier=lbNwvisvSxW0bePobhXtDqeX-lIh2vTvjV5-MNtFDSY (guessed)    -> 400 {"error":"invalid_grant"}\n' +
'… &code_verifier=PUzMAjxaepaZRckU_lxBUK-ztlawDxzaxoViFVtdBlw (the real one) -> 200 tokens'),
      caption: 'Without the verifier the code is worthless, even with the client secret. In this run the two failed attempts did not burn the code: the real client redeemed it afterwards. That is PKCE\'s whole point, and why RFC 9700 recommends it for confidential clients too.' },
    { title: 'Toggle: wrong audience',
      html: seq('Tokens for someone else', [[1, 4, 'Bearer ID token', 'bad'], [4, 1, '401 invalid_token', 'bad']], [4]) + pre(
'# the ID token (aud=orders-web) or a token minted for billing-api, sent to orders-api\n' +
'<<< 401\n' +
'WWW-Authenticate: Bearer error="invalid_token",\n' +
'  error_description="An error occurred while attempting to decode the Jwt: The aud claim is not valid",\n' +
'  error_uri="https://tools.ietf.org/html/rfc6750#section-3.1",\n' +
'  resource_metadata="http://127.0.0.1:18172/.well-known/oauth-protected-resource"'),
      caption: 'Rejected only because this resource server was configured with <code>audiences: orders-api</code>. A second resource server with Spring\'s default settings answered <strong>200</strong> to the billing-api token.' },
    { title: 'Toggle: expiry and the 60-second clock skew',
      html: seq('Expired token', [[1, 4, 'Bearer (exp + 45 s)'], [4, 1, '200'], [1, 4, 'Bearer (exp + 62 s)', 'bad'], [4, 1, '401 Jwt expired', 'bad']], [4]) + pre(
'# client-credentials token from a client configured with a 10 s lifetime\n' +
'iat 06:00:56Z   exp 06:01:06Z\n' +
'at exp + 45 s  -> 200\n' +
'at exp + 62 s  -> 401 Bearer error="invalid_token",\n' +
'                  error_description="… Jwt expired at 2026-12-15T06:01:06Z"'),
      caption: 'Spring allows 60 s of clock skew by default, so a token 45 s past <code>exp</code> still worked and one 62 s past did not. Keep access tokens short and the skew small.' }
  ];

  var TOKEN_CHECKS = {
    type: 'tableviz',
    title: 'What the resource server did with each token',
    intro: '<p>Every row is a real request to <code>GET /api/orders</code> or <code>/api/me</code> on a Spring Security 7.2 resource server. "default" means Spring\'s default JWT settings (no <code>audiences</code>).</p>',
    frames: [{
      caption: 'Signature, issuer, expiry and algorithm are always checked. The audience is checked only when you configure it. A missing scope is 403, not 401.',
      tables: [{
        columns: ['token sent', 'server', 'status', 'error_description (abridged)'],
        rows: [
          ['valid access token (aud=orders-api)', 'audiences=orders-api', '200', '–'],
          ['no Authorization header', 'audiences=orders-api', '401', 'none: header is just Bearer resource_metadata="…"'],
          ['last 6 signature chars changed', 'audiences=orders-api', '401', 'Signed JWT rejected: Invalid signature'],
          ['ID token (aud=orders-web)', 'audiences=orders-api', '401', 'The aud claim is not valid'],
          ['billing-svc token (aud=billing-api)', 'audiences=orders-api', '401', 'The aud claim is not valid'],
          ['billing-svc token, /api/me', 'default', '200', '– (audience not checked)'],
          ['billing-svc token, /api/orders', 'default', '403', 'insufficient_scope'],
          ['alg=none, unsigned', 'audiences=orders-api', '401', 'Unsupported algorithm of none'],
          ['HS256 signed with the RSA public key', 'audiences=orders-api', '401', 'Another algorithm expected, or no matching key(s) found'],
          ['expired 62 s ago', 'audiences=orders-api', '401', 'Jwt expired at 2026-12-15T06:01:06Z'],
          ['access token whose code was later replayed', 'audiences=orders-api', '200', '– (JWT checked locally; see the revocation section)']
        ],
        mark: { rows: { 0: 'match', 5: 'warn', 10: 'warn' } }
      }]
    }]
  };

LP.registerLesson({
  id: '15.5',
  title: 'OAuth2 & OIDC: roles, authorization code + PKCE, JWT validation, resource servers',
  objectives: [
    'Name the four OAuth roles, and separate OAuth 2.0 (delegated authorization) from OpenID Connect (sign-in).',
    'Step through authorization code + PKCE and say what each parameter (state, nonce, code_challenge, code_verifier) defends against.',
    'Choose the right grant: code + PKCE, client credentials, refresh tokens with rotation; know why implicit and password are gone.',
    'List the checks a Spring resource server performs on a JWT, and add the audience check it skips by default.',
    'Tell an ID token from an access token, and choose between JWTs and opaque tokens with introspection.'
  ],
  sections: [
    {
      id: 'roles',
      title: 'The cast: four roles and three tokens',
      html: `
<p>Think of a hotel valet key. You (the owner) give the valet a key that starts the car and opens the door, but not the boot or the glovebox. The valet never gets your house keys.
<dfn data-g="oauth2">OAuth 2.0</dfn> does the same for APIs: an app gets a limited, revocable <em>token</em> instead of your password. RFC 6749 names four roles:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Role</th><th scope="col">Who</th><th scope="col">In this lesson's lab</th></tr></thead>
<tbody><tr><td>Resource owner</td><td>the user who can grant access</td><td>user <code>c-42</code></td></tr>
<tr><td>Client</td><td>the app that wants access</td><td>web app <code>orders-web</code> (port 18174)</td></tr>
<tr><td><dfn data-g="authorization-server">Authorization server</dfn></td><td>signs the user in, issues tokens</td><td>Spring Security 7.2's built-in server (18171)</td></tr>
<tr><td><dfn data-g="resource-server">Resource server</dfn></td><td>the API that accepts tokens</td><td><code>orders-api</code> (18172)</td></tr></tbody></table></div>
<p>OAuth is about <em>authorization</em>: "this client may read your orders". It says nothing reliable about who the user is. <dfn data-g="oidc">OpenID Connect</dfn> adds sign-in on top: ask for the <code>openid</code> scope and you also receive an ID token. Three tokens, three jobs:</p>
<ul>
<li><dfn data-g="access-token">Access token</dfn>: sent to the API as <code>Authorization: Bearer …</code>. Short-lived (300 s in the lab).</li>
<li><dfn data-g="id-token">ID token</dfn>: a <dfn data-g="jwt">JWT</dfn> for the <em>client</em>, saying who signed in and when.</li>
<li>Refresh token: lets the client get new access tokens without sending the user back to the login page.</li>
</ul>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>Each token has one audience. Access tokens are for APIs, ID tokens are for the client. Most OAuth bugs come from a token reaching a party it was not meant for.</p></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: Spring Authorization Server as a separate project</span>
<p>Until Spring Security 6.x, the authorization server was a separate project. Since <strong>7.0</strong> it is part of Spring Security (<code>spring-security-oauth2-authorization-server</code>, versioned with Security; 7.2.0 under Boot 4.2), configured with <code>http.oauth2AuthorizationServer(…)</code>. Most teams still use a managed identity provider (Keycloak, Okta, Entra ID); everything in this lesson applies to those too.</p></aside>`
    },
    {
      id: 'code-pkce',
      title: 'Authorization code + PKCE, step by step',
      html: `
<p>The <dfn data-g="authorization-code-grant">authorization code grant</dfn> splits the work into two channels. The <em>front channel</em> goes through the browser: redirects that anyone watching the URL can see. The <em>back channel</em> is a direct HTTPS call from the client to the token endpoint. Tokens only ever travel on the back channel.</p>
<p>The weak point is the code itself: it crosses the front channel. <dfn data-g="pkce">PKCE</dfn> (RFC 7636, "pixy") makes a stolen code useless:</p>
<ol>
<li>The client invents a random <code>code_verifier</code> of 43–128 characters and keeps it.</li>
<li>It sends <code>code_challenge = BASE64URL(SHA-256(code_verifier))</code> with <code>code_challenge_method=S256</code> on the front channel.</li>
<li>On the back channel it sends the verifier itself. The server hashes it and compares. A thief who saw only the challenge cannot reverse the hash.</li>
</ol>
<p>Two more parameters protect the client: <code>state</code> must come back unchanged (it rejects answers to requests the client never made, a CSRF defence), and <code>nonce</code> must reappear inside the ID token (it stops replayed ID tokens).
Step through a real run below. Each frame shows the actual parameters, abbreviated with … where a value is long.</p>`,
      widget: {
        type: 'stepper',
        title: 'Auth code + PKCE (captured from a real run)',
        intro: '<p>Lanes: browser, client app, authorization server, token endpoint, resource server. The last three frames are the "what if" toggles: a stolen code, a token for the wrong audience, and an expired token.</p>',
        steps: STEPS
      }
    },
    {
      id: 'pkce-facts',
      title: 'What the authorization server enforced',
      html: `
<div class="callout"><span class="callout-title">Worked example: PKCE and single-use codes on Spring Security 7.2</span>
<ul>
<li><strong>Stolen code.</strong> Redeeming a fresh code without <code>code_verifier</code>, or with a guessed one, returned <code>400 {"error":"invalid_grant"}</code>. The real client then redeemed the same code with its verifier: 200.</li>
<li><strong>PKCE is required by default.</strong> The confidential client's settings, left at their defaults, printed <code>requireProofKey=true</code>. An authorization request without <code>code_challenge</code> was redirected back with <code>error=invalid_request&amp;error_description=OAuth 2.0 Parameter: code_challenge</code>. The public client behaved the same way.</li>
<li><strong>Codes are single-use.</strong> Redeeming the first code a second time: <code>400 invalid_grant</code>. After that replay, the refresh token from the first exchange was also refused (<code>invalid_grant</code>), and introspecting the first access token said <code>{"active":false}</code>. This matches RFC 9700: a server <em>should</em> revoke tokens issued from a code that is used twice.</li>
<li><strong>But the JWT still worked.</strong> The same "revoked" access token was sent to the JWT resource server: <strong>200</strong>. The resource server validates the signature and expiry locally and never asks the authorization server. Section "Opaque tokens" shows the alternative.</li>
</ul></div>
<p><strong>Public clients</strong> (a single-page app or mobile app, which cannot keep a secret) use the same flow without a client secret, so PKCE is their only proof. RFC 9700 says public clients MUST use PKCE and recommends it for confidential clients too, because it also stops <em>code injection</em>: an attacker pasting a stolen code into their own session. In the lab, the public client <code>spa</code> got a consent page by default and its token response had no refresh token at all.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: "we have a client secret, so we don't need PKCE"</span>
<p>The secret proves <em>which client</em> redeems the code, not that it is the same login session that started the flow. PKCE binds the code to the instance that asked for it. Spring's client and authorization server both default to PKCE for the code flow; leave it on.</p></aside>`
    },
    {
      id: 'grants',
      title: 'Choosing a grant: what is in, what is out',
      html: `
<div class="table-scroll"><table><thead><tr><th scope="col">Grant</th><th scope="col">Use it for</th><th scope="col">Status</th></tr></thead>
<tbody><tr><td>Authorization code + PKCE</td><td>any app acting for a signed-in user: server-side web apps, SPAs (ideally via a backend), mobile</td><td>the default choice</td></tr>
<tr><td><dfn data-g="client-credentials-grant">Client credentials</dfn></td><td>service-to-service calls with no user</td><td>current</td></tr>
<tr><td>Refresh token</td><td>renewing access tokens without a new login</td><td>current; rotate them</td></tr>
<tr><td>Implicit (<code>response_type=token</code>)</td><td>formerly SPAs</td><td>RFC 9700: SHOULD NOT; dropped from OAuth 2.1</td></tr>
<tr><td>Resource owner password</td><td>formerly "trusted" first-party apps</td><td>RFC 9700: MUST NOT; dropped from OAuth 2.1; removed from Spring Security 7.0</td></tr></tbody></table></div>
<p>The lab's authorization server confirmed the last two rows. Its discovery document listed <code>"response_types_supported":["code"]</code>; a <code>response_type=token</code> request got HTTP 400 and no token; and <code>grant_type=password</code> got <code>{"error":"unsupported_grant_type","error_description":"OAuth 2.0 Parameter: grant_type"}</code>.</p>
<p><strong>Client credentials</strong> in one exchange: <code>POST /oauth2/token</code> with HTTP Basic <code>billing-svc:…</code> and <code>grant_type=client_credentials&amp;scope=billing.read</code> returned an access token whose <code>sub</code> is the client itself (<code>billing-svc</code>) and no refresh token: the service simply asks again.</p>
<p><strong>Refresh tokens</strong> are long-lived (one hour by default in this server) and powerful. <dfn data-g="refresh-token-rotation">Rotation</dfn> limits the damage of a stolen one. With rotation on, using a refresh token returned a <em>new</em> refresh token, and replaying the old one returned <code>400 invalid_grant</code>. RFC 9700 requires public clients' refresh tokens to be rotated or sender-constrained. Note the server default: <code>reuseRefreshTokens</code> is <code>true</code>, so rotation must be switched on for confidential clients:</p>
<pre><code class="language-java">RegisteredClient.withId("1").clientId("orders-web")
    // ... grant types, redirect URI, scopes ...
    .tokenSettings(TokenSettings.builder().reuseRefreshTokens(false).build())   // rotate
    .build();</code></pre>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: implicit flow, password grant, and "OAuth 2.1"</span>
<p>The implicit flow returned the access token in the redirect URL fragment, where it leaked into history and logs. The password grant handed the user's password to the client. RFC 9700 (January 2025) forbids the password grant and discourages implicit. OAuth 2.1 consolidates these rules (PKCE required, implicit and password removed), but it is <strong>still an Internet-Draft</strong>: revision -18, dated 11 December 2026. Spring Security 7.0 removed password-grant support.</p></aside>`
    },
    {
      id: 'tokens',
      title: 'ID token vs access token',
      html: `
<p>Both tokens in the run were RS256-signed JWTs from the same issuer with the same key id. Their claims show their different jobs:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Claim</th><th scope="col">Access token</th><th scope="col">ID token</th></tr></thead>
<tbody><tr><td><code>aud</code> (audience)</td><td><code>orders-api</code>: the API</td><td><code>orders-web</code>: the client id</td></tr>
<tr><td>permissions</td><td><code>scope</code>: openid, profile, orders.read</td><td>none</td></tr>
<tr><td>sign-in facts</td><td>none</td><td><code>auth_time</code>, <code>nonce</code>, <code>sid</code>, <code>azp</code></td></tr>
<tr><td>lifetime in the run</td><td>300 s</td><td>1800 s</td></tr></tbody></table></div>
<p>OIDC Core says the ID token's <code>aud</code> MUST contain the client's id, and the client must check its signature, <code>iss</code>, <code>aud</code>, <code>exp</code> and that <code>nonce</code> matches what it sent. Spring's <code>oauth2Login</code> does those checks for you.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: sending the ID token to an API</span>
<p>It is "a JWT the user has", so it is tempting to use it as a bearer token. It carries no scopes and is addressed to the client. In the run, <code>orders-api</code> with an audience check rejected it: <code>401 … The aud claim is not valid</code>. Without the audience check it would have been accepted: the next section shows why that default matters.</p></aside>`
    },
    {
      id: 'jwt-validation',
      title: 'How a resource server validates a JWT',
      html: `
<p>A JWT is three base64url parts: header, claims, signature. Anyone can decode the first two (try it: they are just JSON); only the signature proves who issued them. Spring's JWT resource server, per its docs and our run, does this for every request:</p>
<ol>
<li><strong>Signature</strong> with the issuer's public key, chosen by the header's <code>kid</code> from the <dfn data-g="jwks">JWKS</dfn> document (<code>/oauth2/jwks</code>). New keys are picked up automatically, which is how key rotation works.</li>
<li><strong>Algorithm</strong>: <code>NimbusJwtDecoder</code> trusts only <strong>RS256</strong> by default. Change it with <code>jws-algorithms</code> if your issuer uses ES256.</li>
<li><strong><code>iss</code></strong> must equal the configured issuer.</li>
<li><strong><code>exp</code> and <code>nbf</code></strong> with a default clock skew of <strong>60 s</strong>.</li>
<li><strong><code>aud</code>: not checked by default.</strong> You must add it.</li>
</ol>
<pre><code class="language-yaml">spring:
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: http://127.0.0.1:18171   # discovery happens at the first request, not at startup
          audiences: orders-api                # without this line, any token from the issuer is accepted</code></pre>
<div class="callout"><span class="callout-title">Worked example: the token minted for another service</span>
<p><code>billing-svc</code> got a token with <code>aud=billing-api</code> and scope <code>billing.read</code>. It sent it to two copies of orders-api:</p>
<ul><li>Default settings, endpoint that only needs authentication: <strong>200</strong>. Spring accepted a token meant for a different service.</li>
<li>Same token, with <code>audiences: orders-api</code>: <strong>401</strong>, <code>The aud claim is not valid</code>.</li></ul>
<p>RFC 9700 says access tokens SHOULD be audience-restricted and each resource server must reject tokens not meant for it. Scopes alone do not save you once two services share scope names.</p></div>
<p><dfn data-g="audience-claim">Audience</dfn> aside, the failures are reported per RFC 6750: <code>401</code> with <code>WWW-Authenticate: Bearer error="invalid_token", error_description="…"</code> for a bad token, <code>403</code> with <code>error="insufficient_scope"</code> for a good token without the needed scope, and a bare challenge with no error code when no token was sent. Spring Security 7.2 also put <code>resource_metadata="…/.well-known/oauth-protected-resource"</code> to its challenges, pointing at the protected-resource metadata document defined by RFC 9728.</p>
<p><strong><dfn data-g="alg-confusion">Algorithm confusion</dfn>.</strong> Some old JWT libraries trusted the token's own <code>alg</code> header. Two classic forgeries both failed against Spring: <code>alg=none</code> with no signature (<code>Unsupported algorithm of none</code>) and an HS256 token whose HMAC key was the server's <em>public</em> RSA key (<code>Another algorithm expected, or no matching key(s) found</code>).</p>
<p><strong>Mapping claims to authorities.</strong> The <code>scope</code> (or <code>scp</code>) claim becomes <code>SCOPE_*</code> authorities and <code>getName()</code> returns <code>sub</code>. To add roles from a custom claim, combine converters; this produced <code>ROLE_USER</code> next to the <code>SCOPE_*</code> authorities in the run (the extra <code>FACTOR_BEARER</code> authority came from Spring Security itself and was not configured by us):</p>
<pre><code class="language-java">@Bean
JwtAuthenticationConverter jwtAuthConverter() {
    var scopes = new JwtGrantedAuthoritiesConverter();          // scope -&gt; SCOPE_*
    var roles = new JwtGrantedAuthoritiesConverter();
    roles.setAuthoritiesClaimName("roles");
    roles.setAuthorityPrefix("ROLE_");                         // roles -&gt; ROLE_*
    var conv = new JwtAuthenticationConverter();
    conv.setJwtGrantedAuthoritiesConverter(new DelegatingJwtGrantedAuthoritiesConverter(scopes, roles));
    return conv;
}</code></pre>`,
      widget: TOKEN_CHECKS
    },
    {
      id: 'opaque',
      title: 'Opaque tokens, introspection and revocation',
      html: `
<p>A JWT is self-contained, so a resource server can check it alone, which is fast and keeps working while the authorization server is busy. The price is revocation: a JWT stays valid until it expires, as the replayed-code test showed. An opaque token is a random string (128 characters in the run) that means nothing on its own. The resource server asks the authorization server about it on each request, using <dfn data-g="token-introspection">token introspection</dfn> (RFC 7662).</p>
<pre><code class="language-bash">POST /oauth2/introspect                 # the resource server authenticates as orders-api
token=ORmdaHlue7t4u0ag…
&lt;&lt;&lt; 200 {"active":true,"sub":"orders-opaque","scope":"orders.read","client_id":"orders-opaque",
         "iss":"http://127.0.0.1:18171","exp":1797314611,"token_type":"Bearer", …}

POST /oauth2/revoke   token=ORmdaHlue7t4u0ag…        &lt;&lt;&lt; 200
POST /oauth2/introspect   token=ORmdaHlue7t4u0ag…    &lt;&lt;&lt; 200 {"active":false}
GET  /api/orders (opaque-token resource server)      &lt;&lt;&lt; 401 … error_description="Provided token isn't active"</code></pre>
<p>Revocation took effect on the very next request. RFC 7662 lets a resource server cache introspection results to save calls, at the cost of accepting a revoked token until the cache entry expires. For an inactive token the answer is only <code>{"active":false}</code>, with no reason given.</p>
<pre><code class="language-yaml">spring.security.oauth2.resourceserver.opaquetoken:
  introspection-uri: http://127.0.0.1:18171/oauth2/introspect
  client-id: orders-api
  client-secret: \${ORDERS_API_SECRET}</code></pre>
<div class="table-scroll"><table><thead><tr><th scope="col"></th><th scope="col">JWT</th><th scope="col">Opaque + introspection</th></tr></thead>
<tbody><tr><td>Check cost</td><td>local signature check</td><td>one HTTP call per request (cacheable)</td></tr>
<tr><td>Revocation</td><td>not until <code>exp</code>; keep tokens short</td><td>immediate (unless cached)</td></tr>
<tr><td>Auth server down</td><td>still validates</td><td>requests fail</td></tr>
<tr><td>Data exposure</td><td>claims readable by anyone holding the token</td><td>nothing readable</td></tr></tbody></table></div>
<p>Ways to "revoke" a JWT: keep access tokens short (minutes) and revoke the refresh token; keep a deny-list of <code>jti</code> values for emergencies; or use opaque tokens where instant revocation is a requirement.</p>`
    },
    {
      id: 'spring-login',
      title: 'Spring as the client: oauth2Login',
      html: `
<p>Writing the flow by hand is a learning exercise. In an app, Spring's OAuth2 client does it. A few properties register the client and point at the issuer:</p>
<pre><code class="language-yaml">spring.security.oauth2.client:
  registration:
    orders-web:
      provider: demo
      client-id: orders-web
      client-secret: \${ORDERS_WEB_SECRET}
      authorization-grant-type: authorization_code
      scope: openid,profile,orders.read
  provider:
    demo:
      issuer-uri: http://127.0.0.1:18171</code></pre>
<pre><code class="language-java">http.authorizeHttpRequests(r -&gt; r.anyRequest().authenticated())
    .oauth2Login(Customizer.withDefaults());</code></pre>
<div class="callout"><span class="callout-title">Worked example: what oauth2Login sent, unprompted</span>
<p>Opening the app redirected to <code>/oauth2/authorization/orders-web</code>, which redirected to the authorization server with these parameters (captured):</p>
<pre><code class="language-bash">response_type=code
client_id=orders-web
scope=openid profile orders.read
state=jtcwDR2uMv34fxpdd16pz568BNosuy2W8B6WjsBx4uI=
redirect_uri=http://127.0.0.1:18174/login/oauth2/code/orders-web
nonce=XjQ2nDlaHyuq0eXSxi_yrvb9WzGkA-g35d5NFRPVWPc
code_challenge=92uke1Oe87--SdcmPGAYHW_g4zZPVF7_mzppkJG83O0
code_challenge_method=S256</code></pre>
<p>PKCE, <code>state</code> and <code>nonce</code> were all there although this is a confidential client, and the redirect URI followed the default pattern <code>{baseUrl}/login/oauth2/code/{registrationId}</code>. After sign-in, the app's principal was a <code>DefaultOidcUser</code> named <code>c-42</code> with authorities <code>OIDC_USER, SCOPE_openid, SCOPE_orders.read, SCOPE_profile</code>.</p></div>
<p>To call an API from this app with the user's access token, use the OAuth2 client support for <code>RestClient</code> or HTTP service clients (7.0 added <code>@ClientRegistrationId</code> for the latter).</p>`
    },
    {
      id: 'mistakes',
      title: 'Common mistakes, deeper topics and interviews',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>Not validating <code>aud</code>.</strong> Spring's default accepts any token from the issuer; a token for service A works at service B.</li>
<li><strong>Using the ID token as an access token</strong>, or reading permissions from it.</li>
<li><strong>Accepting <code>alg=none</code> or sharing one HS256 secret across services.</strong> Anyone with the secret can mint tokens for every service. Prefer asymmetric keys and an algorithm allow-list.</li>
<li><strong>Implicit flow or password grant</strong> in new code.</li>
<li><strong>Long-lived access tokens</strong> with no rotation, or refresh tokens that are never rotated.</li>
<li><strong>Loose redirect URIs.</strong> RFC 9700 requires exact matching; the lab server rejected a redirect URI with an extra path segment (HTTP 400, no redirect).</li>
<li><strong>Tokens in <code>localStorage</code></strong> of a browser app, where any XSS can read them (lesson 15.6).</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: sender-constrained tokens, BFF, token exchange, key rotation</summary><div>
<p><strong>Sender-constrained tokens.</strong> A bearer token works for whoever holds it. RFC 9700 says access tokens SHOULD be sender-constrained, with mutual TLS or DPoP, so a stolen token is useless without the client's private key. <span class="uncertain">Spring Security supports both on the resource server and authorization server side; check the current reference for your exact version before relying on it.</span></p>
<p><strong>BFF (backend for frontend).</strong> Instead of giving a single-page app tokens, a small server-side component does the code flow, keeps the tokens, and gives the browser only an HttpOnly session cookie. The SPA never touches a token, which removes the XSS-steals-token problem (but brings CSRF back, lesson 15.6).</p>
<p><strong>Token relay vs token exchange.</strong> A gateway can forward the user's token unchanged (relay), or swap it for a new token with a narrower audience for each downstream service (OAuth token exchange). The lab server's discovery document advertised the token-exchange grant.</p>
<p><strong>Key rotation.</strong> The issuer publishes old and new public keys in its JWKS, starts signing with the new <code>kid</code>, and drops the old key once tokens signed with it have expired. Resource servers fetch the JWKS again when they meet an unknown <code>kid</code>.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Walk through code + PKCE. Why PKCE for a confidential client?" Front and back channel; verifier and challenge; it stops a stolen or injected code from being redeemed; RFC 9700 recommends it for all clients.</li>
<li>"Service B accepts tokens minted for service A. Why, and the fix?" No audience validation (Spring's default). Configure <code>audiences</code> or a <code>JwtClaimValidator</code>, and have the issuer set a specific <code>aud</code> per API.</li>
<li>"How do you revoke a JWT?" You mostly can't before <code>exp</code>: short lifetimes plus refresh-token revocation, a <code>jti</code> deny-list, or opaque tokens with introspection.</li>
<li>"OAuth2 or OIDC for 'Sign in with X'?" OIDC: you need the ID token's identity claims; plain OAuth only proves the client got access.</li></ul></aside>`
    }
  ],
  takeaways: [
    'OAuth 2.0 delegates access with tokens; OIDC adds sign-in via an ID token when the <code>openid</code> scope is requested.',
    'Authorization code + PKCE: the challenge travels through the browser, the verifier only on the back channel, so a stolen code is useless.',
    'Implicit and password grants are out (RFC 9700; OAuth 2.1 is still a draft). Use client credentials for services and rotate refresh tokens.',
    'Spring\'s JWT resource server checks signature (RS256 by default), <code>iss</code>, <code>exp</code>/<code>nbf</code> (60 s skew), but <strong>not <code>aud</code></strong> unless you configure it.',
    'ID tokens are for the client (<code>aud</code> = client id); access tokens are for APIs. Never swap them.',
    'JWTs validate locally but cannot be revoked before expiry; opaque tokens with introspection revoke instantly at the cost of a call.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'Which value travels through the browser in the authorization request of the code + PKCE flow?',
      choices: ['code_challenge', 'code_verifier', 'client_secret', 'refresh_token'], answer: 0,
      explain: '<p>Only the SHA-256 hash (<code>code_challenge</code>) goes on the front channel. The <code>code_verifier</code> is sent later on the back channel to the token endpoint, and secrets and tokens never appear in browser URLs.</p>' },
    { id: 'q2', type: 'fill', prompt: 'With <code>code_challenge_method=S256</code>, the challenge is BASE64URL of which hash of the verifier? (name the algorithm)',
      answer: 'SHA-256', accept: ['sha256', 'sha-256', 'SHA256'],
      explain: '<p><code>code_challenge = BASE64URL(SHA-256(code_verifier))</code> (RFC 7636). For the verifier <code>v7epoHS3erzJVkY2BrfeSTlzaYMK4KqixfT5PEeYHBU</code> the run produced <code>wypuuln-57aYtMHciMM2etqLqu8mNS1FosXvDSO5zJQ</code>, and Node\'s crypto gave the same value.</p>' },
    { id: 'q3', type: 'scenario', stem: '<p>Service <em>orders-api</em> uses Spring\'s JWT resource server with only <code>issuer-uri</code> set. A token the same issuer minted for <em>billing-api</em> (<code>aud=billing-api</code>) is sent to an orders-api endpoint that requires only authentication.</p>',
      prompt: 'What happens, and what is the fix?',
      choices: ['200; add audiences: orders-api (or a JwtClaimValidator on aud)', '401; nothing to fix', '403; add the orders.read scope to the token', '401; switch to opaque tokens'], answer: 0,
      explain: '<p>Spring does not validate <code>aud</code> by default, so the run returned <strong>200</strong>. With <code>audiences: orders-api</code> the same token got <code>401 … The aud claim is not valid</code>.</p>' },
    { id: 'q4', type: 'tf', prompt: 'If a confidential client has a client secret, the authorization server in Spring Security 7.2 lets it skip PKCE by default.', answer: false,
      explain: '<p>False. The confidential client\'s default settings printed <code>requireProofKey=true</code>, and a request without <code>code_challenge</code> was answered with <code>error=invalid_request</code> (<code>OAuth 2.0 Parameter: code_challenge</code>). The 7.0 release enabled PKCE by default.</p>' },
    { id: 'q5', type: 'mcq', prompt: 'A JWT access token expired at 10:00:00 and the resource server uses Spring\'s default settings. When is it first rejected?',
      choices: ['Shortly after 10:01:00 (60 s skew)', 'At 10:00:00 exactly', 'At 10:05:00', 'Never; JWTs are checked only at login'], answer: 0,
      explain: '<p>The default clock skew is 60 s. In the run a token was accepted 45 s after <code>exp</code> and rejected 62 s after it with <code>Jwt expired at …</code>.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'Which claim set identifies an OIDC ID token rather than an access token, in the run?',
      choices: ['aud = the client id, plus nonce and auth_time', 'aud = the API, plus scope', 'only sub and exp', 'a roles claim'], answer: 0,
      explain: '<p>The ID token had <code>aud=orders-web</code> (the client), <code>azp</code>, <code>auth_time</code>, <code>nonce</code> and <code>sid</code>. The access token had <code>aud=orders-api</code> and <code>scope</code>. The <code>roles</code> claim was a custom addition to the access token.</p>' },
    { id: 'q7', type: 'mcq', prompt: 'An attacker obtains an authorization code (and even the client secret) but not the code_verifier. What does the token endpoint return?',
      choices: ['400 invalid_grant', '200 with tokens', '401 invalid_client', '302 back to the login page'], answer: 0,
      explain: '<p>Both the missing-verifier and guessed-verifier attempts returned <code>400 {"error":"invalid_grant"}</code>. The legitimate client then redeemed the same code successfully.</p>' },
    { id: 'q8', type: 'scenario', stem: '<p>Security asks for "logout must kill API access within seconds". Your APIs use 15-minute JWT access tokens validated locally.</p>',
      prompt: 'Which change meets the requirement most directly?',
      choices: ['Switch those APIs to opaque tokens checked by introspection (no or very short caching)', 'Increase the clock skew to 0 s', 'Rotate refresh tokens', 'Add the aud check'], answer: 0,
      explain: '<p>A JWT stays valid until <code>exp</code>: in the run, an access token the server had already marked inactive still got 200 from the JWT resource server. Opaque tokens are checked on every request; after <code>/oauth2/revoke</code> the next call got <code>401 … Provided token isn\'t active</code>. Refresh-token rotation and <code>aud</code> help other threats.</p>' },
    { id: 'q9', type: 'tf', prompt: 'OAuth 2.1 has been published as an RFC that removes the implicit and password grants.', answer: false,
      explain: '<p>False. As of December 2026 it is still an Internet-Draft (revision -18, 11 December 2026). The removal of those grants is already backed by RFC 9700, the OAuth 2.0 Security Best Current Practice.</p>' },
    { id: 'q10', type: 'mcq', prompt: 'A forged token has header <code>{"alg":"HS256"}</code> and is HMAC-signed with the issuer\'s public RSA key. What did Spring\'s resource server do?',
      choices: ['401: another algorithm expected, or no matching key found', '200: the HMAC is valid', '403: insufficient_scope', '500: decoding error'], answer: 0,
      explain: '<p><code>NimbusJwtDecoder</code> trusts only RS256 by default, so the HS256 token was refused with <code>401</code>. An <code>alg=none</code> token got <code>Unsupported algorithm of none</code>.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'The four OAuth 2.0 roles?', back: 'Resource owner (user), client (app), authorization server (issues tokens), resource server (API).' },
    { id: 'f2', front: 'OAuth 2.0 vs OIDC?', back: 'OAuth delegates access (access tokens). OIDC adds authentication: the <code>openid</code> scope yields an ID token about the sign-in.' },
    { id: 'f3', front: 'PKCE in one line?', back: 'Send <code>BASE64URL(SHA-256(verifier))</code> with the authorization request, the verifier (43–128 chars) with the token request (RFC 7636).' },
    { id: 'f4', front: '<code>state</code> vs <code>nonce</code>?', back: '<code>state</code>: echoed in the redirect; stops forged responses (CSRF). <code>nonce</code>: echoed inside the ID token; stops ID-token replay.' },
    { id: 'f5', front: 'Grants allowed vs forbidden today?', back: 'Use: authorization code + PKCE, client credentials, refresh token. Out: implicit (SHOULD NOT) and password (MUST NOT), RFC 9700.' },
    { id: 'f6', front: 'JWT checks Spring does by default?', back: 'Signature via JWKS (RS256 only), <code>iss</code>, <code>exp</code>/<code>nbf</code> with 60 s skew. <strong>Not</strong> <code>aud</code>: add <code>audiences</code>.' },
    { id: 'f7', front: 'JWT registered claims (RFC 7519)?', back: '<code>iss</code>, <code>sub</code>, <code>aud</code>, <code>exp</code>, <code>nbf</code>, <code>iat</code>, <code>jti</code>.' },
    { id: 'f8', front: '401 vs 403 from a resource server?', back: '401 <code>invalid_token</code> (bad, expired, wrong audience) or no token; 403 <code>insufficient_scope</code> (valid token, missing scope). RFC 6750.' },
    { id: 'f9', front: 'Refresh token rotation?', back: 'Each use returns a new refresh token and invalidates the old one. Spring AS default <code>reuseRefreshTokens=true</code>; set it to false to rotate.' },
    { id: 'f10', front: 'JWT vs opaque token?', back: 'JWT: local check, fast, no revocation before <code>exp</code>. Opaque: introspection call per request (RFC 7662), instant revocation.' },
    { id: 'f11', front: 'Key RFC numbers?', back: '6749 OAuth 2.0 · 6750 Bearer · 7519 JWT · 7636 PKCE · 7662 introspection · 9700 security BCP · 9728 protected resource metadata.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Configure a resource server.</strong> <code>orders-api</code> must accept only tokens from <code>https://idp.example.com/realms/shop</code> that are meant for it, allow <code>GET /api/orders/**</code> only with scope <code>orders.read</code>, and map a <code>roles</code> claim to <code>ROLE_*</code> authorities. Write the properties and the security configuration.</p>',
      hint: '<p>Two properties, one <code>hasAuthority</code> rule, and a <code>DelegatingJwtGrantedAuthoritiesConverter</code>.</p>',
      solution: '<pre><code class="language-yaml">spring.security.oauth2.resourceserver.jwt:\n  issuer-uri: https://idp.example.com/realms/shop\n  audiences: orders-api</code></pre><pre><code class="language-java">http.authorizeHttpRequests(r -&gt; r\n        .requestMatchers(HttpMethod.GET, "/api/orders/**").hasAuthority("SCOPE_orders.read")\n        .anyRequest().authenticated())\n    .oauth2ResourceServer(o -&gt; o.jwt(j -&gt; j.jwtAuthenticationConverter(jwtAuthConverter())));</code></pre><p>with the converter from the validation section. The same shape was run against the lab issuer: a token for <code>billing-api</code> got 401, the user token got 200 with <code>ROLE_USER</code> and <code>SCOPE_orders.read</code>.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Annotate a PKCE trace.</strong> For each item, say which step it appears in (authorization request, redirect, token request, token response) and what attack it stops: <code>state</code>, <code>code_challenge</code>, <code>code</code>, <code>code_verifier</code>, <code>nonce</code>, the client secret.</p>',
      solution: '<ul><li><code>state</code>: authorization request, echoed in the redirect; stops forged authorization responses (CSRF).</li><li><code>code_challenge</code>: authorization request; commits to the verifier without revealing it.</li><li><code>code</code>: redirect; a short-lived, single-use grant (128 chars, 5-minute lifetime in the run).</li><li><code>code_verifier</code>: token request; proves the redeemer started the flow, so a stolen or injected code fails (<code>invalid_grant</code>).</li><li><code>nonce</code>: authorization request, then inside the ID token in the token response; stops ID-token replay.</li><li>Client secret: token request (HTTP Basic); proves which client is redeeming. It does not replace PKCE.</li></ul>' },
    { id: 'e3',
      prompt: '<p><strong>Find the bug.</strong> Service B accepts tokens minted for service A. Both use Spring\'s resource server with only <code>issuer-uri</code>, and the identity provider puts <code>aud</code> = the requested API in each token. List two fixes, one per side.</p>',
      solution: '<p>Resource server side: set <code>spring.security.oauth2.resourceserver.jwt.audiences</code> (or add a <code>JwtClaimValidator</code> on <code>aud</code>), so B rejects <code>aud=A</code> with <code>401 invalid_token</code>, as in the run. Issuer side: issue tokens with a specific audience per API (and narrow scopes), rather than one token that every service accepts. Defence in depth: also give each service its own scope names.</p>' }
  ],
  sources: [
    { kind: 'web', title: 'RFC 7636: Proof Key for Code Exchange by OAuth Public Clients', publisher: 'IETF', url: 'https://datatracker.ietf.org/doc/html/rfc7636', retrieved: '2026-12-02' },
    { kind: 'web', title: 'RFC 9700: Best Current Practice for OAuth 2.0 Security', publisher: 'IETF', url: 'https://www.rfc-editor.org/rfc/rfc9700.html', retrieved: '2026-12-15' },
    { kind: 'web', title: 'draft-ietf-oauth-v2-1 (OAuth 2.1), status page, revision -18', publisher: 'IETF datatracker', url: 'https://datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/', retrieved: '2026-12-15' },
    { kind: 'web', title: 'RFC 7519: JSON Web Token (JWT)', publisher: 'IETF', url: 'https://datatracker.ietf.org/doc/html/rfc7519', retrieved: '2026-12-02' },
    { kind: 'web', title: 'RFC 6750: Bearer Token Usage (WWW-Authenticate errors)', publisher: 'IETF', url: 'https://www.rfc-editor.org/rfc/rfc6750.html', retrieved: '2026-12-15' },
    { kind: 'web', title: 'RFC 7662: OAuth 2.0 Token Introspection', publisher: 'IETF', url: 'https://www.rfc-editor.org/rfc/rfc7662.html', retrieved: '2026-12-15' },
    { kind: 'web', title: 'RFC 9728: OAuth 2.0 Protected Resource Metadata', publisher: 'IETF', url: 'https://www.rfc-editor.org/rfc/rfc9728.html', retrieved: '2026-12-15' },
    { kind: 'web', title: 'OpenID Connect Core 1.0 (ID Token, ID Token validation)', publisher: 'OpenID Foundation', url: 'https://openid.net/specs/openid-connect-core-1_0.html', retrieved: '2026-12-15' },
    { kind: 'web', title: 'OAuth 2.0 Resource Server JWT', publisher: 'Spring Security reference', url: 'https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html', retrieved: '2026-12-15' },
    { kind: 'web', title: 'OAuth 2.0 Login: core configuration', publisher: 'Spring Security reference', url: 'https://docs.spring.io/spring-security/reference/servlet/oauth2/login/core.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'What\'s New in Spring Security 7.0 (AS merged, PKCE default, password grant removed)', publisher: 'Spring', url: 'https://docs.spring.io/spring-security/reference/7.0/whats-new.html', retrieved: '2026-12-15' },
    { kind: 'web', title: 'Spring Authorization Server moving to Spring Security 7.0', publisher: 'Spring blog', url: 'https://spring.io/blog/2025/09/11/spring-authorization-server-moving-to-spring-security-7-0/', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'All requests, responses, decoded claims, error descriptions, defaults (requireProofKey=true, access token 5 min, code 5 min, refresh token 1 h, reuseRefreshTokens=true) and the oauth2Login parameters were captured from an in-process run of Spring Security 7.2.0 (built-in authorization server, two JWT resource servers, an opaque-token resource server, an oauth2Login client) on Spring Boot 4.2.0 / Temurin 25.0.5.1, 2026-12-15. Keys and secrets were throwaway values. The S256 challenge was re-computed independently with Node.js crypto.' }
  ]
});
})();
