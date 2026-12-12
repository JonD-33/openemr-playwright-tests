# OpenEMR Clinic Workflow UI Tests (Playwright)

![tests](https://github.com/JonD-33/openemr-playwright-tests/actions/workflows/tests.yml/badge.svg)

End-to-end browser tests for the everyday work of a clinic front desk and exam room in
**OpenEMR**, the most widely used open-source electronic health record (EHR). The tests log
in, register patients, find them, book appointments, record vitals, charge the visit and
check the patient's bill, the same way a staff member would.

**27 tests × 3 browser engines (Chromium, Firefox, WebKit) · 81 runs · all passing · 5 OpenEMR defects found and documented**

![Patient checkout showing the bill for a visit](docs/screenshots/07-checkout-bill.png)

## Why this matters in healthcare

An EHR is where a clinic's day happens. If registration silently fails, the patient has no
chart. If a vital sign is saved wrong, a care decision is made on bad data. If a charge
doesn't reach the bill, the clinic isn't paid, or the patient is billed the wrong amount.

These tests follow one patient through the revenue cycle that every outpatient clinic runs:

```text
Register patient → Book appointment → Visit (vitals) → Charge the visit (fee sheet) → Checkout and payment
```

| Clinic risk | What the tests check |
|---|---|
| Duplicate charts for the same person | OpenEMR shows likely duplicates before creating a second record |
| Charts with missing identity data | Last name, first name and date of birth are required |
| Wrong age on the chart (drives dosing and screening) | Age shown on the dashboard matches the date of birth |
| Missed preventive care | Mammogram and Pap smear reminders appear for a 41-year-old woman, not for a man or a child |
| Wrong BMI category on the chart | Weight and height produce the right BMI and BMI category after saving |
| Charges that never reach the bill | A charged service appears on checkout at the price in the fee schedule, times the quantity |
| Balances that don't add up | Paying in full leaves a balance of $0.00 on the receipt |
| Unauthorised access to patient data | Pages can't be reached without logging in, a password typed in the wrong case is refused, and logging out ends the session |

## Screenshots

All screenshots use made-up test patients on a local, empty copy of OpenEMR.

| | |
|---|---|
| ![Login page](docs/screenshots/01-login.png) **1. Login** | ![New patient form](docs/screenshots/02-new-patient-form.png) **2. Registering a new patient** |
| ![Patient dashboard](docs/screenshots/03-patient-dashboard.png) **3. The new patient's dashboard** | ![Booking an appointment](docs/screenshots/04-book-appointment.png) **4. Booking an appointment** |
| ![Vitals saved on the visit](docs/screenshots/05-vitals-saved.png) **5. Vitals saved, with BMI worked out** | ![Fee sheet](docs/screenshots/06-fee-sheet.png) **6. Charging the visit on the fee sheet** |
| ![Checkout](docs/screenshots/07-checkout-bill.png) **7. The bill at checkout** | |

The pictures are made by [screenshots/readme.shots.ts](screenshots/readme.shots.ts), which
walks one patient through the whole workflow. Run `npm.cmd run screenshots` to refresh them.
When a test fails, Playwright also saves a screenshot, a video and a trace of that test in
`test-results/`.

## Setup and run (Windows PowerShell)

You need **Node.js** (version 20 or newer) and **Docker Desktop**. PowerShell often blocks
`npm` and `npx` scripts, so these steps use `npm.cmd` and `npx.cmd`, which always work.

```powershell
git clone https://github.com/JonD-33/openemr-playwright-tests.git
cd openemr-playwright-tests

# 1. Start a local OpenEMR (first start installs it: wait 3 to 5 minutes)
docker compose up -d
# Open http://localhost:8300 in your browser. When the login page shows, it's ready.
# Login: admin / pass

# 2. Install the test tools and browsers (one time)
npm.cmd ci
npx.cmd playwright install

# 3. Run the tests
npm.cmd test                 # all three browsers
npm.cmd run test:chromium    # Chromium only (fastest)
npm.cmd run test:headed      # watch the browser while it runs

# 4. See the HTML report
npm.cmd run report

# When you're done: stop OpenEMR and delete its test data
docker compose down -v
```

### Running against another OpenEMR

Set these before `npm.cmd test`:

```powershell
$env:OPENEMR_URL  = "https://demo.openemr.io/openemr"   # default: http://localhost:8300
$env:OPENEMR_USER = "admin"                             # default: admin
$env:OPENEMR_PASS = "pass"                              # default: pass
```

The public demo couldn't be reached from where this suite was built, so it hasn't been run
there. The tests create patients and add one test fee code (`ZZ001`), so only point them at
a demo or test system, never a live clinic.

## Project layout

```text
tests/                   the test files, one per workflow
  fixtures.ts            logs in before each test and records browser pop-up messages
pages/                   page objects: one class per OpenEMR screen, so tests read like steps
data/                    made-up patients, the test fee code, and appointment times
screenshots/             the script that makes the README screenshots
docs/
  TEST_PLAN.md           scope, approach and test design
  TEST_RESULTS.md        latest results and the defects found
  screenshots/           the pictures above
docker-compose.yml       local OpenEMR 7.0.3 + MariaDB
.github/workflows/       runs everything on GitHub Actions on every push
```

## Test approach

- **Page Object Model.** Each OpenEMR screen is a class in `pages/` that knows its own
  selectors. Tests describe the workflow (`register(patient)`, `addCode(...)`), so a UI change
  is fixed in one place.
- **Independent tests.** Every test registers its own new patient with a unique made-up name,
  so tests don't depend on each other or on what a previous run left behind.
- **Boundary and category testing.** BMI is tested across its categories (underweight,
  normal, overweight, obese), and clinical reminders on both sides of the rules (woman vs man,
  adult vs child).
- **Known defects stay visible.** A test for a confirmed OpenEMR defect is marked
  `test.fail()`: it passes while the defect is there and fails, as a signal, once it's fixed.
- **Cross-browser.** Every test runs in Chromium (Chrome, Edge), Firefox and WebKit (Safari's
  engine).

The full plan is in [docs/TEST_PLAN.md](docs/TEST_PLAN.md) and the results, with the
defects found, are in [docs/TEST_RESULTS.md](docs/TEST_RESULTS.md).

## Defects found

| ID | What happens | Severity |
|---|---|---|
| FND-001 | Opening the app without logging in shows a raw "Site ID is missing from session data" error instead of sending the user to the login page | Low |
| FND-002 | Clicking "Confirm Create New Patient" while its pop-up is still opening is ignored: an empty pop-up stays and no patient is created | Low |
| FND-003 | After an appointment is saved, an empty "Available Appointments Calendar" pop-up is left on screen | Low |
| FND-004 | BMI isn't worked out on the vitals form as you type; it only appears after saving | Low |
| FND-005 | About 1 in 90 pop-ups gets a broken ID, and then its buttons do nothing (for example Confirm Create New Patient). Found by chasing a test that failed now and then | Medium |

Details, steps to reproduce and root causes are in [docs/TEST_RESULTS.md](docs/TEST_RESULTS.md).

## Data

Only made-up patients (for example "Jordan Sample" and "Alex Testpatient…") on a local,
empty OpenEMR. No real patient data is used anywhere in this project.

## Tech

TypeScript · Playwright 1.65 · OpenEMR 7.0.3 · MariaDB 11.4 · Docker · GitHub Actions

## License

MIT. See [LICENSE](LICENSE).
