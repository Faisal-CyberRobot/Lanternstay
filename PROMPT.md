# PROMPT.md

Prompts actually used on this project, copied word for word. Sections stay empty until a prompt is used.

## Model and tool log

| Phase | Model | Tool | Status |
|---|---|---|---|
| 1 Planning and architecture | Claude Opus | Claude Code (cloud) | Approved 2026-12-27 |
| 2 UI/UX design | Claude Opus | Claude Code (cloud) | Mockups approved 2026-12-27 |
| 3 Development | Claude Sonnet | Claude Code (cloud) | Built 2026-12-27 |
| 4 Testing | Claude Sonnet | Claude Code (cloud) | Tests and code review done 2026-12-27 |
| 5 Report | Claude Sonnet | Claude Code (cloud) | Written 2026-12-27 |

**Cursor was not used for any of the work.** Development used Claude Code only. A review in Cursor was attempted afterwards (9.1) and stopped at the weekly usage limit before doing anything.

## 1. Planning and requirements analysis prompts

### 1.1 Project brief (2026-12-27, Claude Opus)

The message ends mid-sentence in the original.

> Project Instructions: Build a Fully Functional Booking Application
> You are acting as a senior full-stack software engineer, UI/UX designer, software architect, and QA engineer.
> Your task is to plan, design, develop, test, and deliver a fully functional hotel room or ticket booking web application that meets every requirement listed below.
> This is a complete development project, not just a frontend design or prototype. The final application must be professional, responsive, functional, and ready to demonstrate.
> 1. Project Objective
> Build a modern booking application that allows users to complete an entire booking workflow, starting from searching for available hotels/rooms or tickets and ending with a successful booking confirmation.
> The application must contain exactly 10 distinct and functional pages.
> Choose the most appropriate technology stack based on the project requirements. Before implementation, explain your proposed stack and architecture.
> If no existing project is available, initialize a new, organized project.
> 2. Development Methodology (MANDATORY)
> We must follow the specified AI-assisted development workflow.
> Use:
>
> * Claude Opus: Planning, requirements analysis, system architecture, database design, and UI/UX planning.
> * Claude Sonnet: Implementation, coding, debugging, code review, and testing.
> * Claude Code: Main development environment for building and managing the project.
> * Cursor: Additional development environment for code editing, reviewing, and debugging.
>
> Follow these development phases in order:
> Phase 1: Planning and Architecture
> Before writing implementation code:
>
> 1. Analyze all project requirements.
> 2. Define the application concept and target users.
> 3. Select the technology stack.
> 4. Design the application architecture.
> 5. Define the database schema and relationships.
> 6. Identify all application features.
> 7. Define the navigation structure.
> 8. Plan the complete booking workflow.
> 9. Identify validation rules and error-handling scenarios.
>
> Document the results.
> Phase 2: UI/UX Design
> Before implementation, create a complete UI/UX plan.
> The design must include:
>
> * Modern, professional visual identity.
> * Consistent color palette.
> * Consistent typography.
> * Reusable UI components.
> * Consistent spacing and layouts.
> * Responsive desktop and mobile designs.
> * Clear navigation.
> * Loading states.
> * Empty states.
> * Error states.
> * Success and confirmation states.
>
> Define the design of all 10 pages before starting implementation.
> Do not skip this phase.
> Phase 3: Application Development
> Implement the complete application using Claude Sonnet through Claude Code, with Cursor used throughout the development process for editing and reviewing code.
> The application must include:
>
> * Functional navigation between all pages.
> * Working forms and buttons.
> * Search functionality.
> * Filtering and sorting where appropriate.
> * Complete booking functionality.
> * Input validation.
> * Error handling.
> * Booking data management.
> * Booking confirmation.
> * Responsive layouts.
>
> Do not use fake buttons or nonfunctional UI elements.
> Every interactive component must perform its intended action.
> Phase 4: Testing and Debugging
> Thoroughly test the application.
> Verify:
>
> 1. All 10 pages load correctly.
> 2. All navigation links work.
> 3. All forms submit correctly.
> 4. Required fields are validated.
> 5. Invalid inputs display meaningful errors.
> 6. Search functionality works.
> 7. Booking information is preserved throughout the workflow.
> 8. Booking confirmation works.
> 9. Users cannot submit invalid bookings.
> 10. The application works on desktop and mobile.
> 11. No critical runtime or console errors remain.
>
> Fix all discovered issues before delivery.
> 3. Required Application Pages
> Create exactly 10 distinct pages.
> For a hotel booking application, use the following recommended structure:
>
> 1. Home Page – Landing page, search form, featured hotels, and promotional sections.
> 2. Search Results Page – Display available hotels based on search criteria, with filters and sorting.
> 3. Hotel Details Page – Hotel images, descriptions, facilities, ratings, room options, and availability.
> 4. Room Selection Page – Display available rooms, room types, prices, and booking options.
> 5. Guest Information Page – Collect guest details and validate all required information.
> 6. Booking Review Page – Display booking summary, guest details, dates, and total price.
> 7. Payment Page – Provide a secure payment interface or clearly documented simulated payment workflow.
> 8. Booking Confirmation Page – Show confirmation status, booking reference, and booking details.
> 9. My Bookings Page – Allow users to view their existing reservations.
> 10. Profile / Account Page – Allow users to view and update their personal information.
>
> Important:
>
> * These must be exactly 10 distinct pages.
> * Every page must be accessible through the application's navigation or booking workflow.
> * Do not create additional application pages.
> * Reusable components, modals, and dropdowns are allowed.
> * Ensure the booking workflow connects all relevant pages correctly.
>
> 4. Complete Booking Workflow
> The user must be able to:
>
> 1. Open the homepage.
> 2. Enter destination, check-in date, check-out date, and number of guests.
> 3. Search for available hotels.
> 4. Browse search results.
> 5. Filter and sort available hotels.
> 6. Open a hotel's details.
> 7. Select an available room.
> 8. Enter guest information.
> 9. Review the booking details.
> 10. Continue to payment.
> 11. Complete the payment simulation or supported payment integration.
> 12. Receive a booking confirmation with a unique reference number.
> 13. View the reservation in My Bookings.
> 14. Access and update their profile.
>
> Preserve booking information throughout the workflow.
> Prevent invalid dates, missing information, unavailable rooms, and invalid booking submissions.
> If a real payment gateway is not configured, implement a clearly labeled simulated payment system. Never collect or store real card details in an insecure manner.
> 5. Technical Requirements
> Choose a suitable technology stack and explain why it was selected.
> Prioritize:
>
> * Maintainable and organized code.
> * Reusable components.
> * Clean architecture.
> * Appropriate state management.
> * Reliable data persistence.
> * Secure handling of user information.
> * Form validation.
> * Error handling.
> * Responsive design.
> * Good performance.
>
> Use a real database or a suitable persistent development solution rather than relying exclusively on temporary hardcoded data.
> If backend services are needed, implement the necessary APIs and data models.
> Provide environment configuration instructions and an example environment file without exposing real secrets.
> 6. UI/UX Quality Standards
> The application should look like a real commercial booking platform.
> Requirements:
>
> * Modern and premium visual appearance.
> * Professional layouts.
> * Consistent design system.
> * High-quality hotel images where applicable.
> * Clear visual hierarchy.
> * Easy-to-understand forms.
> * Intuitive booking steps.
> * Responsive navigation.
> * Mobile-friendly booking experience.
> * Accessible labels and controls.
> * Clear feedback for every user action.
>
> Avoid:
>
> * Generic unfinished templates.
> * Inconsistent styling.
> * Overcrowded interfaces.
> * Placeholder content that looks unfinished.
> * Buttons that do nothing.
> * Pages that are visually different without a design reason.
>
> 7. Required Documentation: PROMPT.md
> This is a mandatory deliverable.
> Create a file named `PROMPT.md` in the root directory.
> Document the actual prompts used throughout development, organized into these sections:
>
> 1. Planning and requirements analysis prompts.
> 2. Architecture and technology selection prompts.
> 3. UI/UX design prompts.
> 4. Frontend implementation prompts.
> 5. Backend implementation prompts.
> 6. Database implementation prompts.
> 7. Booking workflow implementation prompts.
> 8. Debugging and problem-solving prompts.
> 9. Code review prompts.
> 10. Testing and quality assurance prompts.
>
> IMPORTANT:
>
> * Record the actual prompts used during development.
> * Do not fabricate prompts or claim that an action was performed if it was not.
> * Update this file as development progresses.
> * Include the AI model used for each development phase.
> * Include significant issues encountered and how they were resolved.
>
> 8. Required Deliverables
> At the end of the project, provide:
> A. Complete Application
>
> * Exactly 10 functional pages.
> * Complete booking workflow.
> * Responsive UI/UX.
> * Functional forms and navigation.
> * Proper validation and error handling.
>
> B. Complete Source Code
>
> * Organized project structure.
> * Frontend source code.
> * Backend source code, if applicable.
> * Database configuration and schema.
> * Dependencies and configuration.
> * README with setup and execution instructions.
> * Example environment configuration.
>
> C. PROMPT.md
> Complete documentation of the actual AI prompts used during development.
> D. Live Demo
> Provide a working local demonstration and, if deployment is available, a publicly accessible live URL.
> The demonstration must show the entire booking workflow, from search to confirmation.
> Include test credentials if authentication is implemented.
> E. Final Project Report
> Include:
>
> * Technology stack.
> * Application architecture.
> * Database structure.
> * Explanation of all 10 pages.
> * Booking workflow explanation.
> * Development methodology.
> * AI tools and models used.
> * Testing results.
> * Known limitations, if any.
>
> 9. Final Acceptance Checklist
> Before considering the project complete, verify every item:
> Application
>
> * Exactly 10 distinct pages.
> * All 10 pages accessible.
> * Complete booking workflow.
> * Search works correctly.
> * Booking confirmation works.
> * Booking information persists.
> * My Bookings works.
> * Profile functionality works.
>
> Functionality
>
> * All buttons work.
> * All forms work.
> * Navigation works.
> * Input validation works.
> * Error handling works.
> * No critical application errors.
>
> UI/UX
>
> * Professional design.
> * Consistent design system.
> * Responsive desktop layout.
> * Responsive mobile layout.
> * Clear user experience.
>
> Development Process
>
> * Planning completed using Claude Opus.
> * UI/UX plan reviewed before implementation.
> * Implementation performed using Claude Sonnet.
> * Claude Code used throughout development.
> * Cursor used throughout development.
> * Actual prompts documented in PROMPT.md.
>
> Deliverables
>
> * Complete source code.
> * PROMPT.md.
> * README.md.
> * Working demonstration.
> * Final project report.
>
> Every mandatory criterion must pass.
> 10. Instructions on How to Work
> Follow these rules strictly:
>
> 1. Do not immediately start coding.
> 2. Start by analyzing the requirements and proposing the architecture.
> 3. Complete the UI/UX plan before implementation.
> 4. Present the plan for review before proceeding.
> 5. Work in small, organized development phases.
> 6. Test each major feature before moving forward.
> 7. Do not leave unfinished or nonfunctional features.
> 8. Do not create more or fewer than 10 pages.
> 9. Maintain PROMPT.md throughout the project.
> 10. Do not claim something is complete until it has actually been implemented and tested.
>
> After completing each phase, summarize:
>
> * What was completed.
> * Files created or modified.
> * Tests performed.
> * Issues discovered.
> * Next development steps.
>
> YOUR FIRST TASK
> Start with Phase 1: Planning and Architecture.
> Do not write application code yet.
> First, provide:
>
> 1. Your recommended application concept.
> 2. Recommended technology stack.
> 3. System architecture.
> 4. Database schema.
> 5. Exact list of the 10 pages.
> 6. Complete booking workflow.
> 7. UI/UX design system proposal.
> 8. Development roadmap divided into phases.
> 9. Testing strategy.
> 10. Initial draft of the project documentation structure.
>
> Wait for approval of the architecture and UI/UX plan before starting implementation.
> Our ultimate goal is to deliver a complete, professional,

