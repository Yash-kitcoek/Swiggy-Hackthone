# Campus Table - Quick Start Guide

## Prerequisites

1. **Node.js 18+** - [Download](https://nodejs.org/)
2. **PostgreSQL 14+** - [Download](https://www.postgresql.org/download/)
3. **Git** - [Download](https://git-scm.com/)

## Setup (5 minutes)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Database

**Option A: Local PostgreSQL**
1. Create database: `createdb campus_table`
2. Update `.env` with your connection string:
   ```
   DATABASE_URL="postgresql://user:password@localhost:5432/campus_table?schema=public"
   ```

**Option B: Supabase (Free)**
1. Create account at [supabase.com](https://supabase.com)
2. Create new project
3. Copy connection string to `.env`

**Option C: Railway (Free tier)**
1. Create account at [railway.app](https://railway.app)
2. Create PostgreSQL service
3. Copy connection string to `.env`

### 3. Initialize Database
```bash
npm run db:push      # Create tables
npm run db:seed      # Load demo data
```

Expected output:
```
✅ Seed completed successfully!
   Campus: IIT Delhi
   Pickup Points: 4
   Restaurants: 3 (Domino's, McDonald's, KFC)
   Drops: 6 in various states
   Gap Templates: 3
```

### 4. Verify Setup
```bash
npm run test:ci
```

Expected: 26 tests passing

### 5. Start Development Server
```bash
npm run dev
```

Visit: http://localhost:3000

## Common Issues

### "Connection refused" on db:push
- Ensure PostgreSQL is running
- Check DATABASE_URL in `.env`
- Try: `psql -U postgres` to test connection

### "Cannot find module '@prisma/client'"
```bash
npm install
npx prisma generate
```

### "Port 3000 already in use"
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Or change port:
npm run dev -- -p 3001
```

### Tests failing
```bash
# Clear and re-seed
npm run demo:reset
npm run test:ci
```

## Demo Commands

```bash
npm run dev              # Start dev server
npm run build            # Production build
npm test                 # Run tests (watch mode)
npm run test:ci          # Run tests once
npm run db:push          # Push schema changes
npm run db:seed          # Seed demo data
npm run db:studio        # Open Prisma Studio GUI
npm run demo:reset       # Clear + re-seed
```

## Project Structure

```
swiggy/
├── app/              # Next.js pages and API routes
├── components/       # React components (Phase 2)
├── lib/              # Business logic
├── prisma/           # Database schema and seed
├── __tests__/        # Jest tests
└── scripts/          # Utility scripts
```

## Next Steps

**Phase 1 (✅ Complete)**:
- Database schema
- State machine
- Seed data
- Tests

**Phase 2 (In Progress)**:
- Student journey UI
- API routes
- Real-time updates

**Phase 3 (Planned)**:
- Restaurant view
- Admin dashboard
- Demo tools

## Need Help?

1. Check README.md for complete documentation
2. Review PHASE1_SUMMARY.md for architecture details
3. Run health check: `curl http://localhost:3000/api/health`

## Production Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import to Vercel
3. Add environment variable:
   ```
   DATABASE_URL=<your-postgres-url>
   ```
4. Deploy

**Domain**: `your-project.vercel.app`

### Environment Variables Needed
- `DATABASE_URL` (required)
- `DEMO_MODE=true` (optional)
- `DEMO_PASSCODE=judge2024` (optional)

---

**Ready to build!** 🚀

Start with:
```bash
npm install && npm run db:push && npm run db:seed && npm run dev
```
