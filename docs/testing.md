# Testing — verification evidence

PharmaGO's core logic is tested automatically with **Vitest**, and the health warning is also
tested as a rendered component with **React Testing Library**. Every test that proves an
acceptance criterion is named after it (for example `US1-AC2: …`), so a test run can be read
directly as evidence.

The logic under test lives in plain functions, not inside page components, and the pages call
these same functions:

| Function                                                                         | File                  | Used by                                                                      |
| -------------------------------------------------------------------------------- | --------------------- | ---------------------------------------------------------------------------- |
| `compareOptions(offers, medicineId, sort, filters)`                              | `src/lib/pricing.ts`  | Options page (`/compare/:id`)                                                |
| `bestOffer(offers, medicineId)`, `cheapestOffer(…)`                              | `src/lib/pricing.ts`  | medicine page, medicine cards, "Best price" badge                            |
| `orderTotals(items, method)`                                                     | `src/lib/pricing.ts`  | cart, checkout                                                               |
| `getWarnings(medicine, conditions)`                                              | `src/lib/health.ts`   | `HealthWarning` component on the medicine page                               |
| `useVoiceSearch(…)`, `voiceErrorMessage(code)`                                   | `src/lib/voice.ts`    | microphone button in `SearchBar` (home, search)                              |
| `validateUrgentOrder`, `createUrgentRequest`, `sortRequests`, `setRequestStatus` | `src/lib/requests.ts` | urgent order form (Emergency), admin Requests tab                            |
| `validateCallback`, `createCallbackRequest`                                      | `src/lib/requests.ts` | "Call me back" (Need help? on Home, Support on tracking), admin Requests tab |
| `useMyLocation`, `formatCoords`, `locationErrorMessage`                          | `src/lib/location.ts` | "Show my location" on the Emergency screen                                   |

## User stories → acceptance criteria → tests

**US1** — As an elderly user, I want to see the same medicine in different pharmacies, so that I
can buy it at the lowest price.

**US2** — As a user with diabetes, I want to be warned about medicines that are not safe for me,
so that I don't buy the wrong one.

**US3** — As an elderly user who finds typing hard, I want to search by speaking, so that I can
find a medicine without the keyboard.

**US4** — As a pharmacy operator, I want urgent phone orders listed with the most urgent and newest
first, so that I call people back quickly.

**US5** — As an elderly user in an emergency, I want to call an ambulance safely, know what to tell
the operator and order medicine urgently, so that I get help fast.

**US6** — As an elderly user with a question, I want to ask PharmaGO to call me back, so that I
can talk to a person without waiting on the phone.

