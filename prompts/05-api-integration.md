# API Integration

**Id:** `api-integration`
**Category:** integration
**Tags:** http, types, retries, timeouts, errors

Build a small typed client for one HTTP API.

## Instructions

Use the HTTP client already in the repo, or the platform `fetch`. Do not add a general-purpose HTTP framework.

- Give the request, the success response, and each error you handle a real type. Do not let `any` or untyped JSON cross the boundary.
- Set a timeout on every call. Use a short default and let the caller override it.
- Retry only idempotent calls, and only transient failures: network errors, `408`, `429`, and `5xx`. Cap the attempts and back off. Do not retry other `4xx` responses.
- Map transport failures and non-success bodies to one error type. Include the status, a stable code, and the request id when the API sends one. Do not pass raw sockets or HTML error pages to callers.
- Send an idempotency key on unsafe retries when the API supports one.
- Read the base URL, credentials, and timeout from configuration. Never hardcode a secret.
- Honor caller cancellation when the runtime supports it.

## Deliver

- The client module
- The error type
- One example call
- Tests for a timeout, one retryable failure, and one non-retryable `4xx`

## Output

- Files added or changed
- How a caller distinguishes a timeout, a retryable failure, and a caller error
- How to run the tests
