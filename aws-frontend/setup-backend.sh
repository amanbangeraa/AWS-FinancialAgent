#!/bin/bash

# Backend Integration Setup Script
# This script helps you connect your React frontend to the AWS Lambda backend

set -e

echo "🔌 Financial Agent - Backend Integration Setup"
echo "=============================================="
echo ""

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check if .env already exists
if [ -f ".env" ]; then
    echo -e "${YELLOW}⚠️  .env file already exists!${NC}"
    read -p "Do you want to overwrite it? (y/N) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "Exiting without changes."
        exit 0
    fi
fi

# Copy example env file
echo -e "${BLUE}📄 Creating .env file from template...${NC}"
cp .env.example .env
echo -e "${GREEN}✅ .env file created${NC}"
echo ""

# Prompt for API Gateway URL
echo -e "${BLUE}🌐 API Gateway Configuration${NC}"
echo ""
echo "You need your API Gateway invoke URL."
echo "Format: https://YOUR_API_ID.execute-api.REGION.amazonaws.com/STAGE"
echo ""
echo -e "${YELLOW}Tip: Find it in AWS Console → API Gateway → Your API → Stages → prod${NC}"
echo -e "${YELLOW}Or run: aws apigateway get-rest-apis --region us-east-1${NC}"
echo ""

read -p "Enter your API Gateway URL: " API_URL

if [ -z "$API_URL" ]; then
    echo -e "${RED}❌ No URL provided. Using placeholder.${NC}"
    API_URL="https://YOUR_API_ID.execute-api.us-east-1.amazonaws.com/prod"
fi

# Prompt for AWS Region
echo ""
read -p "Enter your AWS region (default: us-east-1): " AWS_REGION
AWS_REGION=${AWS_REGION:-us-east-1}

# Prompt for mock data preference
echo ""
echo -e "${BLUE}🎭 Mock Data Configuration${NC}"
echo "Do you want to use mock data (for development) or real backend APIs?"
echo ""
echo "  1) Use REAL backend APIs (recommended if backend is deployed)"
echo "  2) Use MOCK data (for development/demo without backend)"
echo ""
read -p "Enter choice (1 or 2, default: 1): " MOCK_CHOICE
MOCK_CHOICE=${MOCK_CHOICE:-1}

if [ "$MOCK_CHOICE" = "2" ]; then
    USE_MOCK="true"
    echo -e "${YELLOW}Using MOCK data mode${NC}"
else
    USE_MOCK="false"
    echo -e "${GREEN}Using REAL backend APIs${NC}"
fi

# Update .env file
echo ""
echo -e "${BLUE}✏️  Writing configuration to .env...${NC}"

cat > .env << EOF
# Copy to .env and fill with your real values

# Backend API Configuration
VITE_API_ENDPOINT=$API_URL
VITE_AWS_REGION=$AWS_REGION

# Mock Data Toggle (for development)
# Set to 'false' to use real backend APIs
# Set to 'true' or omit to use mock data (default)
VITE_USE_MOCK_DATA=$USE_MOCK

# Optional Cognito (Phase 3 - Authentication)
VITE_COGNITO_USER_POOL_ID=
VITE_COGNITO_CLIENT_ID=
VITE_COGNITO_DOMAIN=
EOF

echo -e "${GREEN}✅ Configuration saved to .env${NC}"
echo ""

# Display summary
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}✅ Setup Complete!${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "${BLUE}📋 Configuration Summary:${NC}"
echo "  API Endpoint: $API_URL"
echo "  AWS Region:   $AWS_REGION"
echo "  Mock Data:    $USE_MOCK"
echo ""

if [ "$USE_MOCK" = "false" ]; then
    echo -e "${YELLOW}⚠️  Using REAL backend APIs${NC}"
    echo ""
    echo "Make sure your backend is deployed and accessible:"
    echo "  1. Lambda functions deployed"
    echo "  2. API Gateway configured with CORS"
    echo "  3. DynamoDB tables created"
    echo "  4. Test data seeded (run ./seed_test_data.sh)"
    echo ""
fi

echo -e "${BLUE}🚀 Next Steps:${NC}"
echo ""
echo "  1. Start the dev server:"
echo -e "     ${GREEN}npm run dev${NC}"
echo ""
echo "  2. Open http://localhost:5173 in your browser"
echo ""
echo "  3. Check the Network tab to verify API calls"
echo ""

if [ "$USE_MOCK" = "false" ]; then
    echo "  4. Test your connection:"
    echo "     - Should see requests to /transactions, /bills, /alerts"
    echo "     - Check React Query DevTools (bottom-left icon)"
    echo ""
    echo -e "${BLUE}🔍 Troubleshooting:${NC}"
    echo ""
    echo "  • CORS errors?"
    echo "    → Enable CORS in API Gateway and redeploy"
    echo ""
    echo "  • 404 errors?"
    echo "    → Verify API Gateway routes and Lambda integrations"
    echo ""
    echo "  • 500 errors?"
    echo "    → Check Lambda logs: aws logs tail /aws/lambda/api_transactions --follow"
    echo ""
    echo "  • No data?"
    echo "    → Seed test data: cd .. && ./seed_test_data.sh"
    echo ""
fi

echo -e "${BLUE}📚 Documentation:${NC}"
echo "  • Full guide: BACKEND_INTEGRATION.md"
echo "  • Quick start: BACKEND_SETUP.md"
echo ""

echo -e "${GREEN}Happy coding! 🎉${NC}"
