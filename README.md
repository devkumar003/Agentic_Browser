# Agentic Browser 🤖

### AI-Powered Browser Automation Assistant

Agentic Browser is an AI-powered browser automation application that allows users to control web browsers using natural language commands. Instead of manually clicking buttons, filling forms, or navigating websites, users can simply describe what they want to do, and Agentic Browser converts those instructions into browser actions.

The project combines Large Language Models (LLMs), Python, Playwright, React, and WebSockets to provide an interactive browser automation experience.

---

## 🚀 Features

- **Natural Language Commands:** Control browser activities using simple English instructions.
- **AI-Powered Planning:** Uses LLMs to understand user instructions and generate browser action plans.
- **Automated Browser Control:** Performs browser interactions using Playwright.
- **Real-Time Communication:** Uses WebSockets for communication between frontend and backend.
- **DOM Extraction:** Extracts and processes webpage elements to understand page structure.
- **Interactive Dashboard:** Provides a React-based interface for submitting and monitoring tasks.
- **Multi-Website Automation:** Supports browser workflows across websites.

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| Python | Backend development |
| FastAPI | Backend API and WebSocket server |
| React.js | Frontend development |
| Vite | Frontend development server |
| Playwright | Browser automation |
| Gemini API | AI-based task planning |
| Groq API | LLM integration |
| WebSockets | Real-time communication |
| JavaScript | Frontend functionality |

---

## 🏗️ Project Architecture

```text
Agentic Browser/
│
├── backend/
│   ├── main.py
│   ├── planner.py
│   ├── executor.py
│   ├── dom_utils.py
│   ├── pyproject.toml
│   └── README.md
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── BrowserHero.jsx
│   │   ├── BrowserView.jsx
│   │   ├── CommandPanel.jsx
│   │   ├── Sidebar.jsx
│   │   ├── useWebSocket.js
│   │   └── index.css
│   ├── package.json
│   └── vite.config.js
│
├── docs/
│
├── .gitignore
└── README.md
```

---

## ⚙️ How It Works

1. **User Input:** The user enters a natural language command through the React interface.
2. **Backend Communication:** The frontend sends the command to the FastAPI backend.
3. **AI Planning:** The AI planner understands the instruction and generates the required browser actions.
4. **DOM Processing:** The system extracts relevant webpage information to identify elements.
5. **Browser Execution:** Playwright executes the planned actions in the browser.
6. **Real-Time Updates:** WebSockets communicate execution updates to the frontend.
7. **Task Completion:** The user receives the execution result.

---

## 💻 Installation and Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd Agentic Browser
```

### 2. Backend Setup

Navigate to the backend folder:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv .venv
```

Activate it on Windows:

```powershell
.venv\Scripts\activate
```

Install dependencies using UV:

```bash
uv sync
```

Install Playwright browser:

```bash
uv run playwright install chromium
```

### 3. Environment Variables

Create a `.env` file inside the backend directory and configure the API keys required by your planner.

```env
GEMINI_API_KEY=your_gemini_api_key
GROQ_API_KEY=your_groq_api_key
```

Never upload API keys or other sensitive credentials to GitHub.

### 4. Start Backend

```bash
uv run python main.py
```

### 5. Frontend Setup

Open another terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the frontend:

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser.

---

## 🎯 Use Cases

- Automating repetitive browser tasks.
- Navigating websites using natural language.
- Automating form-filling workflows.
- Extracting information from webpages.
- Performing repetitive web interactions.
- Simplifying everyday browser activities.

---

## 🔮 Future Improvements

- Support for additional LLM providers.
- Improved multi-step task planning.
- Better error handling and recovery.
- Enhanced browser element detection.
- Task history and execution tracking.
- More advanced automation workflows.
- Improved security and user authentication.

---

## 👨‍💻 Author

**Devkumar Rajole**

GitHub: [Your GitHub Profile](https://github.com/devkumar003/Agentic_Browser)

---

## ⭐ Support

If you find this project interesting, consider giving it a ⭐ on GitHub!

**Agentic Browser – Making Browser Automation Smarter with AI.**