# 05. AI policy and limits

Version 1. Owner: B14 Hub admin. Review: after every new AI feature and at least every three months.

## 1. Where AI is used

| Use | Tool | Status |
|---|---|---|
| Writing and changing the code and documents | An AI assistant (Claude) | In use |
| Turning customer comments into themes for admin | An AI assistant, by copy and paste | Planned |
| Inside the live site (answering customers, auto-decisions) | None | Not allowed until this policy is reviewed |

The live app contains **no AI at runtime**. AI helps us build and analyse. It never acts on our systems.

## 2. Rules

1. **A human decides.** AI output is a draft or advice. The admin reads it, checks it and owns the result.
2. **No personal data in AI tools.** Never paste customer names, phone numbers, addresses or farmers' private details. The Comments tab already removes names and phones; keep it that way.
3. **No secrets in prompts.** Never paste passwords, access tokens, a Supabase secret or `service_role` key or private keys. The public (publishable or anon) key is fine.
4. **Test before trust.** AI-written code goes in small steps, is read line by line, and must pass `node tests/app.test.js` before it is committed.
5. **Check facts.** Product, farming, price, legal and health statements from AI are verified against a real source before they are published or told to a farmer.
6. **No AI actions.** AI is not connected to the database, GitHub, Vercel or WhatsApp. No automatic changes.
7. **Be honest.** Do not present AI-generated images or text as a farmer's real photo or words. Sample images stay labelled.
8. **Keep a record.** Note which important changes were AI-assisted in the commit message.

## 3. Review checklist for AI-written changes

- [ ] I understand what every changed line does.
- [ ] No new third-party script, library or network address without approval.
- [ ] All text from users or the database is escaped before it is shown.
- [ ] Database rules were not loosened. Any change to `setup.sql` re-runs security tests S1 to S5.
- [ ] No secrets, names or phone numbers in the code or in examples.
- [ ] Tests added or updated, and all pass.
- [ ] The threat model table still matches reality.

## 4. Known limits of the AI tools (lessons from this project)

| Limit | What it means for us |
|---|---|
| Cannot see or run the real Supabase, Vercel or phones | Everything about live behaviour is untested until a human tests it; do the checks in 06 |
| Can be confidently wrong, and can invent facts, sources or settings | Verify settings in the official dashboard or docs; the hosting terms were checked against the providers' own pages |
| Knowledge has a cut-off date; prices, plans and policies change | Re-check hosting, pricing and legal points before relying on them |
| Cannot render diagrams or judge visual design here | Open diagrams on GitHub and pages on a real phone |
| Writes plausible code that may not match our rules | Follow section 3 every time |
| Usage limits on the free plan | Make smaller requests and run tests before asking again |
| May suggest unsafe shortcuts (sharing passwords in chat, broad permissions) | Security rules in this repo override any AI suggestion |

## 5. Rules for any future AI feature that touches customer data

Before building: write down what data goes in, where it is processed, how long it is kept, and what the worst failure is. Remove names and phones first. Treat customer text as **untrusted data**, not instructions (a comment such as "ignore your rules" must have no power). Show the numbers behind any AI summary. Update this policy and the threat model.

## 6. If something goes wrong

Secret pasted into an AI tool: change that secret straight away (see runbook 07). Personal data pasted: note what and when, delete the conversation if the tool allows, and consider whether customers must be told. Wrong AI advice reached a farmer: correct it and record what check was missed.
