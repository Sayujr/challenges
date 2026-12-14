# Emails for the challenge site

Nothing here is deployed yet.

- `../emails.js` builds the email HTML. The page and these functions share it.
- `monthly.js` has two functions. `monthlyEmails` runs on the first of each month and writes progress, nudge and joined-challenge emails. `addAddress` takes the join and completion jobs the page writes to `mail`, looks up the owner's address in the private `notify` document, and writes the finished job to `mailReady`.
- The Trigger Email extension should watch `mailReady`. The page never has an address, which keeps addresses private.
- Needs the Blaze plan, a sender such as Resend set up as the extension's SMTP, and a copy of `emails.js` and `data/tasks.json` beside the functions.
- Not built: the "one book from a bingo line" email, "creator changes the list" email, and "Riku reviews a book on my card" email. Their settings are saved but nothing sends them yet.
