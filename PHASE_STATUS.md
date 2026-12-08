# Swiggy Squad - Hardening & MCP Integration Status

**Date:** December 7, 2026  
**Goal:** Fix, harden and connect existing prototype for competition submission

---

## ✅ PHASE 1: MCP Adapter - COMPLETED

### Created Files:
- `lib/mcp/client.ts` - Thin server-side MCP adapter with:
  - Configuration from environment variables (MCP_ENABLED, MCP_ENDPOINT, MCP_API_KEY, MCP_TIMEOUT)
  - Request timeout using AbortController (default 5s)
  - Typed result with source indicator ('LIVE_MCP' | 'SEEDED' | 'SIMULATED')
  - Request/response/latency logging to Event table and in-memory ring buffer
  - Automatic fallback to seeded data on disable/timeout/error
  - Health check endpoint

- `lib/mcp/tools.ts` - Placeholder MCP functions with TODO comments:
  - `getRestaurantsForCampus()` - TODO: replace with official tool name
  - `getMenuForRestaurant()` - TODO: replace with official tool name
  - `getRestaurantById()` - TODO: replace with official tool name
  - `checkItemAvailability()` - TODO: replace with official tool name
  - `submitBulkOrder()` - TODO: replace with official tool name
  - All functions return MCPResult with source indicator
  - All functions use seeded Prisma data as fallback

- `__tests__/mcp-client.test.ts` - 14 passing tests:
  - ✅ Config loading
  - ✅ MCP disabled returns seeded data
  - ✅ Successful MCP request
  - ✅ Timeout handling with fallback
  - ✅ HTTP error fallback
  - ✅ Network error fallback
  - ✅ Health check

### Updated Files:
- `lib/types.ts` - Changed `DataSourceBadge` to `DataSource` for consistency
- `components/ui/Badge.tsx` - Updated to use `DataSource` type, fixed variant matching
- `components/student/TieredPricingDisplay.tsx` - Updated imports for `DataSource`
- `app/api/drops/route.ts` - Integrated MCP data source check, returns source in response

### Notes:
- **NO FAKE MCP TOOL NAMES:** All tool names clearly marked as PLACEHOLDER
- **NO "LIVE MCP" BADGE:** Will only show LIVE_MCP when actual MCP call succeeds
- `.env.example` already has MCP variables (MCP_ENABLED, MCP_ENDPOINT, MCP_API_KEY)
- Logs MCP calls to Event table for admin view

---

## ✅ PHASE 2: Bug Fixes and Cleanup - COMPLETED

### Completed:
1. ✅ Fixed `app/api/research/analytics/route.ts`:
   - Changed incorrect status names ('ACTIVE', 'LOCKED', 'FULFILLED', 'READY_FOR_PICKUP')
   - To correct Prisma enum values ('OPEN', 'CONFIRMED', 'PREPARING', 'READY', 'COMPLETED')
   - Added comment defining "success" statuses explicitly
   - Fixed Event model reference (was `prisma.dropEvent`, now `prisma.event`)
   - Fixed timestamp field (was `createdAt`, now `timestamp`)
   - Fixed event types (was 'JOINED'/'LEFT', now 'joined'/'left')

2. ✅ Added simulation label to Research Dashboard:
   - Header warning: "⚠️ Note: This dashboard shows SIMULATED/SEEDED demo data - not real survey results"
   - Updated insight card: "Demand Consolidation (Illustrative)" with "to be validated by campus research"
   - Removed unsupported claims "50-75% fee reduction"

3. ✅ README badge check:
   - Badge already correct: "27 passing" tests (now 41 with MCP tests)

4. ✅ Fixed all admin API routes:
   - `app/api/admin/demo-tools/route.ts` - Updated all status names, event model, membership model, added pickupDeadline field
   - `app/api/admin/kpis/route.ts` - Updated event model, status names, added type annotations
   - `app/api/admin/stats/route.ts` - Updated event model, status name 'ACTIVE' → 'OPEN'

5. ✅ Fixed all restaurant API routes:
   - `app/api/restaurant/drops/route.ts` - Updated status names to CONFIRMED, PREPARING, READY
   - `app/api/restaurant/validate-pickup/route.ts` - Updated membership model, status names, field names (pickedUpAt → collected)

6. ✅ Fixed MCP type compatibility:
   - Updated Restaurant and MenuItem interfaces to handle null values from Prisma