**Result:** `docs/01-ARCHITECTURE.md`, `docs/02-UI-UX.md` and this file.

### 1.2 Answers to open questions (2026-12-27, Claude Opus)

> no, we won't host it yet
> forget the pexels api
> remind me on sonnet part
> no repo needed yet

**Result:** SQLite kept, Pexels dropped, model-switch reminder added to the roadmap, no repository created.

## 2. Architecture and technology selection prompts

Covered by prompt 1.1. No separate prompt was given.

## 3. UI/UX design prompts

The design requirements are in prompt 1.1.

### 3.1 Approval to start the design phase (2026-12-27, Claude Opus)

> Approve the plan

**Result:** `design/art.py`, `design/build.py`, and 21 mockup boards: 10 desktop, 10 phone, 1 for dialogs and states.

## 4. Frontend implementation prompts

### 4.1 Start of development (2026-12-27, Claude Sonnet)

Sent after switching the model with `/model claude-sonnet-5-6`.

> looks good, switched to sonnet, you can start please

**Result:** the whole application. No separate prompts were given for the backend, database, booking workflow, debugging or testing; that work was done under this prompt and the brief (1.1).

## 5. Backend implementation prompts

No separate prompt. See 1.1 and 4.1.

## 6. Database implementation prompts

No separate prompt. See 1.1 and 4.1.

