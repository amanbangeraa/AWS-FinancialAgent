# 🔌 Backend Integration Guide

## Overview

This guide will help you connect your React frontend to the AWS Lambda backend APIs. The frontend is **already configured** to use the backend - you just need to provide your API Gateway URL!

---

## 📋 Prerequisites

Before integrating:

1. ✅ **Backend Deployed** - Lambda functions deployed to AWS
2. ✅ **API Gateway Created** - REST API with endpoints configured
3. ✅ **DynamoDB Tables** - Tables created with test data
4. ✅ **Test Data Seeded** - Use `seed_test_data.sh` if needed

---

## 🚀 Quick Start (2 Minutes)

### Step 1: Get Your API Gateway URL

Find your API Gateway invoke URL:

```bash
# Option 1: Check AWS Console
# Go to API Gateway → Your API → Stages → prod → Invoke URL

# Option 2: Use AWS CLI
aws apigateway get-rest-apis --region us-east-1

# Look for output like:
# https://abc123xyz.execute-api.us-east-1.amazonaws.com/prod
```

### Step 2: Create `.env` File

```bash
cd /home/atharvbangera/aws/financial-agent/aws-frontend
cp .env.example .env
```

### Step 3: Edit `.env` File

```bash
nano .env
# Or use your preferred editor
```

**Add your API Gateway URL:**

```env
VITE_API_ENDPOINT=https://YOUR_API_ID.execute-api.us-east-1.amazonaws.com/prod
VITE_AWS_REGION=us-east-1
```

**Example:**
```env
VITE_API_ENDPOINT=https://abc123xyz.execute-api.us-east-1.amazonaws.com/prod
VITE_AWS_REGION=us-east-1
```

### Step 4: Restart Dev Server

```bash
# Stop current server (Ctrl+C)
npm run dev
```

**That's it! Your frontend is now connected to the backend! 🎉**

---

## 🎯 API Endpoints Expected

Your API Gateway should have these endpoints:

### 1. **POST /financial-agent/query** (Orchestrator)
- **Lambda:** `orchestrator.py`
- **Purpose:** AI chat queries via Bedrock Agent
- **Request:**
  ```json
  {
    "userId": "user123",
    "query": "What are my largest expenses this month?"
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "userId": "user123",
    "response": "Your largest expenses this month...",
    "timestamp": "2025-10-19T10:30:00Z"
  }
  ```

### 2. **GET /transactions?userId={id}&days={n}** (Transactions API)
- **Lambda:** `api_transactions.py`
- **Purpose:** Fetch user transactions
- **Query Params:**
  - `userId` (required): User identifier
  - `days` (optional): Days to look back (default 30)
- **Response:**
  ```json
  {
    "items": [
      {
        "userId": "user123",
        "timestamp": "2025-10-15T14:30:00Z",
        "amount": 42.50,
        "merchant": "Starbucks",
        "merchantCategory": "Food & Dining",
        "description": "Coffee"
      }
    ],
    "count": 150,
    "userId": "user123",
    "days": 30
  }
  ```

### 3. **GET /bills?userId={id}** (Bills API)
- **Lambda:** `api_bills.py`
- **Purpose:** Fetch user bills
- **Query Params:**
  - `userId` (required)
- **Response:**
  ```json
  {
    "items": [
      {
        "userId": "user123",
        "billId": "bill-001",
        "billName": "Netflix",
        "amount": 15.99,
        "dueDate": "2025-10-25",
        "status": "pending"
      }
    ],
    "count": 5,
    "userId": "user123"
  }
  ```

### 4. **GET /alerts?userId={id}** (Alerts API)
- **Lambda:** `api_alerts.py`
- **Purpose:** Fetch anomaly alerts
- **Query Params:**
  - `userId` (required)
