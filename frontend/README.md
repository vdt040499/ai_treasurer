# AI Treasurer Frontend (APPFUND)

The Frontend application is built with **React**, **Vite**, and **TailwindCSS**. It provides an intuitive, user-friendly interface integrated with AI Chatbot and Statistical Dashboard.

## 🌟 Key Features

*   **Overview Dashboard:** View fund balance, total income/expenses by month/year.
*   **AI Chatbot:** Smart data entry via voice or text.
*   **Member Management:** View contribution lists and payment status for each member.
*   **Transaction List:** Detailed history with search filters.
*   **Debt Tracker:** Display debts and payment status.
*   **Food Statistics:** Separate charts for food expenses.

## 🛠️ Frontend Technologies

*   **React (w/ TypeScript):** Core UI library.
*   **Vite:** Super-fast build tool.
*   **TailwindCSS:** Utility-first CSS framework.
*   **Axios:** HTTP request handler.

## 🚀 Installation & Run

### 1. Install Node.js

Ensure Node.js (version 18 or higher) is installed.

### 2. Install Dependencies

```bash
cd frontend
npm install
# Or use yarn: yarn install
```

### 3. Configure Environment Variables (.env)

Create a `.env` file if the backend is not at the default address. Never put secrets here: everything the frontend uses is visible to visitors.

```env
# Backend API URL (Default is http://localhost:8000)
API_URL=http://localhost:8000
```

### 4. Run Development Server

```bash
npm run dev
```

Open your browser at: [http://localhost:3000](http://localhost:3000)

## 📂 Project Structure

```
frontend/
├── components/         # UI Components (Dashboard, TransactionList, ChatBot...)
├── hooks/              # useDashboard: loads, caches and refreshes all page data
├── services/           # API calls
├── utils/              # Currency, date, debt and image helpers
├── types.ts            # TypeScript interfaces
├── App.tsx             # Main Component
├── index.tsx           # Entry point
└── package.json        # Dependencies & Scripts
```

## 🎨 Customization

*   **Tailwind Config:** Edit `tailwind.config.js` to change themes, colors.
*   **Global Styles:** `index.css` contains global styles (fonts, base styles).

## 📦 Build Production

To build the application for production:

```bash
npm run build
```

The build result will be in the `dist/` directory. You can deploy this folder to Vercel, Netlify, or any static hosting.
