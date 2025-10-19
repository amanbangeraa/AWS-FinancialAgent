# Financial Intelligence Agent

Modern financial assistant with a Vite + React (TypeScript) frontend and an AWS serverless backend (Lambda + DynamoDB + Bedrock). Dark theme, CRED-inspired UI with emerald gradients. This is the single README for setup, development, and deployment.

## Tech Stack
- Frontend: Vite 5, React 18, TypeScript, Tailwind CSS, React Query, Recharts, Framer Motion
- Backend: AWS Lambda (Python), API Gateway, DynamoDB, Bedrock (Claude 3.5 Sonnet)

## Project Structure
```
financial-agent/
├── aws-frontend/                    # Vite + React + Tailwind frontend (SPA)
├── infrastructure/                  # IAM policies / IaC (WIP)
├── lambdas/                         # Python Lambda functions
├── vercel.json                      # Vercel config for frontend deploy
└── README.md                        # Single source of truth
```

## Frontend (Vite + React + Tailwind)
Location: `aws-frontend/`

Environment variables (create `aws-frontend/.env`):
- `VITE_API_ENDPOINT` — API base URL (API Gateway invoke URL)
- `VITE_USE_MOCK_DATA` — `false` for real backend, `true` for mock

Local development:
1. cd aws-frontend
2. npm install
3. npm run dev

Production build:
1. cd aws-frontend
2. npm run build
3. npm run preview

Notes:
- SPA routing handled via `vercel.json` rewrites to `index.html`.
- Dark theme and green gradients controlled by Tailwind classes in `src/styles/index.css`.

## Deploy Frontend to Vercel
`vercel.json` sets: Root=aws-frontend, Build=npm run build, Output=dist, Framework=Vite.

Required env vars in Vercel Project Settings:
- `VITE_API_ENDPOINT`
- `VITE_USE_MOCK_DATA` (set to `false` for production)

CLI (optional):
- vercel login
- vercel link   (choose aws-frontend as root if prompted)
- vercel --cwd aws-frontend           # preview
- vercel --cwd aws-frontend --prod    # production

## Backend Overview (AWS)
Lambdas (Python) exposed via API Gateway and using DynamoDB for storage; Bedrock (Claude 3.5) for reasoning.

Key functions in `lambdas/`:
- `orchestrator.py` — Entrypoint for agent queries via API Gateway
- `transaction_analyzer.py` — Spending analysis and anomaly detection
- `bill_monitor.py` — Upcoming bills monitor and email alerts (SES)
- `plaid_connector.py` — Sync transactions from Plaid (via Secrets Manager)

Backend environment variables (per function, typical):
- Region/tables: `DYNAMODB_REGION`, `DYNAMODB_USERS_TABLE`, `DYNAMODB_TRANSACTIONS_TABLE`, `DYNAMODB_BILLS_TABLE`, `DYNAMODB_ALERTS_TABLE`, `DYNAMODB_INTERACTIONS_TABLE`
- Bedrock agent: `AGENT_ID`, `AGENT_ALIAS_ID`
- Plaid: `SECRET_ARN`
- Email (bill monitor): `SES_SENDER_EMAIL`, `SES_REGION`

## Data Model (DynamoDB)
- Users: PK `userId`
- Transactions: PK `userId`, SK `transactionId`, TTL `expiryDate`
- Bills: PK `userId`, SK `billId`
- Alerts: PK `userId`, SK `alertId`, TTL `expiryDate`

## Packaging & Deployment (Backend)
- Package dependencies and Lambdas: `./package_lambdas.sh`
- Provision IAM/infra (CloudFormation/Terraform) and wire API Gateway
- Configure env vars and timeouts; set up EventBridge schedules as needed

## Troubleshooting
- CORS: Enabled permissively in Lambda responses; tighten for prod
- Chunk sizes: Recharts/React Query may increase bundle; consider code-splitting if needed
- UI theming: See `aws-frontend/src/styles/index.css`

## License
MIT
