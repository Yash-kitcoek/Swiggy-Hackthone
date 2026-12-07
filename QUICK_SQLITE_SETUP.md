# Quickest Setup - SQLite (No External Service Needed)

If you want to test immediately without setting up PostgreSQL, we can use SQLite locally.

## Steps (2 minutes)

### 1. Update Prisma Schema for SQLite

Edit `prisma/schema.prisma` - change line 7:

**FROM:**
```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

**TO:**
```prisma
datasource db {
  provider = "sqlite"
  url      = "file:./dev.db"
}
```

### 2. Update .env

Comment out the PostgreSQL URL:

```env
# DATABASE_URL="postgresql://..."
DATABASE_URL="file:./dev.db"
```

### 3. Initialize

```powershell
cd d:\Hackthone\swiggy

# Generate Prisma client for SQLite
npx prisma generate

# Create database file
npm run db:push

# Seed data
npm run db:seed

# Start app
npm run dev
```

### 4. Done!

Visit: http://localhost:3000

## Note on SQLite Limitations

SQLite works fine for local testing but:
- ⚠️ Not suitable for production deployment
- ⚠️ No concurrent writes (fine for demo)
- ✅ Perfect for local development
- ✅ No external service needed
- ✅ Portable (just one file: `dev.db`)

## Switch Back to PostgreSQL Later

When you get a PostgreSQL URL:

1. Change `prisma/schema.prisma` back to `provider = "postgresql"`
2. Update `.env` with real DATABASE_URL
3. Run:
   ```powershell
   npx prisma generate
   npm run db:push
   npm run db:seed
   ```

## Why SQLite for Now?

- **Zero setup**: No account creation, no server
- **Instant**: Works in 2 minutes
- **Portable**: Database is just a file
- **Perfect for**: Testing the app immediately

## Why PostgreSQL for Production?

- **Required for Vercel deployment**
- **Better for concurrent users**
- **Industry standard**
- **What judges expect**

---

**TL;DR**: Use SQLite now to test, switch to PostgreSQL before deploying.
