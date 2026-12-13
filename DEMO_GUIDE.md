# Swiggy Squad - Demo Guide

**Swiggy Food for Thought 2.0 Prototype**  
**Last Updated:** December 7, 2026

---

## 🎬 Quick Start

1. **Start the app:**
   ```bash
   npm run dev
   ```
   
2. **Open in browser:**
   - Main: http://localhost:3001
   - Judge Mode: http://localhost:3001/judge

3. **Database is already seeded with:**
   - 3 Restaurants (Domino's, McDonald's, KFC)
   - 6 Sample Drops (various states)
   - 4 Pickup Points
   - Menu Items

---

## 🗺️ Site Navigation

### **Home Page** (`/`)
- Gateway to all portals
- Student Portal button
- Restaurant Dashboard button
- Admin Dashboard link
- Feedback link
- **Brand:** Swiggy Squad - Your campus food squad

### **Judge Mode** (`/judge`)
- **Overview Tab:**
  - Problem statement
  - Solution overview
  - Key features
  - Business impact
  - Quick links
- **Walkthrough Tab:**
  - Step-by-step guide
  - Links to each section

---

## 🎓 Student Experience

### Browse Drops (`/drops`)
- See all active drops
- Filter by restaurant
- View tiered pricing
- Real-time participant count
- Countdown timers

### Drop Detail (`/drops/[id]`)
- Full restaurant menu
- Current pricing tier
- Progress indicator
- Participant list
- Real-time status polling (every 5 seconds)
- Join/Leave buttons

### Join Flow (`/drops/[id]/join`)
- Browse menu by category
- Add items to cart
- See total calculation
- Anonymous alias input
- Confirm order

### Confirmation (`/drops/[id]/confirmation`)
- Order summary
- Pickup code (6-digit)
- Pickup location & time
- Drop status

### Feedback (`/feedback`)
- Rating (1-5 stars)
- Feedback text
- Submit anonymously

---

## 🍔 Restaurant Portal

### Restaurant Dashboard (`/restaurant`)

**Features:**
1. **Restaurant Selector:**
   - Switch between Domino's, McDonald's, KFC

2. **Pickup Code Validator:**
   - Enter 6-digit code
   - Instant validation
   - Marks order as picked up

3. **Active Drops:**
   - See all drops for selected restaurant
   - Pickup progress bar
   - Order summary (aggregated by item)
   - Individual order tracking

**Demo Flow:**
1. Select a restaurant
2. View active drops
3. See order aggregation (e.g., "12x Margherita Pizza")
4. Find a pickup code from student view
5. Validate it in the restaurant dashboard
6. Watch progress update

---

## 🛠️ Admin Dashboard

### Admin Portal (`/admin`)

**KPI Dashboard:**
- Total Joins
- Total Leaves
- Completed Drops (Locks)
- Fulfillments
- Pickups
- Average Members per Drop
- Success Rate

**Demo Tools Drawer** (Click "🛠️ Demo Tools"):

1. **Time Simulation:**
   - Advance 15 minutes
   - Advance 1 hour
   - (Useful for testing cutoffs)

2. **Drop Management:**
   - Create Sample Drop
   - Lock Eligible Drops
   - Fulfill Locked Drops

3. **Data Management:**
   - Reset & Reseed Database

4. **Drop Merge:**
   - Merge Compatible Drops
   - Groups drops by restaurant + time window

**Demo Flow:**
1. Click "Demo Tools"
2. Create a sample drop
3. Advance time to test cutoffs
4. Lock eligible drops
5. Watch KPIs update

---

## 📊 Research & Analytics

### Research Portal (`/research`)

**Analytics:**
- Total GMV (Gross Merchandise Value)
- Average Order Value
- Success Rate
- Total Students

**Charts:**
1. **Drops by Status** (Bar Chart)
   - Shows distribution of drop states

2. **Participation Trend** (Line Chart)
   - Joins vs Leaves over time

3. **Revenue by Restaurant** (Bar Chart)
   - Revenue and order count per restaurant

**Pilot Simulator:**
1. Click "🎮 Launch Simulator"
2. Input parameters:
   - Campus Size (e.g., 5000 students)
   - Adoption Rate (e.g., 20%)
   - Orders per Week (e.g., 2)
   - Duration (e.g., 4 weeks)
3. Click "Run Simulation"
4. See projections:
   - Active Students
   - Total GMV
   - Drops Created
   - Success Rate
   - Contribution per order and per month
   - Break-even discount and cannibalisation rate

**Demo Flow:**
1. View current analytics
2. Launch simulator
3. Try different campus sizes
4. Show the sensitivity chart (contribution vs discount)

---

## 🎯 4-Minute Demo Script

### **Setup** (Before Demo)
```bash
npm run dev
# Open 3 browser tabs:
# 1. Student view (/drops)
# 2. Restaurant view (/restaurant)
# 3. Admin view (/admin)
```

### **Minute 1: Problem & Solution**
1. Start at `/judge` - show problem statement
2. Explain tiered pricing concept
3. Navigate to `/drops` to show active drops

### **Minute 2: Student Journey**
1. Click on a drop (e.g., "Sunday Night Pizza Party")
2. Show tiered pricing indicator
3. Click "Join This Drop"
4. Add items to cart
5. Enter alias and confirm
6. Show pickup code on confirmation page

