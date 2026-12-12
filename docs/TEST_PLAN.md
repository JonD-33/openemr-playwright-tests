# Test Plan: OpenEMR Clinic Workflow UI Tests

## 1. Objective

Check, through the user interface, that the core outpatient workflow in OpenEMR works from
end to end: a patient can be registered, found, scheduled, seen (vitals recorded), charged
and checked out, and that patient data can't be reached without logging in.

## 2. Scope

**In scope**

| Area | Screens |
|---|---|
| Login and session | Login page, main window, logout |
| Patient registration | Patient > New/Search, duplicate-check pop-up, patient dashboard |
| Patient search | Search box, patient finder results |
| Preventive care | Clinical Reminders widget and the reminders alert |
| Scheduling | New appointment dialog, Appointments widget |
| Vitals | Encounter > Clinical > Vitals, visit summary, Vitals widget |
| Billing | Admin codes (fee schedule), Encounter > Fee Sheet, Fees > Checkout, receipt |

**Out of scope**

- Insurance claims (X12 837), ERA posting, statements and collections
- Prescriptions, lab orders and results, the patient portal
- Reports, user and role administration, security testing beyond the login checks
- Performance, load and accessibility testing
- Real Safari, Edge and Chrome builds (the WebKit, Chromium and Firefox engines are tested)

## 3. Approach

| Technique | Where it's used |
|---|---|
| End-to-end workflow testing | Register → schedule → vitals → fee sheet → checkout |
| Equivalence partitioning | Clinical reminders: woman 40+, man 40+, child |
| Boundary / category testing | BMI categories: underweight, normal, overweight, obese |
| Negative testing | Missing required fields, wrong password, password in the wrong case, unknown user, no session |
| Error guessing | Duplicate patient, unpaid balance, quantity greater than 1 |
| Cross-browser testing | Every test in Chromium, Firefox and WebKit |
| Defect-locking tests | Confirmed defects are kept as `test.fail()` tests |

Design rules:

- **Page Object Model.** Selectors live in `pages/`, one class per screen. Tests only call
  workflow steps.
- **Independent tests.** Each test registers its own patient with a unique made-up name and
  books its own random future time slot, so tests can run in any order and on a database
  that already holds earlier runs.
- **Wait for the app, not the clock.** Tests wait for what the user would see (a heading, a
  saved value, a closed dialog), never a fixed sleep, except where noted for a known UI race.
- **One worker.** OpenEMR keeps one active session per user, so tests run one at a time.

## 4. Test cases

| ID | Test | Expected result |
|---|---|---|
| LOG-01 | Valid credentials | Main window opens with the menu |
| LOG-02 | Wrong password | "Invalid username or password", no access |
| LOG-03 | Unknown user | Same message as a wrong password (doesn't reveal which users exist) |
| LOG-04 | Open the app without logging in | No patient menu or search; access refused |
| LOG-05 | Log out, then open the app | Login required again |
| LOG-06 | Right password typed in the wrong case ("PASS" for "pass") | "Invalid username or password", no access (passwords are case-sensitive) |
| REG-01 | Register a patient | Dashboard shows the name, date of birth and correct age |
| REG-02 | No last name | "Last Name is not valid", nothing saved |
| REG-03 | No first name | "First Name is not valid", nothing saved |
| REG-04 | No date of birth | Date of birth error, nothing saved |
| REG-05 | Register someone who already exists | Duplicate pop-up lists the existing patient; Cancel creates nothing |
| REG-06 | Pop-up given an ID with a "+" in it (forced by fixing the random numbers) | Confirm still creates the patient (known defect FND-005) |
| SRCH-01 | Search by last name | Exactly one match, with the date of birth |
| SRCH-02 | Search for a name nobody has | No matches |
| REM-01 | Woman aged 41 | Mammogram and Pap smear reminders, plus the reminders alert |
| REM-02 | Man aged 41 | Weight reminder, no mammogram or Pap smear |
| REM-03 | Girl aged 8 | No mammogram or Pap smear |
| APPT-01 | Book an office visit from the chart | Shows under Future Appointments with date, time and type |
| APPT-02 | After saving an appointment | No dialog left on screen (known defect FND-003) |
| VIT-01 | Record weight, height, BP and pulse | Metric values fill in; visit summary and dashboard show the vitals, BMI 23, Normal |
| VIT-02..04 | 110, 185 and 220 lb at 68 in | BMI 17 Underweight, 28 Overweight, 33 Obesity I |
| VIT-05 | BMI while typing | BMI shows before saving (known defect FND-004) |
| BILL-01 | Charge one unit of the test service | Checkout line and amount due are $125.00, the fee schedule price |
| BILL-02 | Charge two units | Line and amount due are $250.00 |
| BILL-03 | Pay $125.00 cash | Receipt shows total charges $125.00 and balance due $0.00 |

## 5. Test data

- Patients are made up: first name "Alex" (or "Jordan" in the screenshots), last name
  "Testpatient" plus random letters. Dates of birth are fixed or worked out from today's date
  for the age-based reminder tests.
- The billing tests add one clinic-defined code to the fee schedule the first time they run:
  `ZZ001`, "Test office visit", $125.00. OpenEMR ships with no procedure codes
  (real CPT codes are licensed), so the suite uses its own.
- No real patient data is used.

## 6. Environment

| Item | Version |
|---|---|
| OpenEMR | 7.0.3 (Docker image `openemr/openemr:7.0.3`), demo data not loaded |
| Database | MariaDB 11.4 |
| Test tool | Playwright 1.65.1, TypeScript |
| Browsers | Chromium, Firefox, WebKit, as bundled with Playwright 1.65.1 |
| Screen size | 1400 × 900 |
| CI | GitHub Actions, `ubuntu-latest`, OpenEMR started with `docker compose` |

## 7. Entry and exit criteria

**Entry:** OpenEMR's login page loads, and the admin user can log in.

**Exit:** every test passes in all three browsers; any test for a known defect is marked
`test.fail()` with its defect ID, and every defect is written up in TEST_RESULTS.md.

## 8. Risks

| Risk | How it's handled |
|---|---|
| OpenEMR uses nested frames and pop-ups that load after the page | Page objects wait for the right frame and for pop-ups to finish opening |
| Data left by earlier runs (patients, appointments) | Unique names and random future appointment slots |
| The first OpenEMR start takes several minutes | CI waits up to 15 minutes for the login page |
| UI timing differs between browsers | Each test runs in all three engines; CI retries a failed test once and keeps a trace |
| A slow server (like a CI machine) makes buttons respond late | Tests wait for each page's scripts before clicking. The suite is checked with OpenEMR limited to 0.4 CPU, and a test that only passes on retry is treated as a bug to fix (see Stability in TEST_RESULTS.md) |
| Public demo server not reachable from the build environment | Tests run on a local copy; `OPENEMR_URL` points them elsewhere |