- **Response:**
  ```json
  {
    "items": [
      {
        "userId": "user123",
        "alertId": "anomaly-001",
        "type": "spending_anomaly",
        "severity": "high",
        "category": "Shopping",
        "merchant": "Amazon",
        "amount": 450.00,
        "timestamp": "2025-10-18T09:15:00Z",
        "description": "Unusual transaction detected: $450.00 at Amazon",
        "status": "active"
      }
    ],
    "count": 3,
    "userId": "user123"
  }
  ```

---

## 🔧 How It Works

### Frontend Architecture

```
User Action
    ↓
React Component
    ↓
Custom Hook (useSpendingData, useBills, etc.)
    ↓
React Query (caching, retries)
    ↓
API Client (src/aws/client.ts)
    ↓
Lambda Function (via API Gateway)
    ↓
DynamoDB / Bedrock
```

### API Client (`src/aws/client.ts`)

```typescript
const API_BASE = import.meta.env.VITE_API_ENDPOINT || ''

export async function fetchTransactions(userId: string, days = 30) {
  const url = `${API_BASE}/transactions?userId=${userId}&days=${days}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}
```

### Custom Hooks (`src/hooks/useFinancialData.ts`)

```typescript
export function useSpendingData(userId: string, days: number = 30) {
  return useQuery({
    queryKey: queryKeys.spending(userId, days),
    queryFn: async () => {
      // USE_MOCK_DATA controls mock vs real API
      if (USE_MOCK_DATA) {
        return mockSpendingData(days);
      }
      
      // Real API call
      const response = await fetchTransactions(userId, days);
      return processSpendingData(response.items);
    },
    enabled: !!userId,
  });
}
```

---

## 🎛️ Mock Data Toggle

**Current State:** Mock data is **ENABLED** by default.

To switch between mock and real data:

### Option 1: Environment Variable (Recommended)

```bash
# In your .env file
VITE_USE_MOCK_DATA=false  # Use real backend
VITE_USE_MOCK_DATA=true   # Use mock data (default)
```

Then restart dev server.

### Option 2: Code Toggle

Edit `src/hooks/useFinancialData.ts`:

```typescript
// Line 8
const USE_MOCK_DATA = false; // Change to false for real API
```

**Why keep mock data?**
- ✅ Development without backend
- ✅ Faster testing
- ✅ Demo purposes
- ✅ Offline development

---

## 🔍 Testing Your Integration

### Step 1: Check Environment Variable

```bash
# In browser console (after starting dev server)
console.log(import.meta.env.VITE_API_ENDPOINT)
// Should print: https://abc123xyz.execute-api.us-east-1.amazonaws.com/prod
```

### Step 2: Test API Connectivity

Open browser DevTools → Network tab → Filter: XHR

You should see requests to:
- `/transactions?userId=user123&days=30`
- `/bills?userId=user123`
- `/alerts?userId=user123`

### Step 3: Check React Query DevTools

1. Look for React Query icon in bottom-left
2. Click to expand
3. See queries:
   - `spending-user123-30`
   - `bills-user123`
   - `anomalies-user123`
4. Check status: `success` (green) or `error` (red)

### Step 4: Test Each Feature

**Spending Chart:**
- Should load real transaction data
- Auto-refresh every 30s
- Click refresh button manually

**Bill Timeline:**
- Should show real bills from DynamoDB
- Mark bill as paid → Should update backend (if mutation API exists)

**Anomaly Alerts:**
- Should show real anomaly detections
- Dismiss alert → Should update backend (if mutation API exists)

**AI Chat:**
- Type query: "What are my recent transactions?"
- Should invoke orchestrator Lambda
- Response from Bedrock Agent

---

## 🐛 Troubleshooting

### Problem: "Network Error" in Console

**Symptoms:**
- Requests fail with CORS errors
- Network tab shows 0ms request time
- Console: "blocked by CORS policy"

**Solution 1: Check CORS Headers**

Your Lambda functions should return:
```python
CORS_HEADERS = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',  # Or specific origin
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
}
```

**Solution 2: Enable CORS in API Gateway**

```bash
# In API Gateway Console:
# 1. Select your API
# 2. Actions → Enable CORS
# 3. Deploy API to 'prod' stage
```

**Solution 3: Handle OPTIONS Requests**

```python
# In lambda_handler
if event.get('httpMethod') == 'OPTIONS':
    return {
        'statusCode': 200,
        'headers': CORS_HEADERS,
        'body': ''
    }
