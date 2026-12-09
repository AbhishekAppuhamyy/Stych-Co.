# media security

Planned controls. Verify at the first part that introduces the affected data or operation.

Apply strict file upload security to:

- Product images.
- Profile images.
- Return evidence.
- Campaign assets.
- Videos.
- 3D models.
- Textures.
- Administrative uploads.

Implement:

- Authentication and authorization for uploads.
- File size limits.
- File type allowlists.
- MIME and file signature validation.
- Safe generated file identifiers.
- Filename sanitization.
- Path traversal prevention.
- Malware scanning or quarantine where appropriate.
- Image dimension limits.
- Protection against decompression bombs.
- Safe image decoding.
- Metadata removal where appropriate.
- Upload rate limits.
- Storage quotas.
- Restricted private file access.

Do not trust file extensions alone.

Do not permit executable uploads.

Treat SVG and HTML uploads as potentially active content.

Disallow them by default unless a secure processing and serving strategy exists.

Use backend-authorized Cloudinary uploads.

Never expose Cloudinary API secrets to the browser.

Restrict transformations and upload settings appropriately.

Serve private customer documents using authorized access or short-lived signed URLs.

Do not expose return evidence or customer documents through permanent public URLs.

When Resend integration is introduced:

- Keep API keys server-side.
- Use verified sender identities.
- Configure SPF.
- Configure DKIM.
- Configure an appropriate DMARC policy.
- Prevent email header injection.
- Escape untrusted template content.
- Rate limit password-reset and verification emails.
- Prevent email enumeration.
- Use cryptographically secure verification tokens.
- Store sensitive reset tokens in appropriately protected form.
- Use single-use expiring tokens.
- Invalidate used tokens.
- Avoid putting sensitive customer details in email URLs.
- Prevent open redirects.
- Use configured trusted application URLs.
- Protect email delivery webhooks.
- Avoid logging sensitive message contents.

Support unsubscribe and consent requirements for promotional communications.

Do not send actual development emails to real customers without authorization.
