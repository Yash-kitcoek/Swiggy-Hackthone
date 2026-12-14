# Swiggy Squad

**🏆 Concept Prototype for Swiggy Food for Thought 2.0 Competition**

## Live Demo

[Live Demo](https://swiggy-squad-git-phase-5-pricing-pilot-omp72103s-projects.vercel.app/)

> *Your campus food squad - Order together, save more*

[![Next.js](https://img.shields.io/badge/Next.js-15.0-black)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5.22-green)](https://www.prisma.io/)
[![Tests](https://img.shields.io/badge/tests-27%20passing-success)](./tests)

Swiggy Squad enables students to join time-bound group meal "drops" with tiered pricing that decreases as more students join. When a drop reaches its minimum threshold, it locks, the restaurant receives one consolidated order, and students collect their food with a one-time pickup code.

---

## 📑 Table of Contents

- [Core Value Proposition](#-core-value-proposition)
- [Quick Start](#-quick-start)
- [Architecture](#️-architecture)
- [Database Schema](#-database-schema)
- [Features](#-features)
- [API Documentation](#-api-documentation)
- [Testing](#-testing)
- [Demo Guide](#-demo-guide)
- [Deployment](#-deployment)
- [Technology Stack](#-technology-stack)
- [Project Structure](#-project-structure)
- [Contributing](#-contributing)

---

> **Note**: This is a demonstration prototype built for the competition. All payment transactions and some user data are simulated where indicated by badges (SIMULATED, SEEDED, LIVE MCP).

## 🎯 Core Value Proposition

### **Problem Statement**
Campus students face delivery fees (amount: PLACEHOLDER - replace with survey data) on individual orders, making food delivery expensive and limiting order frequency. This creates a barrier to regular food delivery usage among price-sensitive students.

### **Solution**
Swiggy Squad groups orders from the same restaurant and delivery time into "drops" - splitting one delivery fee between everyone in the drop. The saving per person is computed from each drop's own price tiers and shown in its price breakdown (no fixed percentage is claimed).

### **Value for Each Stakeholder**

#### 👨‍🎓 For Students
- **Lower Costs**: delivery share per person falls as the group grows (set by each drop's tiers; seed values are illustrative)
- **Transparency**: See real-time pricing tiers and progress
- **Convenience**: One-click join, automated grouping
- **Social**: Connect with other students ordering together
- **Guaranteed Delivery**: Threshold ensures order completion

#### 🍽️ For Restaurants
- **Predictable Orders**: Batched orders at scheduled times
- **Order value**: PLACEHOLDER - to be measured from survey / pilot data
- **Reduced Overhead**: Single delivery per drop vs multiple
- **Kitchen Efficiency**: Consolidated preparation
- **New Revenue**: Tap into price-sensitive student segment

#### 🏫 For Campus Operations
- **Managed Points**: Designated pickup locations
- **Reduced Traffic**: Consolidated deliveries
- **Structured Times**: Predictable meal delivery windows
- **Safety**: Authorized pickup points only

---

## ⚡ Quick Start

### Prerequisites
```bash
Node.js 18+ | PostgreSQL 14+ | npm/yarn
```

### Installation (5 minutes)

```bash
# 1. Clone repository
git clone https://github.com/your-username/swiggy-squad.git
cd swiggy-squad

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env
# Edit .env with your DATABASE_URL

# 4. Initialize database
npm run db:push      # Create tables
npm run db:seed      # Load demo data (3 restaurants, 6 drops)

# 5. Start development server
npm run dev
# 🚀 Open http://localhost:3000
```

### Quick Test
```bash
# Run unit tests
npm run test:ci      # 27 tests should pass ✅
```

---

## 🏗️ Architecture

### System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Client Layer                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │ Student  │  │Restaurant│  │  Admin   │  │ Research │   │
│  │ Portal   │  │Dashboard │  │Dashboard │  │Analytics │   │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘   │
└───────┼─────────────┼─────────────┼─────────────┼──────────┘
        │             │             │             │
        └─────────────┴─────────────┴─────────────┘
                      │
        ┌─────────────▼──────────────────────────────────────┐
        │          Next.js 15 App Router                     │
        │  ┌───────────────────────────────────────────┐    │
        │  │  Server Components (RSC)                   │    │
        │  │  - SSR for SEO & performance              │    │
        │  │  - Direct database access                  │    │
        │  └───────────────────────────────────────────┘    │
        │  ┌───────────────────────────────────────────┐    │
        │  │  Client Components                         │    │
        │  │  - Interactive UI                          │    │
        │  │  - Real-time polling                       │    │
        │  │  - Form handling                           │    │
        │  └───────────────────────────────────────────┘    │
        │  ┌───────────────────────────────────────────┐    │
        │  │  API Routes (Serverless Functions)        │    │
        │  │  - RESTful endpoints                       │    │
        │  │  - Business logic                          │    │
        │  │  - Authentication (future)                 │    │
        │  └───────────────────────────────────────────┘    │
        └────────────────────┬──────────────────────────────┘
                             │
        ┌────────────────────▼──────────────────────────────┐
        │          Business Logic Layer                     │
        │  ┌──────────────┐  ┌──────────────┐             │
        │  │Drop State    │  │ Pricing      │             │
        │  │Machine       │  │ Engine       │             │
        │  └──────────────┘  └──────────────┘             │
        │  ┌──────────────┐  ┌──────────────┐             │
        │  │Event         │  │ Merge        │             │
        │  │Tracking      │  │ Algorithm    │             │
        │  └──────────────┘  └──────────────┘             │
        └────────────────────┬──────────────────────────────┘
                             │
        ┌────────────────────▼──────────────────────────────┐
        │          Data Layer (Prisma ORM)                  │
        │  - Type-safe queries                              │
        │  - Migrations                                     │
        │  - Connection pooling                             │
        └────────────────────┬──────────────────────────────┘
                             │
        ┌────────────────────▼──────────────────────────────┐
        │          PostgreSQL Database (Neon)               │
        │  - Drops, Memberships, Orders                     │
        │  - Restaurants, Menus, Campuses                   │
        │  - Events (append-only log)                       │
        └───────────────────────────────────────────────────┘
```

### Technology Stack
- **Frontend**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS
- **Backend**: Next.js Route Handlers (serverless functions)
- **Database**: PostgreSQL via Prisma ORM
- **Real-time**: Supabase Realtime or polling (configurable)
- **Deployment**: Vercel-ready with environment-based config

### Project Structure
```
swiggy/
├── app/                    # Next.js app router
│   ├── api/               # Route handlers (backend)
│   ├── (student)/         # Student-facing pages
│   ├── (restaurant)/      # Restaurant dashboard
│   └── (admin)/           # Admin dashboard
├── components/            # React components
│   ├── ui/               # Design system components
│   ├── student/          # Student journey components
│   ├── restaurant/       # Restaurant components
│   └── admin/            # Admin components
├── lib/                   # Business logic
│   ├── drop-state-machine.ts  # State transitions
│   ├── pricing.ts        # Tiered pricing calculations
│   ├── clock.ts          # Injectable time (for demo)
│   ├── db.ts             # Prisma client
│   ├── types.ts          # Shared types
│   └── mcp/              # MCP adapter (optional)
├── prisma/
│   ├── schema.prisma     # Database schema
│   └── seed.ts           # Deterministic seed data
├── __tests__/            # Jest tests
└── scripts/              # Utility scripts
```

## 📊 Database Schema

### Core Models
- **Campus**: University/college with approved pickup points
- **PickupPoint**: Authorized collection locations with capacity
- **Restaurant**: Partner restaurants with menus
- **MenuItem**: Individual menu items with pricing and dietary info
- **Drop**: Time-bound group order with threshold, capacity, tiered pricing
- **Membership**: Student's participation in a drop (unique per drop+student)
- **OrderItem**: Items within a membership
- **Fulfilment**: Aggregated order sent to restaurant
- **Feedback**: Post-pickup rating and survey
- **Event**: Append-only event log for analytics

### Drop State Machine
```
OPEN → THRESHOLD_REACHED → CONFIRMED → PREPARING → READY → COMPLETED
  ↓           ↓               ↓
EXPIRED    MERGED       CANCELLED
```

**Transition Rules**:
- `OPEN`: Accepts joins until cutoff or capacity
- `THRESHOLD_REACHED`: Minimum met, waiting for cutoff
- `CONFIRMED`: Locked at cutoff, sent to restaurant
- `PREPARING`: Restaurant cooking
- `READY`: Available for pickup
- `COMPLETED`: All students collected
- `EXPIRED`: Threshold missed or pickup deadline passed
- `MERGED`: Combined with another drop
- `CANCELLED`: Admin intervention

## 🎨 Design System

Campus Table uses a custom design system (not Swiggy branding) optimized for:
- Mobile-first responsive layout
- High contrast for video recording clarity
- Accessible color ratios (WCAG AA)
- Consistent spacing scale (4px base)
- Clear typography hierarchy

### Brand Colors
- **Primary**: Blue gradient (#0ea5e9 → #0369a1) - Trust, stability
- **Accent**: Orange (#f97316) - Urgency, action
- **Success**: Green (#10b981)
- **Warning**: Amber (#f59e0b)
- **Error**: Red (#ef4444)

## 🚀 Setup

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- npm or yarn

### Installation

1. **Clone and install dependencies**
```bash
npm install
```

2. **Set up environment variables**
```bash
cp .env.example .env
# Edit .env with your DATABASE_URL
```

3. **Initialize database**
```bash
npm run db:push      # Create tables
npm run db:seed      # Load demo data
```

4. **Run development server**
```bash
npm run dev
# Visit http://localhost:3000
```

5. **Run tests**
```bash
npm run test         # Watch mode
npm run test:ci      # Single run
```

## 📋 API Routes

### Student API
- `GET /api/drops` - List active drops for campus
- `GET /api/drops/[id]` - Drop details with live progress
- `POST /api/drops/[id]/join` - Join a drop (idempotent)
- `DELETE /api/drops/[id]/leave` - Leave before confirmation
- `POST /api/drops/[id]/confirm` - Confirm and lock order
- `GET /api/drops/[id]/status` - Real-time status updates
- `POST /api/feedback` - Submit post-pickup survey

### Restaurant API
- `POST /api/restaurant/drops` - Create new drop
- `GET /api/restaurant/drops` - List restaurant's drops
- `GET /api/restaurant/drops/[id]/fulfilment` - Aggregated order
- `PUT /api/restaurant/drops/[id]/status` - Update preparation status
- `POST /api/restaurant/drops/[id]/items/unavailable` - Mark items out of stock

### Admin API
- `GET /api/admin/drops` - Monitor all drops
- `POST /api/admin/drops/[id]/merge` - Trigger drop merge
- `POST /api/admin/pickup-points` - Approve pickup locations
- `GET /api/admin/kpis` - Dashboard metrics from event log
- `POST /api/admin/support-cases` - Handle issues
- `GET /api/admin/pilot-runs` - Research data management

### Demo API
- `POST /api/demo/simulate-joins` - Add N simulated students
- `POST /api/demo/fast-forward` - Advance clock
- `POST /api/demo/trigger-failure` - Test edge cases
- `POST /api/demo/reset` - Reset to seed state

## 🔍 Data Source Badges

Every data block displays one of three badges:
- **LIVE MCP**: Real data from connected MCP server
- **SEEDED**: Static data from `prisma/seed.ts`
- **SIMULATED**: Generated for demo (payments, some students)

## 🧪 Testing Strategy

### Unit Tests
- State machine transitions (`drop-state-machine.test.ts`)
- Tiered pricing calculations
- Join/leave validation
- Duplicate protection
- Idempotency key handling

### Integration Tests
- Full join → confirm → pickup flow
- Threshold failure → merge → rescue
- Item unavailability → substitution
- Concurrent joins (race conditions)

### Demo Mode Tests
- Clock injection for time travel
- Simulated student joins
- Failure scenario triggers

**Run tests:**
```bash
npm test                    # Watch mode
npm run test:ci            # CI mode
```

## 🎬 4-Minute Demo Script

### Setup (0:00-0:30)
1. Reset demo: `npm run demo:reset`
2. Open student view on mobile simulator
3. Open restaurant view in separate tab
4. Open admin dashboard in third tab

### Act 1: Happy Path (0:30-1:30)
1. **Student view**: Browse active drops
2. Show "Sunday Night Pizza Party" drop
3. Highlight tiered pricing: "2 more students to unlock ₹5 off"
4. Join drop, select items, see simulated payment
5. **Demo tools**: Simulate 3 more students joining
6. Watch threshold reach, pricing tier unlock
7. Fast-forward to cutoff → drop locks
8. Show pickup code generation

### Act 2: Threshold Failure (1:30-2:30)
1. **Student view**: "Late Night Chicken Cravings" drop
2. Show drop stuck at 7/10 students
3. **Demo tools**: Fast-forward to 10 minutes before cutoff
4. Watch "Drop Merge" offer appear
5. Show matching drop: "KFC Study Break"
6. Merge drops, recompute fair pricing
7. Combined drop reaches threshold

### Act 3: Fulfilment (2:30-3:30)
1. **Restaurant view**: Show incoming consolidated order
2. Display aggregated items: "12x Margherita, 8x Farmhouse..."
3. Mark "Preparing" → watch student view update
4. Mark "Ready" → students receive notification
5. **Student view**: Show pickup code
6. Simulate collection with code validation
7. Post-pickup survey: rating + "would order anyway?" question

### Act 4: Business Impact (3:30-4:00)
1. **Admin dashboard**: Show KPI metrics
   - Threshold success rate
   - On-time pickup rate
   - Repeat user rate
2. **Pilot Simulator**: Adjust sliders
   - Eligible users, conversion, repeat rate
   - Show incremental GOV and contribution
3. **Research page**: Show real pilot run structure (empty, ready for data)
4. Conclude: "One flawless journey, 10x expansion ready"

## 🔌 MCP Integration (Optional)

Campus Table can integrate with Swiggy's participant MCP server for live restaurant data.

**Implementation**:
- Adapter interface: `lib/mcp/adapter.ts`
- Mock implementation: `lib/mcp/mock.ts`
- Auto-fallback when MCP unavailable
- Request/response logging
- Latency tracking

**Configuration** (`.env`):
```
MCP_ENABLED=true
MCP_ENDPOINT=https://your-mcp-server.com
MCP_API_KEY=your-secret-key
```

**TODO**: Connect to actual participant MCP server provided by competition organizers.

## 🎯 Differentiating Features

1. **Tiered Group Pricing**: Transparent price drops as group grows
2. **Drop Merge**: Automatic rescue for near-miss drops
3. **Gap Templates**: Admin creates recurring drops for known patterns
4. **Pilot Simulator**: Interactive business case calculator
5. **Research Dashboard**: Real pilot data tracking (not prefilled)
6. **Post-Pickup Survey**: Cannibalisation measurement
7. **Demo Tools**: Complete time travel and scenario testing

## 🏆 Competition Compliance

- ✅ Prototype proves ONE end-to-end journey
- ✅ Business thinking visible (KPIs, simulator, research tools)
- ✅ Filmable in 4 minutes (demo script provided)
- ✅ Not an official Swiggy product (clear disclaimers)
- ✅ Simulated data labeled everywhere
- ✅ Deployable behind passcode gate
- ✅ Quality over feature count

## 📦 Deployment

### Vercel (Recommended)
```bash
vercel deploy
```

**Environment Variables** (set in Vercel dashboard):
- `DATABASE_URL`: Postgres connection string
- `DEMO_MODE`: `true`
- `DEMO_PASSCODE`: Your access code
- `MCP_ENABLED`: `false` (or `true` with credentials)

### Access Control
- Passcode gate on all routes
- `noindex` meta tag
- `robots.txt` disallow

## 🛠️ Utility Commands

```bash
npm run dev              # Start dev server
npm run build            # Production build
npm run start            # Start production server
npm test                 # Run tests (watch)
npm run test:ci          # Run tests (CI)
npm run db:push          # Push schema changes
npm run db:seed          # Seed demo data
npm run db:studio        # Prisma Studio GUI
npm run demo:reset       # Reset to clean state
```

## 📝 License

Concept prototype for educational purposes. Not for production use.

---

**Built for Swiggy Food for Thought 2.0**  
*Concept prototype • Simulated data where labeled*


## 📊 Features

### **Phase 1: Foundation** ✅
- ✅ Complete database schema with Prisma
- ✅ Drop state machine with 8 states
- ✅ Event sourcing for analytics
- ✅ Seed data (3 restaurants, 6 drops, 4 pickup points)
- ✅ 27 unit tests (100% passing)

### **Phase 2: Student Experience** ✅
- ✅ Browse active drops with filters
- ✅ Drop detail with real-time updates (5s polling)
- ✅ Join flow with cart and confirmation
- ✅ Leave drop functionality
- ✅ Tiered pricing visualization
- ✅ Progress indicators and countdown timers
- ✅ Pickup code generation
- ✅ Feedback submission

### **Phase 3: Restaurant Dashboard** ✅
- ✅ Multi-restaurant support
- ✅ Order aggregation by menu item
- ✅ Pickup code validation
- ✅ Fulfillment progress tracking
- ✅ Real-time order updates

### **Phase 4: Admin Tools** ✅
- ✅ KPI dashboard (joins, leaves, locks, fulfillments)
- ✅ Demo tools drawer
- ✅ Drop merge algorithm
- ✅ Event tracking and monitoring
- ✅ System statistics

### **Phase 5: Business Intelligence** ✅
- ✅ Analytics dashboard with charts
- ✅ GMV and revenue tracking
- ✅ Participation trends
- ✅ Restaurant performance metrics
- ✅ Interactive pilot simulator

### **Phase 6: Final Polish** ✅
- ✅ Judge mode for competition
- ✅ Home page with navigation
- ✅ Complete documentation
- ✅ Brand identity (Swiggy Squad)

---

## 🗄️ Database Schema (ERD)

```
┌─────────────┐
│   Campus    │
├─────────────┤
│ id          │──┐
│ name        │  │
│ location    │  │
└─────────────┘  │
                 │
┌────────────────┼──────────┐
│                │          │
▼                ▼          ▼
┌──────────┐  ┌────────────┐  ┌────────────┐
│ Pickup   │  │Restaurant  │  │   Drop     │
│ Point    │  ├────────────┤  ├────────────┤
├──────────┤  │ id         │◄─┤ id         │
│ id       │◄─│ name       │  │ name       │
│ name     │  │ cuisine    │  │ status     │──┐
│ capacity │  │ rating     │  │ threshold  │  │
└──────────┘  └────┬───────┘  │ capacity   │  │
                   │          │ cutoffAt   │  │
                   │          │ pickupAt   │  │
                   │          └────────────┘  │
                   │                          │
                   ▼                          ▼
              ┌──────────┐            ┌──────────────┐
              │MenuItem  │            │ Drop         │
              ├──────────┤            │ Membership   │
              │ id       │            ├──────────────┤
              │ name     │◄───────────┤ id           │
              │basePrice │            │studentAlias  │
              │ category │            │pickupCode    │
              │ dietary  │            │confirmed     │
              └──────────┘            │pickedUpAt    │
                                      └──────┬───────┘
                                             │
                                             ▼
                                      ┌──────────────┐
                                      │ OrderItem    │
                                      ├──────────────┤
                                      │ id           │
                                      │ quantity     │
                                      │ priceAtOrder │
                                      └──────────────┘

                              ┌──────────────┐
                              │ DropEvent    │
                              ├──────────────┤
                              │ id           │
                              │ type         │
                              │ payload      │
                              │ createdAt    │
                              └──────────────┘
                                (append-only log)
```

### Key Relationships
- **Campus** → **PickupPoint** (1:N)
- **Campus** → **Restaurant** (N:N via location)
- **Restaurant** → **MenuItem** (1:N)
- **Drop** → **DropMembership** (1:N)
- **DropMembership** → **OrderItem** (1:N)
- **Drop** → **DropEvent** (1:N, audit trail)

---

## 🔄 Drop Lifecycle (State Machine)

```
┌─────────┐
│  OPEN   │ ← Drop created, accepting joins
└────┬────┘
     │ (joins accumulate)
     ▼
┌──────────────────┐
│THRESHOLD_REACHED │ ← Minimum members met
└────┬─────────────┘
     │ (waiting for cutoff)
     ▼
┌───────────┐
│ CONFIRMED │ ← Cutoff reached, order locked
└─────┬─────┘
      │ (sent to restaurant)
      ▼
┌───────────┐
│ PREPARING │ ← Restaurant cooking
└─────┬─────┘
      │
      ▼
┌───────────┐
│   READY   │ ← Available for pickup
└─────┬─────┘
      │ (students collect)
      ▼
┌───────────┐
│ COMPLETED │ ← All orders picked up
└───────────┘

Alternative paths:
├─→ EXPIRED (threshold not met)
├─→ MERGED (combined with another drop)
└─→ CANCELLED (admin intervention)
```

### State Transition Rules

| From | To | Trigger | Validation |
|------|-------|---------|------------|
| OPEN | THRESHOLD_REACHED | Join | `currentCount >= threshold` |
| THRESHOLD_REACHED | CONFIRMED | Cutoff time | `now >= cutoffAt` |
| CONFIRMED | PREPARING | Restaurant accepts | Manual trigger |
| PREPARING | READY | Restaurant marks ready | Manual trigger |
| READY | COMPLETED | All picked up | `pickedUpCount == totalCount` |
| OPEN | EXPIRED | Cutoff passed | `now > cutoffAt && currentCount < threshold` |
| OPEN | MERGED | Admin merge | Drop similarity match |
| ANY | CANCELLED | Admin action | Manual override |

---

## 🎨 Design System

### Color Palette
```css
/* Primary - Swiggy Orange */
--primary-50:  #fff7ed;
--primary-600: #f97316;
--primary-700: #c2410c;

/* Secondary - Trust Blue */
--blue-500: #3b82f6;
--blue-600: #2563eb;

/* Status Colors */
--success: #10b981  /* Green - confirmed, ready */
--warning: #f59e0b  /* Amber - threshold reached */
--error: #ef4444    /* Red - cancelled, expired */
--info: #06b6d4     /* Cyan - preparing */
```

### Typography
```css
/* Headings */
h1: 2.25rem (36px), font-weight: 700
h2: 1.875rem (30px), font-weight: 600
h3: 1.5rem (24px), font-weight: 600

/* Body */
body: 1rem (16px), font-weight: 400
small: 0.875rem (14px)
```

### Component Library
- **Button**: Primary, Secondary, Outline, Ghost variants
- **Card**: Container with optional header/footer
- **Badge**: Status indicators (8 variants)
- **Input**: Text, Number, TextArea with validation
- **Loading**: Spinner, Skeleton placeholders
- **Empty State**: Illustrations for no data

---

## 📱 Responsive Design

### Breakpoints
```css
sm: 640px   /* Mobile landscape */
md: 768px   /* Tablet */
lg: 1024px  /* Desktop */
xl: 1280px  /* Large desktop */
```

### Mobile-First Approach
- Stack on mobile, grid on desktop
- Touch-friendly tap targets (44x44px minimum)
- Readable font sizes (16px+ on mobile)
- Optimized images and assets

---

## 🔐 Security Considerations

### Current Implementation (Demo)
- ⚠️ No authentication (all portals open)
- ⚠️ No authorization checks
- ⚠️ Simulated payments
- ✅ SQL injection prevention (Prisma ORM)
- ✅ XSS prevention (React auto-escaping)
- ✅ CSRF tokens (Next.js built-in)

### Production Requirements
- 🔒 JWT-based authentication
- 🔒 Role-based access control (Student, Restaurant, Admin)
- 🔒 Rate limiting on API routes
- 🔒 Input validation (Zod schemas)
- 🔒 Payment gateway integration
- 🔒 HTTPS only
- 🔒 Environment variable encryption

---

## 📈 Performance Optimization

### Current Optimizations
- ✅ Server Components for static content
- ✅ Client Components only where needed
- ✅ Image optimization (Next.js Image)
- ✅ Code splitting (automatic)
- ✅ Database connection pooling
- ✅ Prisma query optimization

### Future Improvements
- 🔄 Redis caching for drops
- 🔄 CDN for static assets
- 🔄 Database indexing on common queries
- 🔄 Websockets for real-time updates
- 🔄 Service worker for offline support

---

## 🧪 Testing

### Unit Tests (27 tests)
```bash
npm run test        # Watch mode
npm run test:ci     # CI mode
```

**Coverage:**
- ✅ State machine transitions
- ✅ Pricing calculations
- ✅ Join/leave validation
- ✅ Idempotency checks
- ✅ Edge cases

### Integration Testing (Manual)
- ✅ Full user flows
- ✅ API endpoint testing
- ✅ Database operations
- ✅ State transitions

### Test Structure
```
__tests__/
├── drop-state-machine.test.ts  # Core logic
├── join-flow.test.ts            # Student journey
└── pricing.test.ts              # Tiered pricing
```

---

## 🚀 Deployment

### Vercel (Recommended)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel deploy --prod
```

### Environment Variables
```env
# Required
DATABASE_URL=postgresql://...
NODE_ENV=production

# Optional
DEMO_MODE=false
MCP_ENABLED=false
ANALYTICS_ID=your-analytics-id
```

### Build Configuration
```json
{
  "buildCommand": "npm run build",
  "outputDirectory": ".next",
  "installCommand": "npm install",
  "framework": "nextjs"
}
```

---

## 🛠️ Development

### Recommended VS Code Extensions
- ESLint
- Prettier
- Prisma
- Tailwind CSS IntelliSense
- TypeScript + JavaScript
- GitLens

### Code Style
```bash
# Lint
npm run lint

# Format (if Prettier configured)
npm run format
```

### Database Development
```bash
# Prisma Studio (GUI)
npm run db:studio

# Reset database
npm run db:push --force-reset

# Generate Prisma Client
npx prisma generate
```

---

## 📚 Additional Resources

- **Documentation**: See `/docs` folder
- **Demo Guide**: [DEMO_GUIDE.md](./DEMO_GUIDE.md)
- **Project Progress**: [PROJECT_PROGRESS.md](./PROJECT_PROGRESS.md)
- **API Docs**: [API.md](./API.md) (if created)

---

## 🤝 Contributing

This is a competition prototype. For production development:

1. Fork the repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open Pull Request

---

## 📄 License

This project is a concept prototype for educational purposes.  
**Not for production use without proper security implementation.**

---

## 🏆 Competition Info

**Event**: Swiggy Food for Thought 2.0  
**Category**: Campus Innovation  
**Team**: [Your Team Name]  
**Date**: December 2026

---

## 👥 Team

- **Developer**: [Your Name]
- **Designer**: [Designer Name]
- **Business**: [Business Lead]

---

## 📧 Contact

For questions or feedback:
- **Email**: your.email@example.com
- **GitHub**: [@yourusername](https://github.com/yourusername)

---

## 🙏 Acknowledgments

- Swiggy for the competition opportunity
- Next.js team for the amazing framework
- Prisma team for the excellent ORM
- Open source community

---

**Built with ❤️ for Swiggy Food for Thought 2.0**

*Swiggy Squad - Your campus food squad • Order together, save more*
