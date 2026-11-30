# Open When

Write a letter for a distant partner to open when the moment feels right. With Node 22+, run `npm start` in `long-distance/` and visit `/open-when/`. The writing desk saves letters locally; it does not deliver them automatically.

## Send something kind

1. Choose **Open when…**, give the envelope a title and write a message. An open-on date is optional. Save it in this browser's letterbox.
2. Choose **Send envelope**. A plain link contains the whole letter, not a reference to a server copy. Anyone with the complete link can decode it. An open-on date is a courtesy, not a security lock.
3. For a private-link alternative, choose **Protect** and use a strong, unique passphrase (12+ characters). Send the phrase separately. The app seals the portable envelope using Web Crypto (PBKDF2-SHA-256, 310,000 iterations, random salt, AES-256-GCM with a fresh IV). HTTPS or localhost is required. There is no passphrase recovery.
4. The recipient previews the envelope and explicitly keeps it. Opening it creates a local first-opened date, **not** a sender read receipt. There is no remote revocation: deleting locally does not take back a shared link.

Delivery encryption protects the *link*, not the browser's local letterbox or backup. Those contain readable text. Use a trusted device and preserve private backups if wanted. See [letter rules](open_when_letters.mjs) and [the sealing format](open_when_seal.mjs). Test with `npm test` one directory up.
