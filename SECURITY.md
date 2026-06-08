# Security Guide — CA Final Revision Tracker

## Pre-Deployment Checklist

Complete every item before going live.

### 1. Secrets & Environment Variables

Copy `.env.example` to `.env` and fill in all values:

```bash
cp .env.example .env
```

| Variable | Required | Notes |
|---|---|---|
| `GEMINI_API_KEY` | ✅ | From Google AI Studio |
| `APP_URL` | ✅ | Full HTTPS URL of your frontend (e.g. `https://app.yourdomain.com`) |
| `RAZORPAY_KEY_ID` | ✅ | Must start with `rzp_live_` in production |
| `RAZORPAY_KEY_SECRET` | ✅ | Never expose client-side |
| `RAZORPAY_WEBHOOK_SECRET` | ✅ | A long random string — generate with: `python3 -c "import secrets; print(secrets.token_hex(32))"` |
| `ADMIN_EMAIL` | ✅ | The single admin account email address |
| `BEHIND_PROXY` | Optional | Set to `1` if running behind a load balancer / reverse proxy that injects `X-Forwarded-For` |
| `ENVIRONMENT` | Optional | Set to `development` locally to enable CORS for localhost |

> **⚠️ NEVER commit `.env` to version control.**
> The `.gitignore` blocks all `.env*` files. Verify with `git status` before pushing.

### 2. Firebase / GCP Setup

- [ ] Enable the **Identity Toolkit API** in your GCP project:
  `https://console.cloud.google.com/apis/library/identitytoolkit.googleapis.com`
  This is required for `auth.verify_id_token()` to work. The insecure JWT fallback has been removed.

- [ ] Deploy the updated `firestore.rules` file:
  ```bash
  firebase deploy --only firestore:rules
  ```

- [ ] Verify the Firestore rules are active in the Firebase Console under **Firestore > Rules**.

### 3. Admin Account Setup

On first login with the admin email:
1. The frontend will call `/api/admin/claim`
2. The server verifies the token cryptographically and sets `admin: true` as a custom claim
3. The admin UI becomes visible only after the claim is confirmed

If the claim ever needs to be revoked:
```bash
# In a Python shell with firebase-admin initialised
from firebase_admin import auth
auth.set_custom_user_claims("ADMIN_UID", {"admin": False})
```

### 4. Razorpay Webhook

In your Razorpay Dashboard → Webhooks:
- Set the endpoint URL to: `https://your-app.com/api/razorpay-webhook`
- Set **Active Events**: `payment.captured`
- Set the **Webhook Secret** to exactly the same value as `RAZORPAY_WEBHOOK_SECRET` in your `.env`
- The webhook secret **must be a random string**, not a URL

### 5. Rate Limiting

Rate limiting uses the `_ratelimit` Firestore collection (Admin SDK writes only).
- Default: 30 requests per 60 seconds per IP
- Tune `RATE_LIMIT_REQUESTS` and `RATE_LIMIT_WINDOW_SECONDS` in `server.py` if needed
- The collection is automatically blocked from client access by Firestore rules

### 6. CORS

The `APP_URL` environment variable controls which origin is allowed to make cross-origin requests to the API. Set it to your exact frontend URL including scheme and no trailing slash:
```
APP_URL=https://tracker.yourdomain.com
```

---

## Security Architecture Summary

| Layer | Mechanism |
|---|---|
| Authentication | Firebase Auth (RS256 JWT via `auth.verify_id_token`) |
| Admin authorisation | Server-issued custom claim `admin: true` |
| Subscription writes | Server-only via Firebase Admin SDK |
| Rate limiting | Firestore-backed (survives restarts, multi-worker safe) |
| Webhook integrity | HMAC-SHA256 with `hmac.compare_digest` (constant-time) |
| Prompt injection | Structured prompt with sandboxed user data section |
| XSS | DOMPurify on all user-rendered HTML |
| Secret management | Environment variables only — no secrets in source |

---

## Reporting Vulnerabilities

If you discover a security issue, please contact the maintainer privately before public disclosure.
