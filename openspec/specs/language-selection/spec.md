# language-selection Specification

## Purpose

Defines the languages the game supports (English and Spanish), how the player picks one on the start screen, how the initial language is chosen and remembered, and which study data each language uses.

## Requirements

### Requirement: Supported languages
The system SHALL support English and Spanish. Every language SHALL have its own question bank and study guide, and the system SHALL use only the data of the active language.

#### Scenario: English active
- **WHEN** English is the active language
- **THEN** the questions and the guide come from the English data and the Spanish data is not used

#### Scenario: Spanish active
- **WHEN** Spanish is the active language
- **THEN** the questions and the guide come from the Spanish data and the English data is not used

### Requirement: Language selector on the start screen
The start screen SHALL show a selector to choose between English and Spanish, with the active language marked. No other screen and no dialog SHALL offer a language selector.

#### Scenario: Selector on the start screen
- **WHEN** the start screen is displayed
- **THEN** a control to choose English or Spanish is available and the active language is marked as selected

#### Scenario: No selector during a round
- **WHEN** the question screen, the results screen or the guide is displayed
- **THEN** no language selector is available

### Requirement: Changing the language
When the user chooses a language other than the active one on the start screen, the system SHALL make it the active language, redraw the start screen with its texts, topics and data, and select all topics again.

#### Scenario: Switch language
- **WHEN** the user chooses Spanish while English is active
- **THEN** the start screen texts and topic buttons are shown in Spanish and every topic is selected

#### Scenario: Topic selection is reset
- **WHEN** the user has deselected some topics and then changes the language
- **THEN** all topics of the new language are selected

#### Scenario: Round uses the new language
- **WHEN** the user changes the language and then starts a round
- **THEN** the questions, feedback and guide of that round are in the new language

### Requirement: Initial language
When the application starts, the system SHALL use the language the user chose earlier if there is one. Otherwise it SHALL use Spanish if the browser language is Spanish (any variant) and English for any other browser language.

#### Scenario: Saved choice
- **WHEN** the application starts and the user chose a language in an earlier visit
- **THEN** that language is active, whatever the browser language is

#### Scenario: Spanish browser, no saved choice
- **WHEN** the application starts with no saved choice and the browser language is Spanish, such as `es-CL`
- **THEN** Spanish is the active language

#### Scenario: Other browser, no saved choice
- **WHEN** the application starts with no saved choice and the browser language is not Spanish
- **THEN** English is the active language

#### Scenario: Saved choice unavailable
- **WHEN** the saved choice cannot be read, or holds a language that is not supported
- **THEN** the language is chosen from the browser language as if nothing was saved

### Requirement: Language choice is remembered
The system SHALL remember the language the user chooses, so it is the active language the next time the application starts. If the choice cannot be stored, the language SHALL still change for the current visit.

#### Scenario: Remembered after reload
- **WHEN** the user chooses Spanish and reloads the page
- **THEN** Spanish is the active language

#### Scenario: Storage unavailable
- **WHEN** the user chooses a language and the choice cannot be stored
- **THEN** the language still changes and no error is shown

### Requirement: Page language
The system SHALL keep the language attribute of the page equal to the active language.

#### Scenario: Attribute follows the language
- **WHEN** the active language is Spanish
- **THEN** the page language attribute is `es`, and `en` when English is active

### Requirement: Validation errors stay in English
The messages of the error screen SHALL be in English whichever language is active. The data files checked are those of the active language.

#### Scenario: Error screen in Spanish mode
- **WHEN** Spanish is active and its data has a problem
- **THEN** the error screen lists the problems with English messages

### Requirement: Languages stay in sync
The question banks and guides of the two languages SHALL describe the same content: the same question ids with the same `answer`, `guideId` and number of options, the same section ids and the same links between sections. Each topic of one language SHALL correspond to exactly one topic of the other, and each guide chapter title SHALL equal the topic of its questions in the same language.

#### Scenario: Languages in sync
- **WHEN** both languages have the same ids, answers, guide references, option counts and links, and the topics match one to one
- **THEN** the check for the data passes

#### Scenario: Content out of sync
- **WHEN** a question or section exists in one language and not in the other, or its `answer`, `guideId`, option count or links differ
- **THEN** the check for the data fails and names the id and the field

#### Scenario: Topic mapped twice
- **WHEN** one topic of a language corresponds to two different topics in the other language
- **THEN** the check for the data fails and names the topic
