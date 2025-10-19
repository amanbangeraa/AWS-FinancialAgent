# 🔌 Backend Integration - Quick Setup

## Step 1: Get Your API Gateway URL

```bash
# Find your API Gateway URL
aws apigateway get-rest-apis --region us-east-1

# Output will show:
# https://YOUR_API_ID.execute-api.us-east-1.amazonaws.com/prod
```

## Step 2: Create `.env` File

```bash
cd aws-frontend
cp .env.example .env
```

## Step 3: Edit `.env`

Add your API Gateway URL:

```env
VITE_API_ENDPOINT=https://YOUR_API_ID.execute-api.us-east-1.amazonaws.com/prod
VITE_AWS_REGION=us-east-1
VITE_USE_MOCK_DATA=false
```

## Step 4: Restart Dev Server

```bash
npm run dev
```

## ✅ That's It!

Your frontend will now:
- ✅ Fetch real transactions from DynamoDB
- ✅ Show real bills
- ✅ Display real anomaly alerts
- ✅ Connect AI chat to Bedrock Agent

## 🎛️ Toggle Mock Data

To switch back to mock data for development:

```env
VITE_USE_MOCK_DATA=true
```

Or remove the line completely (defaults to `true`).

## 🔍 Verify Connection

1. Open browser DevTools → Network tab
2. Filter by "XHR"
3. Look for requests to:
   - `/transactions`
   - `/bills`
   - `/alerts`
   - `/financial-agent/query`

## 📞 Troubleshooting

### CORS Errors?
- Check Lambda functions have CORS headers
- Enable CORS in API Gateway
- Redeploy API to `prod` stage

### No Data?
- Seed test data: `./seed_test_data.sh`
- Check userId matches: default is `user123`

### 500 Errors?
- Check Lambda logs: `aws logs tail /aws/lambda/api_transactions --follow`
- Verify environment variables in Lambda
- Check IAM permissions for DynamoDB

---

**Full documentation:** See `BACKEND_INTEGRATION.md`
