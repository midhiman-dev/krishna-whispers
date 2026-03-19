<div align="center">
  <img width="1200" height="475" alt="Krishna Whispers Banner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
  
  <br />
  <br />

  <h1>🕉️ Krishna Whispers</h1>
  <p>
    <b>A daily moment of inspiration, a gentle reminder from the heart of the Bhagavad Gita.</b>
  </p>

  <p>
    <a href="https://krishna-whispers-317427427869.us-west1.run.app"><strong>View Live App</strong></a>
    ·
    <a href="https://ai.studio/apps/91c481e7-69e7-429c-b36a-402b7a1af461"><strong>Live Demo on AI Studio</strong></a>
    ·
    <a href="#features"><strong>Explore Features</strong></a>
    ·
    <a href="#getting-started"><strong>Getting Started</strong></a>
  </p>
</div>

---

## 📖 About The Project

**Krishna Whispers** is a serene, interactive web application designed to deliver daily slokas (verses) from the sacred Bhagavad Gita. Powered by the Gemini AI API, it brings ancient wisdom into the modern digital age, providing profound insights, reflections, and social media-ready content tailored for every platform.

It is built with React, Vite, and Tailwind CSS, featuring seamless cross-device synchronization through Firebase Authentication and Cloud Firestore.

## ✨ Features

- **Daily Sloka Generation**: Receive a unique verse each day translated and interpreted using Google's Gemini AI.
- **Deep Reflections**: Each sloka is accompanied by thoughtful reflections to bring you a sense of inner peace.
- **Social Media Ready**: Instantly generate and copy tailored posts for Facebook, Instagram, WhatsApp, and X (Twitter).
- **AI Media Prompts**: Inspiring prompts provided for AI generation tools to create beautiful imagery and videos representing each verse.
- **Cloud History & Progress Tracking**: Sign in with Google or Facebook to save your journey and sync your daily inspiration across devices.
- **Sacred Sources & References**: Deepen your knowledge with direct links to established external commentaries (e.g., Holy Bhagavad Gita, Vedabase).
- **Modern & Responsive UI**: Glassmorphism design elements and serene, aesthetic animations powered by `motion/react`.

## 🛠️ Built With

* **Frontend:** [React.js](https://reactjs.org/), [Vite](https://vitejs.dev/), [Tailwind CSS](https://tailwindcss.com/)
* **Animations:** [Motion](https://motion.dev/)
* **Icons:** [Lucide React](https://lucide.dev/)
* **Backend Platform:** [Firebase](https://firebase.google.com/) (Auth, Firestore)
* **AI Provider:** [Google Gemini API](https://ai.google.dev/) (`@google/genai`)

## 🚀 Getting Started

Follow these instructions to set up your project locally for development and testing.

### Prerequisites

Ensure you have the following installed:
* [Node.js](https://nodejs.org/) (latest LTS version recommended)
* [npm](https://www.npmjs.com/)

### Installation

1. **Clone the repository** (if you haven't already):
   ```sh
   git clone <repository-url>
   cd krishna-whispers
   ```

2. **Install NPM Packages**
   ```sh
   npm install
   ```

3. **Configure Environment Variables**
   Create a `.env.local` file in the root directory based on `.env.example`:
   ```sh
   # API key for the Gemini Model
   GEMINI_API_KEY="YOUR_GEMINI_API_KEY"

   # URL where the app is hosted
   APP_URL="http://localhost:3000"
   ```
   > You will also need to configure your `firebase.ts` with your respective Firebase Project credentials.

4. **Run the Development Server**
   ```sh
   npm run dev
   ```
   The application will be accessible at `http://localhost:3000`.

## 📁 Repository Structure

```text
krishna-whispers/
├── public/                 # Static assets
├── src/                    # Application source code
│   ├── services/           # External API handling (Gemini Service)
│   ├── App.tsx             # Main Application Component
│   ├── main.tsx            # Entry point
│   ├── index.css           # Global Styles & Tailwind Config
│   └── firebase.ts         # Firebase Configuration & Auth Actions
├── .env.example            # Environment variables template
├── package.json            # NPM dependencies and scripts
└── vite.config.ts          # Vite configuration
```

## 🤝 Contributing

Contributions are what make the open-source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📜 License

Distributed under the Apache-2.0 License.

---
<div align="center">
  <em>May the divine whispers bring peace to your journey.</em> 🕊️
</div>