```

---

### Problem: "404 Not Found"

**Symptoms:**
- API returns 404
- Correct URL in .env

**Solutions:**

**1. Check API Gateway Routes:**
```bash
aws apigateway get-resources --rest-api-id YOUR_API_ID --region us-east-1
```

Verify paths:
- `/financial-agent/query`
- `/transactions`
- `/bills`
- `/alerts`

**2. Check Deployment Stage:**
```bash
# API Gateway Console → Stages → prod
# Ensure latest deployment is active
```

**3. Verify Lambda Integration:**
```bash
# Test Lambda directly
aws lambda invoke \
  --function-name api_transactions \
  --payload '{"queryStringParameters":{"userId":"user123","days":"30"}}' \
  response.json

cat response.json
```

---

### Problem: "Missing userId parameter"

**Symptoms:**
- API returns 400 Bad Request
- Error: "Missing required query param: userId"

**Solution:**

Check `userId` in your test:
```typescript
// In components, verify userId is passed
const userId = 'user123'; // Or from auth context
const { data } = useSpendingData(userId, 30);
```

**Temporary Fix (Hardcode):**
```typescript
// src/hooks/useFinancialData.ts
const TEST_USER_ID = 'user123';

export function useSpendingData(userId: string = TEST_USER_ID, days: number = 30) {
  // Use TEST_USER_ID if userId is empty
  const effectiveUserId = userId || TEST_USER_ID;
  // ...
}
```

---

### Problem: "No data showing"

**Symptoms:**
- API returns 200 OK
- `items: []` (empty array)
- Count: 0

**Solutions:**

**1. Check DynamoDB Data:**
```bash
aws dynamodb scan \
  --table-name FinancialAgent_Transactions \
  --limit 5 \
  --region us-east-1
```

**2. Seed Test Data:**
```bash
cd /home/atharvbangera/aws/financial-agent
./seed_test_data.sh
```

**3. Check userId Format:**
- DynamoDB userId: `user123`
- Frontend userId: `user123`
- They must match exactly!

**4. Check Date Range:**
```typescript
// Transactions API filters by date
// If all transactions are older than 30 days, increase days:
const { data } = useSpendingData(userId, 90); // Try 90 days
```

---

### Problem: "Internal Server Error (500)"

**Symptoms:**
- API returns 500
- Lambda shows errors in CloudWatch

**Solutions:**

**1. Check Lambda Logs:**
```bash
aws logs tail /aws/lambda/api_transactions --follow --region us-east-1
```

**2. Common Lambda Errors:**

**Missing Environment Variables:**
```python
# In Lambda Configuration → Environment Variables
DYNAMODB_REGION=us-east-1
DYNAMODB_TRANSACTIONS_TABLE=FinancialAgent_Transactions
```

**DynamoDB Permissions:**
```json
// Lambda IAM Role needs:
{
  "Effect": "Allow",
  "Action": [
    "dynamodb:Query",
    "dynamodb:Scan",
    "dynamodb:GetItem"
  ],
  "Resource": "arn:aws:dynamodb:us-east-1:*:table/FinancialAgent_*"
}
```

**3. Test Lambda Directly:**
```bash
# Test without API Gateway
aws lambda invoke \
  --function-name api_transactions \
  --payload '{"queryStringParameters":{"userId":"user123"}}' \
  --log-type Tail \
  output.json

# Check output
cat output.json

