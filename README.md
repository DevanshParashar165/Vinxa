# Vinxa

Vinxa is a full-stack meeting workspace for real-time video calls, live transcription, AI-generated meeting notes, and shareable meeting records.

## Features

- Real-time WebRTC video meetings with STUN/TURN ICE configuration
- Meeting invitations with expiring, hashed invite tokens
- Live PCM16 16 kHz mono audio capture and GNANI Prisma speech-to-text
- Optional Gemini Live or chunked audio transcription endpoints
- Interim and finalized transcript display
- Gemini-generated summaries, key points, decisions, and prioritized action items
- MongoDB-backed meetings, transcripts, and notes
- Downloadable full-transcript and AI-summary PDF reports
- Public read-only links for shared meeting notes
- Live-meeting monitoring and meeting management dashboard

## Technology

### Frontend

- React 19
- Vite 6
- TypeScript
- React Router 7
- Tailwind CSS 4
- Axios
- Socket.IO Client
- WebRTC
- Lucide React

### Backend

- Node.js
- Express 4
- TypeScript
- MongoDB and Mongoose
- Socket.IO
- Zod
- PDFKit
- WebSockets
- Google GenAI SDK

## Project Structure

```text
Vinxa/
├── client/
│   ├── src/
│   │   ├── components/       # Dashboard, meeting, layout, and notes UI
│   │   ├── hooks/            # Audio, microphone, STT, Socket.IO, and WebRTC hooks
│   │   ├── lib/              # AI, audio, identity, and utility code
│   │   ├── pages/            # Dashboard and meeting-related routes
│   │   ├── services/         # HTTP API and meeting audio mixer
│   │   └── types/            # Shared frontend types
│   └── vite.config.ts
├── server/
│   └── src/
│       ├── config/           # Environment and MongoDB configuration
│       ├── controllers/      # HTTP request handlers
│       ├── middleware/       # Logging, rate limiting, and errors
│       ├── models/           # Meeting, user, transcript, and notes models
│       ├── routes/           # Meeting, public notes, and STT routes
│       ├── services/         # GNANI STT, Gemini, invitations, PDF, and meeting logic
│       ├── sockets/          # Real-time meeting, signaling, and audio events
│       └── validators/       # Zod request schemas
├── package.json              # Monorepo development and build scripts
├── client/.env.example
└── server/.env.example
```

## Prerequisites

- Node.js 18 or newer
- npm
- MongoDB, local or hosted
- A GNANI STT API key for live transcription
- A Google Gemini API key for generated meeting notes
- Microphone access in the browser

## Installation

From the repository root:

```bash
npm install
npm --prefix client install
npm --prefix server install
```

The root dependencies can also be installed first; both the client and server dependencies are required.

## Environment Configuration

### Server

Create `server/.env`:

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/vinxa
CLIENT_URL=http://localhost:5173

GEMINI_API_KEY=your_gemini_api_key
GNANI_API_KEY=your_gnani_api_key
GNANI_WS_URL=wss://api.vachana.ai/stt/v3/stream
GNANI_LANGUAGE_CODE=en-IN
GNANI_MODEL=prisma-v3.0

LLM_PROVIDER=gemini
LLM_MODEL=gemini-3.5-flash-lite
PDF_STORAGE_DIR=storage/pdfs

MAX_VIDEO_PARTICIPANTS=6
INVITE_EXPIRY_HOURS=24
STUN_SERVERS=stun:stun.l.google.com:19302,stun:stun1.l.google.com:19302

# Optional TURN server
# TURN_URL=turn:your-turn-server:3478
# TURN_USERNAME=your_turn_username
# TURN_CREDENTIAL=your_turn_credential
```

Server environment defaults are applied by `server/src/config/env.ts`. `GEMINI_API_KEY` and `GNANI_API_KEY` are optional in the schema, but their corresponding meeting features will return a configuration error when missing.

### Client

Create `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_PUBLIC_APP_URL=http://localhost:5173
```

`VITE_PUBLIC_APP_URL` is supported for public or invite-facing URLs, while the HTTP client falls back to `/api` when `VITE_API_URL` is not set.

## Running Locally

Start the client and server together:

```bash
npm run dev
```

The application will be available at:

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000`
- Health check: `http://localhost:5000/api/health`

To run one side separately:

```bash
npm run client
npm run server
```

## Build and Type Checking

```bash
npm run typecheck
npm run build
```

Run the compiled server:

```bash
npm --prefix server start
```

Make sure MongoDB is running and `server/.env` is configured before starting the backend.

## Application Routes

| Route | Purpose |
| --- | --- |
| `/dashboard` | Meeting overview and quick actions |
| `/meetings` | Meeting list and management |
| `/meetings/live` | Active recording and processing meetings |
| `/meetings/live/:meetingId` | Live meeting view |
| `/meetings/new` | Start a microphone-based live session |
| `/meet/:inviteToken` | Join through an invite token |
| `/meetings/:meetingId` | Transcript and AI meeting details |
| `/notes` | Notes workspace |
| `/notes/:token` | Public shared notes |
| `/settings` | Integration and environment guidance |

## Core API Endpoints

### Health

- `GET /api/health` - Reports server health and MongoDB connection state

### Meetings

- `GET /api/meetings` - List meetings
- `GET /api/meetings/live` - List recording or processing meetings
- `POST /api/meetings` - Create a meeting
- `GET /api/meetings/:meetingId` - Get a meeting
- `PATCH /api/meetings/:meetingId` - Update a meeting
- `DELETE /api/meetings/:meetingId` - Delete a meeting
- `POST /api/meetings/:meetingId/stop` - Stop and finalize a meeting
- `POST /api/meetings/:meetingId/share` - Create a public sharing token
- `GET /api/meetings/:meetingId/transcript` - Get finalized transcript segments
- `GET /api/meetings/:meetingId/notes` - Get generated meeting notes
- `GET /api/meetings/:meetingId/transcript/pdf` - Download the full transcript PDF
- `GET /api/meetings/:meetingId/summary/pdf` - Download the AI summary PDF
- `GET /api/meetings/:meetingId/notes/pdf` - Download the meeting PDF alias
- `GET /api/meetings/ice-config` - Get STUN/TURN ICE configuration

### Invitations

- `POST /api/meetings/:meetingId/invite` - Create or rotate an invitation
- `DELETE /api/meetings/:meetingId/invite` - Revoke the current invitation
- `GET /api/meetings/invite/:inviteToken/validate` - Validate an invitation token

### Speech-to-Text

- `POST /api/stt/token` - Create an ephemeral Gemini Live STT token
- `POST /api/stt/transcribe` - Transcribe an audio chunk and persist the segment

### Public Notes

- `GET /api/public/notes/:token` - Retrieve meeting data through a public share token

## Meeting Workflow

1. Create a meeting from the dashboard or start a new live recording.
2. Capture microphone audio and stream it over Socket.IO.
3. The server forwards PCM16 audio to GNANI Prisma STT.
4. Finalized transcript segments are saved to MongoDB.
5. Stopping the meeting triggers Gemini note generation.
6. View summaries and action items or download separate transcript and summary PDFs.
7. Optionally share the meeting notes using a public token.

## License

This project is private. Add a license file before distributing it as open source.

## Demo link of Application

https://www.loom.com/share/2a6fd4bc9488493b9641f0ece2b739a1
