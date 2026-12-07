# Database Setup Guide

## Quick Start (5 minutes)

### Option 1: Supabase (Recommended for Demo)

1. **Create Account**:
   - Visit [supabase.com](https://supabase.com)
   - Sign up with GitHub (fastest)

2. **Create Project**:
   - Click "New Project"
   - Name: `campus-table`
   - Database Password: (choose a strong password)
   - Region: (choose closest)
   - Wait 2 minutes for provisioning

3. **Get Connection String**:
   - Go to Project Settings → Database
   - Find "Connection string" → "URI"
   - Copy the string (looks like `postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres`)

4. **Update .env**:
   ```bash
   DATABASE_URL="<paste-your-connection-string-here>"
   ```

5. **Initialize**:
   ```bash
   npm run db:push
   npm run db:seed
   ```

### Option 2: Local PostgreSQL

1. **Install PostgreSQL**:
   - Windows: Download from [postgresql.org](https://www.postgresql.org/download/windows/)
   - Run installer, remember your password

2. **Create Database**:
   ```bash
   # Open PowerShell
   psql -U postgres
   # Enter your password
   CREATE DATABASE campus_table;
   \q
   ```

3. **Update .env**:
   ```bash
   DATABASE_URL="postgresql://postgres:your_password@localhost:5432/campus_table?schema=public"
   ```

4. **Initialize**:
   ```bash
   npm run db:push
   npm run db:seed
   ```

### Option 3: Railway (Free Tier)

1. **Create Account**:
   - Visit [railway.app](https://railway.app)
   - Sign up with GitHub

2. **Create Database**:
   - New Project → Provision PostgreSQL
   - Wait for deployment

3. **Get Connection String**:
   - Click on PostgreSQL service
   - Variables tab
   - Copy `DATABASE_URL`

4. **Update .env**:
   ```bash
   DATABASE_URL="<paste-railway-database-url>"
   ```

5. **Initialize**:
   ```bash
   npm run db:push
   npm run db:seed
   ```

## Verify Setup

```bash
# Check database connection
npm run db:studio

# Should open Prisma Studio in browser
# You should see all 14 tables
# Campus, PickupPoint, Restaurant, MenuItem, Drop, etc.
```

## Seed Data Verification

After running `npm run db:seed`, you should see:

```
✅ Seed completed successfully!
   Campus: IIT Delhi
   Pickup Points: 4
   Restaurants: 3 (Domino's, McDonald's, KFC)
   Drops: 6 in various states
   Gap Templates: 3
```

**Check in Prisma Studio**:
- Campus: 1 record (IIT Delhi)
- Restaurant: 3 records
- MenuItem: 17 records
- Drop: 6 records with various statuses
- PickupPoint: 4 records

## Troubleshooting

### "Connection refused"
- PostgreSQL not running
- Check DATABASE_URL format
- Try pinging the host

### "Password authentication failed"
- Wrong password in DATABASE_URL
- Special characters need URL encoding
  - `@` becomes `%40`
  - `#` becomes `%23`
  - etc.

### "Database does not exist"
- Create database first: `CREATE DATABASE campus_table;`
- Or use Supabase/Railway which auto-creates

### "Schema sync failed"
```bash
# Reset and try again
npm run db:push --force-reset
npm run db:seed
```

### "Prisma Client not generated"
```bash
npx prisma generate
```

## Reset Demo Data

Anytime you want to reset to clean state:

```bash
npm run demo:reset
```

This will:
1. Clear all existing data
2. Re-run seed script
3. Return to deterministic starting state

## Production Database

For competition deployment:

1. **Never use local PostgreSQL**
2. **Use Supabase or similar** with:
   - SSL enabled
   - Connection pooling
   - Automatic backups
   - Monitoring

3. **Set environment variable in Vercel**:
   - Project Settings → Environment Variables
   - Add `DATABASE_URL` with production connection string
   - Mark as "Production" only

4. **Run migrations**:
   ```bash
   # During first deployment
   npm run db:push
   npm run db:seed
   ```

## Useful Commands

```bash
# Push schema changes to database
npm run db:push

# Seed database with demo data
npm run db:seed

# Open Prisma Studio (GUI)
npm run db:studio

# Reset to clean state
npm run demo:reset

# Generate Prisma Client after schema changes
npx prisma generate

# Check database connection
npx prisma db execute --stdin <<< "SELECT 1"
```

## Schema Changes

If you modify `prisma/schema.prisma`:

```bash
# 1. Generate updated client
npx prisma generate

# 2. Push changes to database
npm run db:push

# 3. Re-seed if needed
npm run db:seed
```

## Backup Seed Data

Seed data is deterministic and stored in `prisma/seed.ts`.

To backup production data:

```bash
# Export to SQL
pg_dump $DATABASE_URL > backup.sql

# Or use Prisma Studio's export feature
npm run db:studio
# Export each table as CSV
```

---

**Next Step**: After database is set up, run `npm run dev` and visit http://localhost:3000