# Check logs (base64 encoded in response)
```

---

### Problem: React Query always shows "loading"

**Symptoms:**
- Components stuck in loading state
- Skeleton screens never disappear

**Solutions:**

**1. Check Query Configuration:**
```typescript
// src/lib/queryClient.ts
staleTime: 15000,        // 15 seconds (not too high)
refetchInterval: 30000,  // 30 seconds (reasonable)
```

**2. Check Network Tab:**
- Is request completing?
- What status code?
- What response body?

**3. Add Debug Logging:**
```typescript
export function useSpendingData(userId: string, days: number = 30) {
  const query = useQuery({
    queryKey: queryKeys.spending(userId, days),
    queryFn: async () => {
      console.log('Fetching spending data...', { userId, days });
      const data = await fetchTransactions(userId, days);
      console.log('Received data:', data);
      return processSpendingData(data.items);
    },
  });
  
  console.log('Query state:', query);
  return query;
}
```

---

## 🎯 Data Processing

### Transaction Data Processing

The frontend expects specific data structures. Here's how raw DynamoDB data is transformed:

**DynamoDB Item:**
```json
{
  "userId": "user123",
  "timestamp": "2025-10-15T14:30:00Z",
  "amount": 42.50,
  "merchant": "Starbucks",
  "merchantCategory": "Food & Dining",
  "description": "Coffee"
}
```

**Processed for Spending Chart:**
```typescript
interface SpendingDataPoint {
  date: string;           // "Oct 15"
  amount: number;         // 42.50
  category: string;       // "Food & Dining"
  count: number;          // Transactions that day
}

// Grouped by date
[
  { date: "Oct 15", amount: 125.50, category: "Food & Dining", count: 3 },
  { date: "Oct 16", amount: 89.20, category: "Shopping", count: 2 },
  // ...
]
```

**Processing Function:**
```typescript
function processSpendingData(items: any[]) {
  const grouped = new Map<string, number>();
  
  items.forEach(item => {
    const date = format(new Date(item.timestamp), 'MMM dd');
    const current = grouped.get(date) || 0;
    grouped.set(date, current + item.amount);
  });
  
  return Array.from(grouped.entries()).map(([date, amount]) => ({
    date,
    amount: Math.round(amount * 100) / 100,
  }));
}
```

---

### Bills Data Processing

**DynamoDB Item:**
```json
{
  "userId": "user123",
  "billId": "bill-001",
  "billName": "Netflix",
  "amount": 15.99,
  "dueDate": "2025-10-25",
  "status": "pending"
}
```

**Frontend Expected:**
```typescript
interface Bill {
  id: string;           // billId
  name: string;         // billName
  amount: number;       // amount
  dueDate: string;      // dueDate (ISO string)
  status: 'pending' | 'paid';
  urgency: 'high' | 'medium' | 'low';  // Calculated
}
```

**Processing:**
```typescript
function processBills(items: any[]) {
  return items.map(item => {
    const dueDate = new Date(item.dueDate);
    const today = new Date();
    const daysUntilDue = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    let urgency: 'high' | 'medium' | 'low' = 'low';
    if (daysUntilDue <= 2) urgency = 'high';
    else if (daysUntilDue <= 7) urgency = 'medium';
    
    return {
      id: item.billId,
      name: item.billName,
      amount: item.amount,
      dueDate: item.dueDate,
      status: item.status,
      urgency,
    };
  });
}
```

---

### Anomaly Data Processing

**DynamoDB Item:**
```json
{
  "userId": "user123",
  "alertId": "anomaly-001",
  "type": "spending_anomaly",
  "severity": "high",
  "category": "Shopping",
  "merchant": "Amazon",
  "amount": 450.00,
  "timestamp": "2025-10-18T09:15:00Z",
  "description": "Unusual transaction detected: $450.00 at Amazon",
  "status": "active"
}
```

**Frontend Expected:**
```typescript
interface Anomaly {
  id: string;
  merchant: string;
  amount: number;
  category: string;
  severity: 'high' | 'medium' | 'low';
  timestamp: string;
  description: string;
}
```

No processing needed - structure matches!

---

## 🔐 Authentication (Future)

**Current:** Hardcoded `userId = "user123"`

**Phase 3 will add AWS Cognito:**

```typescript
// src/hooks/useAuth.ts
export function useAuth() {
  const [user, setUser] = useState(null);
  
  useEffect(() => {
    // Check Cognito session
    Auth.currentAuthenticatedUser()
      .then(user => setUser(user))
      .catch(() => setUser(null));
  }, []);
  
  return { user, userId: user?.username };
}

