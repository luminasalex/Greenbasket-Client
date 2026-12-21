# GreenBasket Client

Next.js 16 frontend for the GreenBasket online grocery marketplace.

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
