# Airnote - Offline Noticeboard

Airnote is a modern, interactive offline noticeboard application that allows users to share PDFs, photos, and videos within a local network. It works without internet connection using the laptop's hotspot.

## Features

- Share PDFs, photos, and videos as notices
- Real-time chat with connected users
- User authentication with name and ID
- Ragging alert system
- Modern and responsive UI
- Works offline using local WiFi
- IndexedDB for local storage

## Prerequisites

- Node.js (v14 or higher)
- npm (v6 or higher)

## Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd airnote
```

2. Install server dependencies:

```bash
npm install
```

3. Install client dependencies:

```bash
cd client
npm install
cd ..
```

## Running the Application

1. Start the server:

```bash
npm run dev
```

2. In a new terminal, start the client:

```bash
npm run client
```

3. Open your browser and navigate to `http://localhost:3000`

## Usage

1. When you first open the application, you'll be prompted to enter your name and ID.
2. The main interface is divided into three sections:
   - Left sidebar: Shows connected users
   - Center: Displays notices and allows you to post new ones
   - Right side: Chat interface when a user is selected

3. To send a notice:
   - Type your message in the text field
   - Attach files using the paperclip icon
   - Click the send button

4. To chat with a user:
   - Click on their name in the left sidebar
   - Type your message in the chat interface
   - Press Enter to send

5. To send a ragging alert:
   - Click the "Ragging Alert" button
   - The alert will be sent to all connected users

## Technical Details

- Frontend: React.js with Material-UI
- Backend: Node.js with Express and Socket.IO
- Database: IndexedDB for offline storage
- Real-time communication: Socket.IO

## Security

- All communication happens within the local network
- User authentication is required to connect
- Messages are stored locally using IndexedDB

## Contributing

Feel free to submit issues and enhancement requests.
