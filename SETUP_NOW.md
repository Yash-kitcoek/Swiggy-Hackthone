# Quick Database Setup - DO THIS NOW

## Option 1: Supabase (Fastest - Recommended)

### Step 1: Create Supabase Project (2 minutes)
1. Go to: https://supabase.com/dashboard
2. Click "New project"
3. Fill in:
   - Name: `campus-table`
   - Database Password: `CampusTable2024!` (or your choice)
   - Region: Choose closest to you
4. Click "Create new project"
5. **Wait 2 minutes** for database to provision

### Step 2: Get Connection String
1. In Supabase dashboard, go to: **Project Settings** (gear icon) → **Database**
2. Scroll to **Connection string** section
3. Select **URI** tab (not Session or Transaction!)
4. Click to reveal and copy the full string
5. It looks like: `postgresql://postgres.xxxxx:[YOUR-PASSWORD]@aws-0-us-east-1.pooler.supabase.com:6543/postgres`

### Step 3: Update .env File
Open `.env` file in your project and replace the DATABASE_URL line:

```env
DATABASE_URL="postgresql://postgres.xxxxx:[YOUR-PASSWORD]@aws-0-us-east-1.pooler.supabase.com:6543/postgres"
```

**Important**: Replace `[YOUR-PASSWORD]` with your actual password!

### Step 4: Initialize Database
Run these commands in PowerShell:

```powershell
cd d:\Hackthone\swiggy

# Push schema to database
npm run db:push

# Seed with demo data  
npm run db:seed

# Start the app
npm run dev
```

Expected output from seed:
```
✅ Seed completed successfully!
   Campus: IIT Delhi
   Pickup Points: 4
   Restaurants: 3 (Domino's, McDonald's, KFC)
   Drops: 6 in various states
   Gap Templates: 3
```

### Step 5: Visit the App
Open browser: http://localhost:3000

You should see the drops page with 6 active drops!

---

## Option 2: Railway (Also Fast)

### Step 1: Create Railway Project
1. Go to: https://railway.app/new
2. Sign up with GitHub
3. Click "New Project"
4. Select "Provision PostgreSQL"
5. Wait 30 seconds

### Step 2: Get Connection String
1. Click on the PostgreSQL service
2. Go to **Variables** tab
3. Find `DATABASE_URL`
4. Click to copy the value

### Step 3: Same as Supabase
Follow Step 3-5 from Supabase instructions above

---

## Option 3: Local PostgreSQL (If You Have It Installed)

If you already have PostgreSQL installed:

```powershell
# Create database
psql -U postgres
# Enter your password when prompted
CREATE DATABASE campus_table;
\q

# Update .env
# DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/campus_table?schema=public"

# Initialize
cd d:\Hackthone\swiggy
npm run db:push
npm run db:seed
npm run dev
```

---

## Troubleshooting

### "Connection timeout" or "Can't reach database"
- Check your DATABASE_URL is correct
- Make sure you replaced `[YOUR-PASSWORD]` with actual password
- Special characters in password need URL encoding:
  - `@` → `%40`
  - `#` → `%23`
  - `!` → `%21`

### "Schema sync failed"
```powershell
npm run db:push -- --force-reset
npm run db:seed
```

### "Module not found" errors
```powershell
npm install --legacy-peer-deps
npx prisma generate
```

---

## Verify Setup

After setup, check Prisma Studio:

```powershell
npm run db:studio
```

You should see all 14 tables populated with data.

---

## I'm Stuck - Quick Help

1. **Which option did you choose?** (Supabase/Railway/Local)
2. **What error do you see?**
3. **Can you share your DATABASE_URL** (hide the password with `****`)

Example:
```
DATABASE_URL="postgresql://postgres.xxxxx:****@aws-0-us-east-1.pooler.supabase.com:6543/postgres"
```

---

**Next**: Once database is set up, the app will work immediately. All 6 drops will be visible at http://localhost:3000
