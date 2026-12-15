# Rules for agents working on Bazimoon

These rules apply to every change in this repository, by any agent or contributor.

## English and Persian, always

Every feature ships in both English and Persian (fa, right-to-left).

- Never hard-code user-facing text. Add every string to both `frontend/bazimoon-app/src/i18n/en/*.ts` and `frontend/bazimoon-app/src/i18n/fa/*.ts`; the fa files are typed against en, so `npx tsc -b` fails if a key is missing.
- Write real Persian, not transliteration or machine-literal phrasing.
- Use `t()` for text and `n()` for numbers so Persian gets Persian digits.
- Check layouts in RTL: use logical CSS (`margin-inline-*`, `inset-inline-*`, `text-align: start`), flip directional icons, and force `dir="ltr"` only where content is inherently left-to-right (game boards, English words, links).
- Server text that reaches players (push notifications, reminders) also needs both languages, chosen from the player's language setting.

## Checks before committing

- Frontend: `cd frontend/bazimoon-app && npx tsc -b && npm run lint`
- Backend: `dotnet test src/Bazimoon.Tests`
