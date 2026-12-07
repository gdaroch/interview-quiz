# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: English interface`
- TO: `### Requirement: Interface in the active language`

## MODIFIED Requirements

### Requirement: Interface in the active language
All user-facing text of the game SHALL be in the active language, English or Spanish. This covers labels, messages and feedback of every screen, except the validation error screen, which stays in English.

#### Scenario: Interface language
- **WHEN** any screen of the game is displayed
- **THEN** its labels, messages, and feedback are in the active language

#### Scenario: Interface in Spanish
- **WHEN** Spanish is the active language and the question screen is displayed
- **THEN** the progress, score, buttons, verdict and tags are in Spanish