// In components
const { userId } = useAuth();
const { data } = useSpendingData(userId, 30);
```

---

## 🚀 Production Checklist

Before going to production:

### Backend
- [ ] API Gateway deployed to `prod` stage
- [ ] Lambda functions tested individually
- [ ] DynamoDB tables have proper indexes
- [ ] CloudWatch logs enabled
- [ ] IAM roles have least privilege
- [ ] CORS properly configured
- [ ] API Gateway has throttling enabled
- [ ] Test data seeded or real data available

### Frontend
- [ ] `.env.production` file created
- [ ] `VITE_API_ENDPOINT` points to production API
- [ ] `VITE_USE_MOCK_DATA=false`
- [ ] Build tested: `npm run build`
- [ ] Production build tested: `npm run preview`
- [ ] Error boundaries in place
- [ ] React Query DevTools removed from production

### Testing
- [ ] All API endpoints return 200 OK
- [ ] CORS works from production domain
- [ ] Data loads correctly
- [ ] Mutations work (if implemented)
- [ ] Error states display properly
- [ ] Loading states work
- [ ] Toast notifications appear

---

## 📊 Monitoring

### Frontend Monitoring

**React Query DevTools:**
```typescript
// Visible in development
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'

<QueryClientProvider client={queryClient}>
  <App />
  {import.meta.env.DEV && <ReactQueryDevtools />}
</QueryClientProvider>
```

**Browser Console:**
```javascript
// Check query cache
window.__REACT_QUERY_CACHE__ = queryClient.getQueryCache()
console.log(window.__REACT_QUERY_CACHE__.getAll())

// Force refetch
queryClient.invalidateQueries({ queryKey: ['spending'] })
```

### Backend Monitoring

**CloudWatch Logs:**
```bash
# Tail all Lambda logs
aws logs tail /aws/lambda/api_transactions --follow
aws logs tail /aws/lambda/api_bills --follow
aws logs tail /aws/lambda/api_alerts --follow
aws logs tail /aws/lambda/orchestrator --follow
```

**API Gateway Metrics:**
- Count
- Latency
- 4XX Errors
- 5XX Errors

---

## 🎓 Next Steps

### Option 1: Test Current Setup
```bash
# 1. Ensure backend is deployed
# 2. Create .env with your API URL
# 3. Toggle USE_MOCK_DATA to false
# 4. Restart dev server
# 5. Test all features
```

### Option 2: Continue to Phase 3
- AWS Cognito authentication
- User management
- Session handling
- Protected routes

### Option 3: Enhance Current Features
- Add mutation endpoints (mark bill paid, dismiss alert)
- Add data export (CSV, PDF)
- Add search/filter functionality
- Add date range pickers

---

## 📞 Need Help?

**Common Issues:**
1. **CORS errors** → Check Lambda CORS headers + API Gateway CORS
2. **404 errors** → Verify API Gateway routes + Lambda integration
3. **500 errors** → Check CloudWatch logs + Lambda permissions
4. **No data** → Seed test data + verify userId format
5. **Stuck loading** → Check network tab + React Query DevTools

**Resources:**
- `DEPLOYMENT.md` - Backend deployment guide
- `TESTING.md` - Testing strategies
- `aws-frontend/README.md` - Frontend setup
- AWS Console → API Gateway → Your API → Test

---

**You're almost there! Just add your API URL to `.env` and you're live! 🎉**
