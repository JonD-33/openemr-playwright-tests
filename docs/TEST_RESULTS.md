# Test Results

## Latest run

| Item | Value |
|---|---|
| Date | 2026-11-29 |
| System under test | OpenEMR 7.0.3 in Docker, with MariaDB 11.4, empty clinic (no demo data) |
| Test tool | Playwright 1.65.1, one worker |
| Result | **75 of 75 runs passed** (25 tests × 3 browser engines) in 8.9 minutes |
| Expected failures | 6 runs (2 tests × 3 engines) are known-defect tests marked `test.fail()`; they count as passed while the defect is there |

| Workflow | Tests | Chromium | Firefox | WebKit |
|---|---|---|---|---|
| Login and session | 5 | 5 | 5 | 5 |
| Patient registration | 5 | 5 | 5 | 5 |
| Finding a patient | 2 | 2 | 2 | 2 |
| Preventive care reminders | 3 | 3 | 3 | 3 |
| Scheduling | 2 | 2 | 2 | 2 |
| Vitals and BMI | 5 | 5 | 5 | 5 |
| Billing | 3 | 3 | 3 | 3 |
| **Total** | **25** | **25** | **25** | **25** |

The same suite runs on GitHub Actions on every push (see the badge on the README).

### BMI results

| Weight | Height | BMI saved | Category OpenEMR shows |
|---|---|---|---|
| 110 lb | 68 in | 16.72 (shown as 17) | Underweight |
| 154 lb | 68 in | 23.41 (shown as 23) | Normal |
| 185 lb | 68 in | 28.13 (shown as 28) | Overweight |
| 220 lb | 68 in | 33.45 (shown as 33) | Obesity I |

BMI = weight (lb) ÷ height (in)² × 703. The saved values were also checked in the database.

### Billing results

| Case | Line amount | Amount due | After paying |
|---|---|---|---|
| 1 × test office visit at $125.00 | $125.00 | $125.00 | Total charges $125.00, balance due $0.00 |
| 2 × test office visit at $125.00 | $250.00 | $250.00 | (not paid) |

## Defects found

All four were found by these tests on OpenEMR 7.0.3 and reproduced by hand-written steps
below. None loses or corrupts patient data; they affect usability and staff confidence.

### FND-001: Session error page instead of the login page

| | |
|---|---|
| Severity | Low (usability, security posture) |
| Steps | 1. Without logging in, open `/interface/main/tabs/main.php` |
| Expected | Redirect to the login page |
| Actual | A bare error page: "Site ID is missing from session data!" |
| Impact | No patient data is shown, so access control holds. But staff whose session expired see an error instead of a login prompt, and the message reveals internals |
| Test | `login.spec.ts` › the app is not reachable without logging in (checks that no app or patient data is shown) |

### FND-002: Clicking Confirm while the duplicate pop-up opens does nothing

| | |
|---|---|
| Severity | Low (race condition) |
| Steps | 1. Patient > New/Search, fill in a patient. 2. Click Create New Patient. 3. Click "Confirm Create New Patient" within about 0.3 seconds of the pop-up appearing |
| Expected | Patient is created |
| Actual | An empty grey pop-up stays on screen and no patient is created |
| Root cause | `library/dialog.js` closes the Bootstrap modal while its opening animation is still running; Bootstrap ignores a close during that animation |
| Impact | A fast double-click can leave staff thinking a patient was registered when they weren't |
| Test handling | Page objects wait for the pop-up to finish opening before clicking (`pages/dialogs.ts`) |

### FND-003: Empty "Available Appointments Calendar" left after saving an appointment

| | |
|---|---|
| Severity | Low (usability) |
| Steps | 1. Open a patient's dashboard. 2. Appointments > add. 3. Fill in an office visit and click Save. 4. Answer OK to "Provider not available, use it anyway?" |
| Expected | All dialogs close and the appointment shows on the dashboard |
| Actual | The appointment is saved, but an empty "Available Appointments Calendar" pop-up stays on top and has to be closed by hand. Reproduced with the OK clicked 1.5 seconds later, at human speed |
| Test | `appointments.spec.ts` › saving an appointment leaves no empty dialog on screen (`test.fail`) |

### FND-004: BMI isn't calculated on the vitals form while typing

| | |
|---|---|
| Severity | Low (clinical usability) |
| Steps | 1. Open a visit, Clinical > Vitals. 2. Type weight 154 lb and height 68 in, then leave the field |
| Expected | BMI box shows 23.41 before saving, so the clinician can check it |
| Actual | Metric boxes fill in (69.85 kg, 172.72 cm) but BMI stays empty. BMI is only calculated by the server when the form is saved |
| Root cause | `interface/forms/vitals/vitals.js` calls `calculateBMI()` only when the changed field's target is `weight_input_usa` or `height_input_usa`, but the targets are named `weight_input` and `height_input`, so the check never matches |
| Test | `vitals.spec.ts` › BMI previews on the form before saving (`test.fail`) |

## Observations (not defects)

| ID | Observation |
|---|---|
| OBS-001 | In Playwright's WebKit build, the visit summary didn't refresh by itself after saving vitals (Chromium and Firefox did). The vitals were saved correctly. Tests reload the summary if it hasn't updated after 5 seconds. Not checked on a real Safari browser |
| OBS-002 | OpenEMR's BMI categories differ from the CDC adult categories. OpenEMR: Normal 18.5–25, "Normal BL" 25–27, Overweight 27–30, Obesity I 30–34, Obesity II 34–42, Obesity III over 42. CDC: Healthy weight 18.5 to under 25, Overweight 25 to under 30, Class 1 obesity 30 to under 35, Class 2 35 to under 40, Class 3 40 and over. A patient with BMI 26 is "Normal BL" in OpenEMR but "Overweight" by CDC. Worth confirming with the clinic before relying on the category for quality reporting |
| OBS-003 | Every appointment asks "Provider not available, use it anyway?" because the test clinic has no provider office hours set up. This is configuration, not a defect. The tests answer OK, as a front desk would |
| OBS-004 | OpenEMR ships with no procedure codes. The billing tests add one clinic-defined code, `ZZ001` at $125.00, the first time they run |

## What couldn't be run

- **Public demo (demo.openemr.io):** not reachable from the environment the suite was built
  in, so the suite has only been run against a local OpenEMR 7.0.3. Set `OPENEMR_URL` to try
  it elsewhere.
- **Real Safari, Chrome and Edge:** tested through Playwright's WebKit, Chromium and Firefox
  engines, which are close to but not the same as the shipped browsers.