## 7. Booking workflow implementation prompts

No separate prompt. See 1.1 and 4.1.

## 8. Debugging and problem-solving prompts

### 8.1 Install failure on Windows (2026-12-27, Claude Sonnet)

The message was a pasted PowerShell session with no other text. Excerpt (the full log is long; the user folder is shortened):

> PS ...\lanternstay> npm install
> npm error path ...\node_modules\better-sqlite3
> npm error command C:\WINDOWS\system32\cmd.exe /d /s /c node-gyp rebuild
> npm error gyp ERR! find VS You need to install the latest version of Visual Studio
> npm error gyp ERR! find VS including the "Desktop development with C++" workload.

**Result:** reproduced with Node 24 and npm 11; fixed with `.npmrc`. The owner then replied:

> running and tested, and it did work

## 9. Code review prompts

In Claude Code, no separate prompt: the review was done as part of 10.1.

### 9.1 Attempted review in Cursor (2026-12-27)

Written by Claude Sonnet in Claude Code at the owner's request:

> make a prompt telling cursor to review the code for bugs and security problems, and then it can fix them I guess
> and then to update the prompt.md

**Result:** the owner reported that Cursor reached its weekly limit before doing anything. No code was reviewed or changed in Cursor.

## 10. Testing and quality assurance prompts