**TypeScript Status:** ✅ 0 errors (was 34)
**Test Status:** ✅ 41/41 passing (27 original + 14 MCP tests)

---

## ✅ PHASE 3: Edge Cases - COMPLETED

### Implemented:
1. ✅ **Threshold Not Met at Cutoff** → EXPIRED + Refund
   - `app/api/drops/process-expired/route.ts` - Cron endpoint processes expired drops
   - `lib/refund.ts` - Refund simulation module with 4 refund types
   - `components/student/ExpiredDropMessage.tsx` - UI shows clear message + "Order Individually" option
   - Atomic transaction: mark EXPIRED, issue refunds, log events
   - 5 tests covering expiry logic and refund simulation

2. ✅ **Item Out of Stock** → Replacement Flow with Consent
   - `app/api/restaurant/items/[itemId]/availability/route.ts` - Restaurant marks items unavailable
   - `app/api/drops/[id]/substitute-item/route.ts` - Student chooses substitute or removal
   - `components/student/ItemUnavailableModal.tsx` - Interactive modal with alternatives
   - Support cases created automatically for affected orders
   - Student must consent - no auto-substitution
   - Refund issued if student chooses removal

3. ✅ **Join After Cutoff** → Server-Side Rejection
   - Already implemented in state machine (`canJoin()` checks cutoff)
   - Uses `getClock()` for consistent server-side time
   - Works with time travel in demo mode
   - 2 tests verify rejection after cutoff, allowance before

4. ✅ **Duplicate Join** → Blocked
   - Already implemented with Prisma unique constraint
   - Application-level check in transaction
   - Idempotency key prevents double charges
   - Clear error: "You have already joined this drop"

5. ✅ **Capacity Exceeded** → Transaction-Safe Blocking
   - Already implemented in state machine
   - Transaction ensures atomic count increment
   - 2 tests verify rejection at capacity, allowance below

6. ✅ **Wrong Pickup Code** → Validation + Logging
   - Already implemented in `/api/restaurant/validate-pickup`
   - Validates: correct code, correct restaurant, not collected, right status
   - Returns 404 for invalid codes
   - Logged to Event table

7. ✅ **Leave After Confirmation** → Rejected
   - Already implemented in state machine (`canLeave()`)
   - Rejects if CONFIRMED, PREPARING, or READY
   - 2 tests verify rejection/allowance

8. ✅ **Terminal States** → No Transitions
   - State machine protects COMPLETED, EXPIRED, MERGED, CANCELLED
   - 4 tests verify each terminal state

9. ✅ **Pickup Deadline Expiry** → Auto-EXPIRED
   - State machine marks READY drops as EXPIRED after deadline
   - 2 tests verify expiry logic

**Result:** All 9 edge cases handled with comprehensive testing

**New Tests:** 21 edge case tests (all passing)  
**Total Tests:** 62/62 passing ✅  
**TypeScript:** 0 errors ✅

---

## 📋 PHASE 4: Invite Link and Live Progress - NOT STARTED

Requirements:
1. Shareable private join link per drop (random token, no PII)
2. Live participant count and threshold progress on drop page
3. 5s polling reuse
4. Test that link exposes no personal data

**Prerequisites:** Need working API routes

---

## 📋 PHASE 5: Configurable Pricing and Pilot Model - NOT STARTED

Requirements:
1. Separate savings types in `lib/pricing.ts`: (a) shared delivery-fee savings, (b) restaurant/Swiggy-funded discount
2. Add `discountFundedBy` field: 'restaurant' | 'swiggy' | 'none'
3. Upgrade `PilotSimulator` with Low/Base/High scenarios
4. Editable inputs: eligible users, awareness rate, trial conversion, orders/user/month, AOV, costs, cannibalisation
5. Outputs: incremental orders, GOV, net revenue, contribution per order, monthly contribution
6. Mark all defaults "PLACEHOLDER - replace with survey data"
7. Jest tests for formulas

---

## 📋 PHASE 6: Event Instrumentation - NOT STARTED

Requirements:
1. Log events: drop_viewed, join_started, join_completed, join_abandoned (with step), time_to_complete
2. Use existing Event model, aliased users only
3. Add admin view/API endpoint for conversion funnel summary
4. No new pages - add to existing admin dashboard

---

## 📋 PHASE 7: Demo Readiness - NOT STARTED