### **Minute 3: Restaurant & Admin**
1. Switch to restaurant tab
2. Show order aggregation
3. Validate the pickup code
4. Switch to admin tab
5. Open demo tools
6. Create a sample drop
7. Show KPIs updating

### **Minute 4: Business Impact**
1. Navigate to `/research`
2. Show analytics charts
3. Launch pilot simulator
4. Enter realistic campus parameters
5. Show Low / Base / High GOV and contribution, and the break-even discount
6. Conclude with business value

---

## 🧪 Testing Features

### Real-Time Updates
1. Open drop detail page
2. Open same drop in another browser
3. Join from second browser
4. Watch first browser update automatically (5-second polling)

### Leave Functionality
1. Join a drop
2. Note your membership ID in localStorage
3. Return to drop detail page
4. Click "Leave Drop"
5. See membership removed

### Drop Merge (Demo)
1. Go to Admin dashboard
2. Open Demo Tools
3. Create 2-3 sample drops for same restaurant
4. Click "Merge Compatible Drops"
5. See drops combined

### Pickup Code Validation
1. Join a drop from student view
2. Copy pickup code from confirmation page
3. Go to restaurant dashboard
4. Select the restaurant
5. Enter pickup code
6. See validation success message

---

## 📱 Mobile Testing

The app is fully responsive. Test on mobile by:
1. Open Chrome DevTools
2. Toggle device toolbar (Cmd+Shift+M / Ctrl+Shift+M)
3. Select iPhone or Android device
4. Navigate through student flow

**Optimized for:**
- iPhone 12/13/14 Pro
- Samsung Galaxy S21/S22
- Tablets (iPad)

---

## 🔧 Troubleshooting

### Database Connection Error
```bash
# Check your .env file has correct DATABASE_URL
# Restart dev server
npm run dev
```

### No Drops Showing
```bash
# Reseed database
npm run db:seed
```

### TypeScript Errors
```bash
# Regenerate Prisma client
npx prisma generate
```

### Port Already in Use
```bash
# Kill process on port 3001
# Windows:
netstat -ano | findstr :3001
taskkill /PID <PID> /F

# Or use different port:
# Edit package.json dev script to use -p 3002
```

---

## 🎨 Visual Highlights

### Key UI Elements to Show:
1. **Tiered Pricing Display:**
   - Green/Yellow/Red color coding
   - "X more students to unlock" text
   - Smooth transitions

2. **Progress Indicators:**
   - Circular progress bars
   - Participant count
   - Status badges

3. **Countdown Timers:**
   - Live updating
   - Urgency indicators

4. **Charts (Research Page):**
   - Colorful bar charts
   - Line charts with trends
   - Responsive tooltips

---

## 📊 Sample Data Reference

### **Restaurants:**
- Domino's Pizza (Italian)
- McDonald's (Fast Food)
- KFC (Fried Chicken)

### **Pickup Points:**
- Library Entrance
- Sports Complex
- Main Gate
- Food Court

### **Sample Drops:**
1. "Sunday Night Pizza Party" (ACTIVE)
2. "Late Night Chicken Cravings" (ACTIVE)
3. "Monday Lunch Express" (LOCKED)
4. "Study Break Burgers" (FULFILLED)
5. "Weekend Feast" (READY_FOR_PICKUP)
6. "Tuesday Dinner" (ACTIVE)

---

## 🎁 Hidden Features

### For Judges:
- Judge Mode: `/judge`
- Direct links to all portals
- Guided walkthrough

### For Demo:
- Demo Tools: Advanced time, create drops, merge
- Real-time polling: Status updates every 5 seconds
- Event tracking: All actions logged

### For Development:
- Prisma Studio: `npm run db:studio`
- Database reset: `npm run db:seed`
- Test suite: `npm run test:ci`

---

## 🏆 Key Points to Emphasize

1. **Business Model:** One delivery fee is split across the drop; the per-student saving is computed from each drop's tiers (no fixed % claimed)
2. **Technical Excellence:** State machine, real-time updates, type safety
3. **User Experience:** Simple flow, clear pricing, instant feedback
4. **Scalability:** Event sourcing, analytics, pilot simulator
5. **Demo Ready:** Seed data, demo tools, judge mode

---

## 📝 Final Checklist

Before demo:
- [ ] Database seeded (`npm run db:seed`)
- [ ] Dev server running (`npm run dev`)
- [ ] Browser tabs open (student, restaurant, admin)
- [ ] Mobile view ready (DevTools)
- [ ] Demo script rehearsed
- [ ] Backup tab open to `/judge` for quick reference

During demo:
- [ ] Start with problem statement
- [ ] Show complete student journey
- [ ] Demonstrate restaurant validation
- [ ] Highlight admin tools
- [ ] Present business analytics
- [ ] End with Low / Base / High contribution from the pilot model (say which inputs are still placeholders)

After demo:
- [ ] Answer questions
- [ ] Show code quality (if asked)
- [ ] Discuss scalability
- [ ] Share GitHub/deployment link

---

**Good luck with your demo! 🚀**

For questions or issues during demo, refer to this guide or the main README.md.