### 10.1 Testing and report (2026-12-27, Claude Sonnet)

> do the testing
> forget the dependencies
> write the report
> and we didn't use cursor, just claude code

**Result:** code review, more tests, lint, fixes, `docs/03-TEST-RESULTS.md` and `docs/04-FINAL-REPORT.md`. The dependency warnings were left as they are.

### 10.2 Second check (2026-12-27, Claude Sonnet)

> no to doule check for any new bugs

**Result:** 805 malformed requests; three crashes found, fixed and covered by a test.

### 10.3 Report diagram (2026-12-27, Claude Sonnet)

> can you make 3. Architecture into a proper diagram using mermaid?

**Result:** section 3 of the report is a Mermaid diagram; its count of API route files was corrected from 15 to 13.

### 10.4 Android app and second audit (2026-12-27, Claude Sonnet)

> can you create an apk?

> they just asked for an apk, we can do the latter i guess

> but like, can you do one more audit and bug finding/ fixing session

**Result:** an offline Android app in `lanternstay-android/`, then an audit that fixed two website faults and four Android ones (back button with a popup open, status and navigation bars covering content, saved data on app updates, a late redirect).

## Issues and resolutions

| # | Phase | Issue | Resolution |
|---|---|---|---|
| 1 | 1 | In a throwaway test, `@libsql/client` wrongly gave up on 4-6 of 20 simultaneous bookings because of database locks | Chose `better-sqlite3`: 2 accepted and 18 true conflicts, as expected |
| 2 | 1 | Unsplash, Pexels and Wikimedia image hosts are blocked by the cloud environment | Pexels declined by the owner; original illustrations approved with the plan and drawn |
| 3 | 2 | First home mockup put the headline over the houses, unreadable; the phone menu icon also showed on desktop | Moved the headline into the sky; corrected the style order |
| 4 | 2 | Plan said booking details open in a dialog, which duplicated the confirmation page | "View details" now reopens the confirmation page; plan updated |
| 5 | 3 | Ticked filters did not show until the server answered | Optimistic update of the controls |
| 6 | 3 | Back after payment showed the old payment form | Full page load after success |
| 7 | 3 | Accessibility: unreachable scroll area, colour-only links | Fixed both |
| 8 | 3 | Desktop showed phone-only buttons; phones lost booking steps; errors stayed after correction; images cropped badly | Fixed after screenshot review, with tests for the first three |
| 9 | 4 | Code review: own hold shown as sold out; old hold stayed payable after a change; guest details carried to another account; dialog padding closed dialogs; `Origin: null` caused a server error; per-room price unclear | Each reproduced by a test, then fixed |
| 10 | 4 | Lint errors, and clipped fields and tabs at 320 px | Fixed; width check added |
| 11 | 4 | Install failed on Windows with Node 24: npm 11 compiled `better-sqlite3` although it ships binaries | `.npmrc` with `ignore-scripts=true`; two other Windows problems in the tests fixed |
| 12 | 4 | Junk values in the web address (dates, sort, notice) crashed pages | Values are checked before use; test added |