Requirements:
1. Verify/create `scripts/reset-demo.ts`, add npm script `demo:reset`
2. Check mobile layout of student pages
3. Add loading, empty, error states where missing
4. Update Judge Mode walkthrough for 3-4 min sequence
5. Verify DEMO_MODE and DEMO_PASSCODE gate the app
6. Verify robots.txt blocks indexing

---

## 🚧 Blockers

### None! ✅
All TypeScript errors fixed. Ready to proceed with remaining phases.

---

## 📝 TODO for Real MCP Integration

When competition organizers provide official MCP documentation:

1. **Replace tool names in `lib/mcp/tools.ts`:**
   - Current: 'campus.getRestaurants', 'restaurant.getMenu', etc.
   - Update: Use official Swiggy MCP tool names

2. **Update parameter schemas:**
   - Current: Generic `{ campusId, restaurantId, ... }`
   - Update: Match official MCP parameter structure

3. **Update response parsing:**
   - Current: Assumes `result.data || result`
   - Update: Parse according to official MCP response schema

4. **Update health check endpoint:**
   - Current: Generic `/health` endpoint
   - Update: Use official MCP health check if provided

5. **Test with real MCP credentials:**
   - Set MCP_ENABLED=true
   - Add MCP_ENDPOINT and MCP_API_KEY from competition materials
   - Verify "LIVE_MCP" badge appears in UI
   - Check latency and error handling

---

## 🧪 Test Status

**All Tests:** 62/62 passing ✅
- **Original Tests:** 27/27 passing ✅
- **MCP Tests:** 14/14 passing ✅
- **Edge Case Tests:** 21/21 passing ✅

**TypeScript:** 0 errors ✅

**Commands:**
```bash
npm run test:ci                    # Run all tests
npm run test:ci mcp-client.test   # Run MCP tests only
npm run test:ci edge-cases.test   # Run edge case tests only
npx tsc --noEmit                  # Check TypeScript
```

---

## 📦 Files Created This Session

```
lib/mcp/
├── client.ts           # MCP adapter (183 lines)
└── tools.ts            # MCP tool placeholders (225 lines)

__tests__/
└── mcp-client.test.ts  # 14 test cases (200 lines)
```

---

## 🔍 Next Steps (Priority Order)

1. **Fix TypeScript errors** (30-45 min)
   - Systematic find-replace for status names
   - Systematic find-replace for model names
   - Fix implicit any types
   - Run `npx tsc --noEmit` until clean

2. **Run full test suite** (5 min)
   - Ensure existing 27 tests still pass
   - Fix any broken tests

3. **Phase 3: Edge cases** (2-3 hours)
   - Review state machine
   - Implement edge case handling
   - Add tests

4. **Phase 4: Invite links** (1 hour)
   - Generate secure tokens
   - Add polling for live updates

5. **Phase 5: Pricing model** (2 hours)
   - Restructure pricing.ts
   - Build pilot simulator
   - Add financial formulas

6. **Phase 6: Events** (1 hour)
   - Add event logging
   - Build conversion funnel view

7. **Phase 7: Demo polish** (2 hours)
   - Mobile layout check
   - Judge mode update
   - Demo reset script

**Total remaining:** ~10-12 hours of focused work

---

## ✅ What's Working Now

- ✅ MCP adapter infrastructure complete with fallback
- ✅ MCP tests passing (14/14)
- ✅ All original tests passing (27/27)
- ✅ **All edge case tests passing (21/21)**
- ✅ **TypeScript compilation clean (0 errors)**
- ✅ Data source badges ready for UI
- ✅ Research dashboard properly labeled as simulated
- ✅ All API routes using correct status names
- ✅ All API routes using correct model names (event, membership)
- ✅ Analytics API using correct status names and event model
- ✅ **Threshold not met → EXPIRED + refund flow**
- ✅ **Item unavailability → replacement consent flow**
- ✅ **Join/leave validation comprehensive**
- ✅ **Pickup code validation + logging**
- ✅ **Terminal state protection**

## 📋 What's Ready for Next Phases

- ✅ Clean TypeScript compilation
- ✅ All existing tests passing
- ✅ MCP infrastructure ready
- ✅ **Edge cases handled with tests**
- ⏭️ Ready for Phase 4: Invite links  
- ⏭️ Ready for Phase 5: Pricing model
- ⏭️ Ready for Phase 6: Event instrumentation
- ⏭️ Ready for Phase 7: Demo polish