| Story | Acceptance criterion                                                                                        | Test (file › name)                                                                                                                                                                                         | Status  |
| ----- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| US1   | **AC1** "Browse other options" shows at least 3 pharmacies with their prices for every medicine             | `price-comparison.test.ts` › US1-AC1: every medicine is offered by at least 3 pharmacies, each with a price                                                                                                | ✅ Pass |
| US1   | **AC2** With "Cheapest" selected, the pharmacy with the lowest price is shown first                         | `price-comparison.test.ts` › US1-AC2: with Cheapest selected, the lowest price is shown first                                                                                                              | ✅ Pass |
| US1   | **AC2** (example from the design)                                                                           | `price-comparison.test.ts` › US1-AC2: cheapest offer is first for Fanigan (Sog'lom Plus, 31,500 sum)                                                                                                       | ✅ Pass |
| US1   | **AC3** For Fanigan the best match pharmacy is Horoshiy Pharm                                               | `price-comparison.test.ts` › US1-AC3: the best match pharmacy for Fanigan is Horoshiy Pharm                                                                                                                | ✅ Pass |
| US2   | **AC1** With "Diabetes" ticked, Teraflu shows "Not recommended for you" with the reason                     | `health.test.ts` › US2-AC1: with Diabetes ticked, Teraflu is flagged with the reason                                                                                                                       | ✅ Pass |
| US2   | **AC1** (rendered UI)                                                                                       | `health-warning.test.tsx` › US2-AC1: shows 'Not recommended for you' with the reason for Teraflu when Diabetes is ticked                                                                                   | ✅ Pass |
| US2   | **AC2** With no conditions ticked, the warning is not shown                                                 | `health.test.ts` › US2-AC2: with no conditions ticked, Teraflu is not flagged                                                                                                                              | ✅ Pass |
| US2   | **AC2** (rendered UI)                                                                                       | `health-warning.test.tsx` › US2-AC2: shows no warning for Teraflu when no conditions are ticked                                                                                                            | ✅ Pass |
| US3   | **AC1** In a browser without speech recognition (e.g. Firefox) the microphone button is hidden              | `voice-search.test.tsx` › US3-AC1: hides the microphone button when the browser has no speech recognition                                                                                                  | ✅ Pass |
| US3   | **AC2** Otherwise a large (48 px) button labelled "Search by voice" is shown                                | `voice-search.test.tsx` › US3-AC2: shows a large 'Search by voice' button when speech recognition is available                                                                                             | ✅ Pass |
| US3   | **AC3** Listening in English, words appear live, then the search runs with the recognised text              | `voice-search.test.tsx` › US3-AC3: listens in English, shows the words live, then searches for the recognised phrase                                                                                       | ✅ Pass |
| US3   | **AC4** Microphone permission denied → "Microphone access is blocked…"                                      | `voice-search.test.tsx` › US3-AC4: explains in plain English when microphone access is blocked                                                                                                             | ✅ Pass |
| US3   | **AC5** Nothing heard → "We didn't hear anything. Try again."                                               | `voice-search.test.tsx` › US3-AC5: says 'We didn't hear anything' when speech ends with no words                                                                                                           | ✅ Pass |
| US3   | **AC6** Stop cancels listening and resets the button, without searching                                     | `voice-search.test.tsx` › US3-AC6: Stop cancels listening and resets the button without searching                                                                                                          | ✅ Pass |
| US4   | **AC1** Required fields are checked with clear messages                                                     | `requests.test.ts` › US4-AC1: accepts a complete form / gives a clear message for every missing required field (2 tests)                                                                                   | ✅ Pass |
| US4   | **AC2** A sent order is saved as type "urgent", status "New", with the time                                 | `requests.test.ts` › US4-AC2: saves type 'urgent', status 'New', the time and the trimmed form                                                                                                             | ✅ Pass |
| US4   | **AC3** Urgent requests first, then newest first                                                            | `requests.test.ts` › US4-AC3: shows urgent requests first, then the newest first                                                                                                                           | ✅ Pass |
| US4   | **AC4** Status New → Called back → Closed; New ones are counted on the tab                                  | `requests.test.ts` › US4-AC4: changes the status New → Called back → Closed and counts the New ones                                                                                                        | ✅ Pass |
| US5   | **AC1** "Call ambulance" asks first; "Yes, call 103" is a tel:103 link                                      | `emergency.test.tsx` › US5-AC1: asks first, and the confirm button is a real tel:103 link                                                                                                                  | ✅ Pass |
| US5   | **AC2** 103 is always shown large, with "On a computer? Call 103 from your phone."                          | `emergency.test.tsx` › US5-AC2: always shows 103 large, with a hint for computers                                                                                                                          | ✅ Pass |
| US5   | **AC3** The operator card shows the default address, and conditions only with consent                       | `emergency.test.tsx` › US5-AC3: shows the default address and health conditions only with consent                                                                                                          | ✅ Pass |
| US5   | **AC4** "Show my location" shows rounded coordinates, accuracy and Copy; nothing is saved                   | `emergency.test.tsx` › US5-AC4: shows rounded coordinates and accuracy with a Copy button                                                                                                                  | ✅ Pass |
| US5   | **AC5** Location permission denied → a plain-English message                                                | `emergency.test.tsx` › US5-AC5: explains a blocked location permission in plain English                                                                                                                    | ✅ Pass |
| US5   | **AC6** Empty required fields show red messages and nothing is saved                                        | `emergency.test.tsx` › US5-AC6: shows red messages for empty required fields and saves nothing                                                                                                             | ✅ Pass |
| US5   | **AC7** Sending saves an urgent request and shows the call-back confirmation                                | `emergency.test.tsx` › US5-AC7: saves an urgent request with status New and confirms the call-back                                                                                                         | ✅ Pass |
| US6   | **AC1** Name and phone are checked with clear red messages; the question is optional                        | `requests.test.ts` › US6-AC1 (2 tests); `callback.test.tsx` › US6-AC1: shows red messages for a missing name and phone and saves nothing                                                                   | ✅ Pass |
| US6   | **AC2** Sending saves type "callback", status "New", time, preferred time and question, and thanks the user | `requests.test.ts` › US6-AC2: saves type 'callback', status 'New', the time, preferred time and question; `callback.test.tsx` › US6-AC2: saves a callback request with the chosen time and thanks the user | ✅ Pass |
| US6   | **AC3** Support on the tracking page attaches the order number                                              | `callback.test.tsx` › US6-AC3: the Support button opens the form and attaches the order number; `requests.test.ts` › US6-AC3: keeps the order number when sent from an order                               | ✅ Pass |
| US6   | **AC4** Admin list: urgent first, then call-backs, each newest first                                        | `requests.test.ts` › US6-AC4: lists urgent requests first, then call-backs, each newest first                                                                                                              | ✅ Pass |
| US6   | **AC5** Same statuses New → Called back → Closed, counted as New                                            | `requests.test.ts` › US6-AC5: call-backs use the same statuses and count as New                                                                                                                            | ✅ Pass |

### Supporting tests

| Area          | Test (file › name)                                                                                                                                                                                                   | Status  |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| Out of stock  | `price-comparison.test.ts` › out-of-stock offers are excluded from best match and cheapest                                                                                                                           | ✅ Pass |
| Out of stock  | `price-comparison.test.ts` › out-of-stock offers are listed last on the Options page                                                                                                                                 | ✅ Pass |
| Out of stock  | `price-comparison.test.ts` › returns no best match when no pharmacy has the medicine in stock                                                                                                                        | ✅ Pass |
| Sorting       | `price-comparison.test.ts` › Closest sorts pharmacies by distance                                                                                                                                                    | ✅ Pass |
| Filters       | `price-comparison.test.ts` › Free delivery filter keeps only pharmacies with free delivery                                                                                                                           | ✅ Pass |
| Filters       | `price-comparison.test.ts` › 24/7 filter keeps only pharmacies open 24/7                                                                                                                                             | ✅ Pass |
| Filters       | `price-comparison.test.ts` › filters combine: free delivery and 24/7 together can leave no pharmacy                                                                                                                  | ✅ Pass |
| Totals        | `price-comparison.test.ts` › adds the drone fee (15,000 sum) to the subtotal                                                                                                                                         | ✅ Pass |
| Totals        | `price-comparison.test.ts` › adds the courier fee (10,000 sum) to the subtotal                                                                                                                                       | ✅ Pass |
| Totals        | `price-comparison.test.ts` › charges no delivery for an empty order                                                                                                                                                  | ✅ Pass |
| Health        | `health.test.ts` › does not flag Teraflu for an unrelated condition (asthma)                                                                                                                                         | ✅ Pass |
| Health        | `health.test.ts` › lists every matching condition when several are ticked                                                                                                                                            | ✅ Pass |
| Health        | `health.test.ts` › only reports conditions the medicine conflicts with (Fanigan: ulcer, kidney, asthma but not diabetes)                                                                                             | ✅ Pass |
| Best match    | `pricing.test.ts` › lets price outweigh distance; sorts scores best first                                                                                                                                            | ✅ Pass |
| Demo data     | `data.test.ts` › 6 consistency checks (offers, unique prices, design values, sum format, box colours)                                                                                                                | ✅ Pass |
| Routing       | `app-routing.test.tsx` › matches a page for / instead of falling back to not found                                                                                                                                   | ✅ Pass |
| Privacy       | `privacy.test.ts` › consent rule (4 tests) and delete my data (3 tests) — see `docs/security.md`                                                                                                                     | ✅ Pass |
| Privacy       | `privacy-store.test.tsx` › consent, logout and delete my data checked against the real store and `localStorage` (4 tests)                                                                                            | ✅ Pass |
| Medicine page | `pricing.test.ts` › same medicine in other pharmacies: sorted cheapest first, difference sign, Lowest price / Best match badges, pack size, nothing to save when already cheapest                                    | ✅ Pass |
| Demo data     | `data.test.ts` › every medicine in ≥ 4 pharmacies with ≥ 3 prices; cheaper and dearer than the best match (5–25%)                                                                                                    | ✅ Pass |
| Voice search  | `voice-search.test.tsx` › never stays in the listening state when the browser refuses to start                                                                                                                       | ✅ Pass |
| Voice search  | `voice-search.test.tsx` › error codes → plain-English messages; recognised pieces joined into one phrase (2 tests)                                                                                                   | ✅ Pass |
| Requests      | `requests.test.ts` › short phone and quantity outside 1–20 rejected; medicine outside the catalogue allowed; catalogue match in any case; suggestions by name or symptom (4 tests)                                   | ✅ Pass |
| Emergency     | `emergency.test.tsx` › conditions hidden without consent, Log in hint when logged out; location unavailable / no geolocation messages; coordinate and accuracy formatting; form prefilled from the profile (4 tests) | ✅ Pass |
| Call me back  | `callback.test.tsx` › prefills the name and phone from the profile                                                                                                                                                   | ✅ Pass |

**Do the tests really catch bugs?** As a check, we broke the code on purpose (reversed the
"Cheapest" sort and switched off the health check). The US1-AC2 and US2-AC1 tests then failed,
and passed again once the code was restored. For the Emergency screen we did the same: replacing the
`tel:103` link, reversing the request sort and removing the "location blocked" message made
US5-AC1, US4-AC3 and US5-AC5 fail. For call-backs, not passing the order number from Support and
putting call-backs before urgent requests made US6-AC3 and US6-AC4 fail.

## How to run the tests

```sh
npm install                          # once
npm test                             # run all tests once
npm test -- --reporter=verbose       # list every test by name (output below)
npm run test:watch                   # re-run on every file change while developing
```

**Continuous integration:** `.github/workflows/ci.yml` runs `npm ci`, `npm test` and
`npm run build` on GitHub Actions for every push to `main`. Each commit shows a green check (✓)
or a red cross (✗) on GitHub; the runs are listed under the repository's **Actions** tab.

## Latest test run

Local run on 1 December 2026 (Windows 11, Node 24.14.0, npm 11.9.0), command
`npm test -- --reporter=verbose` (timings removed):

```text
 RUN  v4.1.12
 ✓ src/test/requests.test.ts > US4: urgent phone order validation > US4-AC1: accepts a complete form
 ✓ src/test/requests.test.ts > US4: urgent phone order validation > US4-AC1: gives a clear message for every missing required field
 ✓ src/test/requests.test.ts > US4: urgent phone order validation > rejects a short phone number and quantities outside 1–20
 ✓ src/test/requests.test.ts > US4: urgent phone order validation > allows a medicine that is not in our catalogue
 ✓ src/test/requests.test.ts > US4: saving an urgent request > US4-AC2: saves type 'urgent', status 'New', the time and the trimmed form
 ✓ src/test/requests.test.ts > US4: saving an urgent request > links a catalogue medicine typed in any case, and keeps a typed one as it is
 ✓ src/test/requests.test.ts > US4: saving an urgent request > suggests catalogue medicines by name or symptom
 ✓ src/test/requests.test.ts > US4: requests in the admin panel > US4-AC3: shows urgent requests first, then the newest first
 ✓ src/test/requests.test.ts > US4: requests in the admin panel > US4-AC4: changes the status New → Called back → Closed and counts the New ones
 ✓ src/test/requests.test.ts > US6: call me back requests > US6-AC1: accepts a complete form; the question is optional
 ✓ src/test/requests.test.ts > US6: call me back requests > US6-AC1: asks for the name and a full phone number with clear messages
 ✓ src/test/requests.test.ts > US6: call me back requests > US6-AC2: saves type 'callback', status 'New', the time, preferred time and question
 ✓ src/test/requests.test.ts > US6: call me back requests > US6-AC3: keeps the order number when sent from an order
 ✓ src/test/requests.test.ts > US6: call me back requests > US6-AC4: lists urgent requests first, then call-backs, each newest first
 ✓ src/test/requests.test.ts > US6: call me back requests > US6-AC5: call-backs use the same statuses and count as New
 ✓ src/test/data.test.ts > demo data > gives every medicine at least one offer
 ✓ src/test/data.test.ts > demo data > sells every medicine in at least 4 pharmacies (in stock) with at least 3 different prices
 ✓ src/test/data.test.ts > demo data > has cheaper and more expensive pharmacies than the best match (about 5–25% apart)
 ✓ src/test/data.test.ts > demo data > only has offers for known medicines and pharmacies, at most one per pair
 ✓ src/test/data.test.ts > demo data > has different prices across pharmacies for the same medicine
 ✓ src/test/data.test.ts > demo data > matches the design's Fanigan offer at Horoshiy Pharm
 ✓ src/test/data.test.ts > demo data > formats prices in sum
 ✓ src/test/data.test.ts > demo data > gives every medicine without a photo its own box colour
 ✓ src/test/privacy-store.test.tsx > store privacy behaviour > does not save health conditions when the user did not consent
 ✓ src/test/privacy-store.test.tsx > store privacy behaviour > saves health conditions when the user consented
 ✓ src/test/privacy-store.test.tsx > store privacy behaviour > log out removes the health conditions from storage
 ✓ src/test/privacy-store.test.tsx > store privacy behaviour > starts with no delivery address, and log out removes saved addresses
 ✓ src/test/privacy-store.test.tsx > store privacy behaviour > delete my data removes everything PharmaGO stored and does not write it back
 ✓ src/test/health-warning.test.tsx > US2: HealthWarning component > US2-AC1: shows 'Not recommended for you' with the reason for Teraflu when Diabetes is ticked
 ✓ src/test/health-warning.test.tsx > US2: HealthWarning component > US2-AC2: shows no warning for Teraflu when no conditions are ticked
 ✓ src/test/voice-search.test.tsx > US3: voice search > US3-AC1: hides the microphone button when the browser has no speech recognition
 ✓ src/test/voice-search.test.tsx > US3: voice search > US3-AC2: shows a large 'Search by voice' button when speech recognition is available
 ✓ src/test/voice-search.test.tsx > US3: voice search > US3-AC3: listens in English, shows the words live, then searches for the recognised phrase
 ✓ src/test/callback.test.tsx > US6: Call me back form > US6-AC1: shows red messages for a missing name and phone and saves nothing
 ✓ src/test/voice-search.test.tsx > US3: voice search > US3-AC4: explains in plain English when microphone access is blocked
 ✓ src/test/voice-search.test.tsx > US3: voice search > US3-AC5: says 'We didn't hear anything' when speech ends with no words
 ✓ src/test/voice-search.test.tsx > US3: voice search > US3-AC6: Stop cancels listening and resets the button without searching
 ✓ src/test/voice-search.test.tsx > US3: voice search > never stays in the listening state when the browser refuses to start
 ✓ src/test/voice-search.test.tsx > voice helpers > maps error codes to plain-English messages
 ✓ src/test/voice-search.test.tsx > voice helpers > joins recognised pieces into one tidy phrase
 ✓ src/test/emergency.test.tsx > US5: call ambulance > US5-AC1: asks first, and the confirm button is a real tel:103 link
 ✓ src/test/emergency.test.tsx > US5: call ambulance > US5-AC2: always shows 103 large, with a hint for computers
 ✓ src/test/emergency.test.tsx > US5: what to tell the operator > US5-AC3: shows the default address and health conditions only with consent
 ✓ src/test/callback.test.tsx > US6: Call me back form > US6-AC2: saves a callback request with the chosen time and thanks the user
 ✓ src/test/callback.test.tsx > US6: Call me back form > prefills the name and phone from the profile
 ✓ src/test/callback.test.tsx > US6: Support on the tracking page > US6-AC3: the Support button opens the form and attaches the order number
 ✓ src/test/emergency.test.tsx > US5: what to tell the operator > hides health conditions without consent and shows a hint when logged out
 ✓ src/test/emergency.test.tsx > US5: what to tell the operator > US5-AC4: shows rounded coordinates and accuracy with a Copy button
 ✓ src/test/emergency.test.tsx > US5: what to tell the operator > US5-AC5: explains a blocked location permission in plain English
 ✓ src/test/emergency.test.tsx > US5: what to tell the operator > explains when the location is unavailable or the browser has no geolocation
 ✓ src/test/emergency.test.tsx > US5: what to tell the operator > formats coordinates to 5 decimals and accuracy in m or km
 ✓ src/test/emergency.test.tsx > US5: urgent phone order form > US5-AC6: shows red messages for empty required fields and saves nothing
 ✓ src/test/emergency.test.tsx > US5: urgent phone order form > US5-AC7: saves an urgent request with status New and confirms the call-back
 ✓ src/test/emergency.test.tsx > US5: urgent phone order form > prefills name, phone and address from the profile
 ✓ src/test/price-comparison.test.ts > US1: compare the same medicine across pharmacies > US1-AC1: every medicine is offered by at least 3 pharmacies, each with a price
 ✓ src/test/price-comparison.test.ts > US1: compare the same medicine across pharmacies > US1-AC2: with Cheapest selected, the lowest price is shown first
 ✓ src/test/price-comparison.test.ts > US1: compare the same medicine across pharmacies > US1-AC2: cheapest offer is first for Fanigan (Sog'lom Plus, 31,500 sum)
 ✓ src/test/price-comparison.test.ts > US1: compare the same medicine across pharmacies > US1-AC3: the best match pharmacy for Fanigan is Horoshiy Pharm
 ✓ src/test/price-comparison.test.ts > price comparison details > out-of-stock offers are excluded from best match and cheapest
 ✓ src/test/price-comparison.test.ts > price comparison details > out-of-stock offers are listed last on the Options page
 ✓ src/test/price-comparison.test.ts > price comparison details > returns no best match when no pharmacy has the medicine in stock
 ✓ src/test/price-comparison.test.ts > price comparison details > Closest sorts pharmacies by distance
 ✓ src/test/price-comparison.test.ts > price comparison details > Free delivery filter keeps only pharmacies with free delivery
 ✓ src/test/price-comparison.test.ts > price comparison details > 24/7 filter keeps only pharmacies open 24/7
 ✓ src/test/price-comparison.test.ts > price comparison details > filters combine: free delivery and 24/7 together can leave no pharmacy
 ✓ src/test/price-comparison.test.ts > order totals > adds the drone fee (15,000 sum) to the subtotal
 ✓ src/test/price-comparison.test.ts > order totals > adds the courier fee (10,000 sum) to the subtotal
 ✓ src/test/price-comparison.test.ts > order totals > charges no delivery for an empty order
 ✓ src/test/address.test.ts > address validation > accepts an address with city, district, street and house number
 ✓ src/test/address.test.ts > address validation > uses Tashkent as the default city
 ✓ src/test/address.test.ts > address validation > asks for every required field on an empty form
 ✓ src/test/address.test.ts > address validation > treats fields with only spaces as empty
 ✓ src/test/address.test.ts > address validation > asks for a house number when the street has none
 ✓ src/test/address.test.ts > address validation > does not require apartment, entrance or note
 ✓ src/test/address.test.ts > address validation > limits the length of fields
 ✓ src/test/address.test.ts > address formatting > joins the filled fields into one line
 ✓ src/test/address.test.ts > saved address list > makes the first address the default
 ✓ src/test/address.test.ts > saved address list > keeps the old default when adding another address, unless asked
 ✓ src/test/address.test.ts > saved address list > changes the default address
 ✓ src/test/address.test.ts > saved address list > edits an address and trims its fields
 ✓ src/test/address.test.ts > saved address list > moves the default to another address when the default is deleted
 ✓ src/test/privacy.test.ts > consent rule > does not save health conditions without consent
 ✓ src/test/privacy.test.ts > consent rule > saves health conditions with consent
 ✓ src/test/privacy.test.ts > consent rule > drops conditions from a saved user who never gave consent
 ✓ src/test/privacy.test.ts > consent rule > keeps conditions for a user who gave consent
 ✓ src/test/privacy.test.ts > delete my data > removes every key PharmaGO stored and nothing else
 ✓ src/test/privacy.test.ts > delete my data > does nothing when there is no data
 ✓ src/test/privacy.test.ts > delete my data > removes data left by older app versions on load, but keeps the current data
 ✓ src/test/tracking.test.ts > tracking from the order's creation time > is packaging right after the order
 ✓ src/test/tracking.test.ts > tracking from the order's creation time > is on the way after packaging, halfway along the route after half the travel time
 ✓ src/test/tracking.test.ts > tracking from the order's creation time > is delivered after packaging and travel time
 ✓ src/test/tracking.test.ts > tracking from the order's creation time > continues where it would be when the user comes back later (no restart)
 ✓ src/test/tracking.test.ts > tracking from the order's creation time > never shows less than the status the admin set
 ✓ src/test/tracking.test.ts > tracking from the order's creation time > knows which orders are still current
 ✓ src/test/tracking.test.ts > tracking from the order's creation time > syncs saved statuses with the clock and keeps the same array when nothing changed
 ✓ src/test/tracking.test.ts > delivery window and route > shows a time window like 10:02–10:09 for drones and a longer one for couriers
 ✓ src/test/tracking.test.ts > delivery window and route > starts the route at the pharmacy and ends it at the home
 ✓ src/test/health.test.ts > US2: health warnings (getWarnings) > US2-AC1: with Diabetes ticked, Teraflu is flagged with the reason
 ✓ src/test/health.test.ts > US2: health warnings (getWarnings) > US2-AC2: with no conditions ticked, Teraflu is not flagged
 ✓ src/test/health.test.ts > US2: health warnings (getWarnings) > does not flag Teraflu for an unrelated condition (asthma)
 ✓ src/test/health.test.ts > US2: health warnings (getWarnings) > lists every matching condition when several are ticked
 ✓ src/test/health.test.ts > US2: health warnings (getWarnings) > only reports conditions the medicine conflicts with (Fanigan: ulcer, kidney, asthma but not diabetes)
 ✓ src/test/pricing.test.ts > best match scoring > lets price outweigh distance
 ✓ src/test/pricing.test.ts > best match scoring > sorts scores best first
 ✓ src/test/pricing.test.ts > same medicine in other pharmacies (medicine page) > lists the pharmacies sorted from cheapest to most expensive
 ✓ src/test/pricing.test.ts > same medicine in other pharmacies (medicine page) > shows cheaper pharmacies with a negative difference and dearer ones with a positive one
 ✓ src/test/pricing.test.ts > same medicine in other pharmacies (medicine page) > puts the Lowest price badge on the first row only and marks the best match
 ✓ src/test/pricing.test.ts > same medicine in other pharmacies (medicine page) > uses the selected pack size for prices and differences
 ✓ src/test/pricing.test.ts > same medicine in other pharmacies (medicine page) > has nothing to save when the current pharmacy is already the cheapest
 ✓ src/test/navigation.test.ts > Back button fallback (no browser history) > /medicine/fanigan goes to /home
 ✓ src/test/navigation.test.ts > Back button fallback (no browser history) > /compare/fanigan goes to /medicine/fanigan
 ✓ src/test/navigation.test.ts > Back button fallback (no browser history) > /cart goes to /home
 ✓ src/test/navigation.test.ts > Back button fallback (no browser history) > /checkout goes to /cart
 ✓ src/test/navigation.test.ts > Back button fallback (no browser history) > /track/PG-123456 goes to /orders
 ✓ src/test/navigation.test.ts > Back button fallback (no browser history) > /order/PG-123456 goes to /orders
 ✓ src/test/navigation.test.ts > Back button fallback (no browser history) > /orders goes to /home
 ✓ src/test/navigation.test.ts > Back button fallback (no browser history) > /saved goes to /home
 ✓ src/test/navigation.test.ts > Back button fallback (no browser history) > /profile goes to /home
 ✓ src/test/navigation.test.ts > Back button fallback (no browser history) > /privacy goes to /home
 ✓ src/test/navigation.test.ts > Back button fallback (no browser history) > /success/PG-123456 goes to /home
 ✓ src/test/navigation.test.ts > Back button fallback (no browser history) > /admin goes to /home
 ✓ src/test/navigation.test.ts > Back button fallback (no browser history) > is hidden on the welcome page and home, shown everywhere else
 ✓ src/test/app-routing.test.tsx > App routing > matches a page for / instead of falling back to not found
 Test Files  15 passed (15)
      Tests  123 passed (123)
```
