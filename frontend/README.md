# AI Treasurer Frontend (APPFUND)

The Frontend application is built with **React**, **Vite**, and **TailwindCSS**. It shows the fund balance, member payments, transactions and the dishes the team orders.

## 🌟 Key Features

*   **Overview:** Fund balance by month, who has not paid yet (with payment links), recent transactions and dish suggestions.
*   **Members:** The twelve months of each member: paid, not paid or waived.
*   **Transactions:** History by month, filtered by type and member, with money in and out per month.
*   **Dishes:** A turning table that picks a dish, and every dish ordered so far, with how often and when it was last ordered.
*   **Earlier years:** Members, Transactions and the balance chart can switch to a past year. They open on the current one.
*   **Hidden for now:** Bill scanning (AI Chatbot) and the duck race. Switch them on in `config/features.ts`.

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
├── components/         # UI components; the four pages are in components/pages
├── config/             # features.ts: switches for hidden features
├── data/               # dishes.ts: dish names and their drawings
├── public/dishes/      # One SVG drawing per dish
├── hooks/              # useDashboard loads, caches and refreshes all page data
├── services/           # API calls
├── utils/              # Currency, date, debt and image helpers
├── types.ts            # TypeScript interfaces
├── App.tsx             # Main Component
├── index.tsx           # Entry point
└── package.json        # Dependencies & Scripts
```

## 🎨 Customization

*   **Tailwind Config:** Edit `tailwind.config.js` to change themes, colors.
*   **Global Styles:** `index.css` contains the shared surfaces and all animations.

## 📦 Build Production

To build the application for production:

```bash
npm run build
```

The build result will be in the `dist/` directory. You can deploy this folder to Vercel, Netlify, or any static hosting.
