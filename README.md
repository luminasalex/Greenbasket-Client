# GreenBasket Client

Next.js 16 frontend for the GreenBasket online grocery marketplace.

## Live Deployment

- Client: Not deployed.
- Server API: Not deployed.

## Features

- Search, filter, sort, and paginate grocery products; view product and store details.
- Cart management with live navigation cart count and role-aware dashboard links.
- Checkout with Cash on Delivery (COD) or SSLCommerz sandbox payment.
- Customer, approved store-manager, and admin dashboard experiences.
- Store-scoped manager product, inventory, and order management; admin product catalog and homepage banner management.
- Google sign-in button (requires server-side Google OAuth credentials).
- Gemini-powered AI assistant with bounded transient-error retries and user-friendly fallbacks.
- Editable account profile and URL-based product and banner images.

## Tech Stack

- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS + shadcn/ui
- Framer Motion (animations)
- Zustand (client state)
- TanStack Query (server state)
- Better Auth (authentication client)
- Zod (validation)

## npm Packages

### Dependencies

`@radix-ui/react-avatar`, `@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`,
`@radix-ui/react-scroll-area`, `@radix-ui/react-separator`, `@radix-ui/react-slot`,
`@radix-ui/react-toast`, `@tanstack/react-query`, `better-auth`,
`class-variance-authority`, `clsx`, `framer-motion`, `lucide-react`, `next`,
`react`, `react-dom`, `shadcn`, `shadcn-ui`, `tailwind-merge`,
`tailwindcss-animate`, `zod`, `zustand`.

### Development dependencies

`@eslint/eslintrc`, `@tailwindcss/postcss`, `@types/node`, `@types/react`,
`@types/react-dom`, `autoprefixer`, `eslint`, `eslint-config-next`, `postcss`,
`tailwindcss`, `typescript`.

## Getting Started

### Prerequisites

- Node.js 22+

### Installation

```bash
npm install
```

### Configuration

Copy `.env.local.example` to `.env.local` and fill in your values:

```bash
cp .env.local.example .env.local
```

### Scripts

| Script               | Description                  |
| -------------------- | ---------------------------- |
| `npm run dev`        | Start development server     |
| `npm run build`      | Build for production         |
| `npm start`          | Start production server      |
| `npm run lint`       | Run ESLint                   |
| `npm run type-check` | Run TypeScript type checking |
| `npm test`           | Run client unit tests        |

### Project Structure

```
src/
├── app/              # Next.js App Router
├── components/       # React components
├── lib/              # Utility libraries (auth, api)
├── hooks/            # Custom React hooks
├── stores/           # Zustand stores
├── types/            # TypeScript types
└── middleware.ts     # Next.js middleware
```

## License

MIT
