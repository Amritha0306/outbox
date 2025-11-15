# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- IMAP IDLE persistent connection support for real-time email processing
- Configurable `ENABLE_IMAP_IDLE` environment variable to toggle between IDLE and polling modes
- Pluggable rule-based "Interested" email detector with configurable keywords
- Enhanced Slack notifications with message ID and improved formatting
- External webhook with retry mechanism, unique event IDs, and proper payload format
- Unit tests for InterestedDetectorService
- Integration tests for IMAP IDLE service
- Comprehensive documentation in README.md

### Changed
- Renamed `EXTERNAL_WEBHOOK_URL` to `WEBHOOK_URL` in environment configuration
- Improved notification service with retry logic and exponential backoff
- Updated webhook payload to include required fields: id, from, to, subject, body, date, classification, event_id
- Enhanced Slack notifications with better formatting and message ID context
- Updated environment variable configuration in .env.example

### Fixed
- TypeScript compilation issues with optional services
- Null pointer exceptions in IMAP service management
- Improved error handling and logging for webhook notifications

## [1.0.0] - 2024-01-01

### Added
- Initial release with core email aggregation features
- IMAP polling-based email synchronization
- Elasticsearch storage for email indexing and search
- Google Gemini AI for email categorization
- Slack and webhook notifications for "Interested" emails
- React frontend dashboard
- RAG-powered AI reply suggestions
- Docker Compose setup for Elasticsearch and ChromaDB

[Unreleased]: https://github.com/your-org/onebox-email-aggregator/compare/v1.0.0...HEAD