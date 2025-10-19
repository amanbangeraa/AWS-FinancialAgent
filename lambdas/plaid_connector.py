"""
Plaid Bank Connector Lambda Function
Purpose: Sync user bank accounts and fetch transactions via Plaid API
Triggered by: EventBridge every 4 hours
"""

import json
import logging
import os
from typing import Any, Dict, List, Optional
from datetime import datetime, timedelta
import boto3
import requests
from decimal import Decimal

# Configure logging
logger = logging.getLogger()
logger.setLevel(logging.INFO)

# Initialize AWS clients
dynamodb = boto3.resource('dynamodb')
secrets_client = boto3.client('secretsmanager')

# Environment variables
DYNAMODB_REGION = os.environ.get('DYNAMODB_REGION', 'us-east-1')
TRANSACTIONS_TABLE = os.environ.get('DYNAMODB_TRANSACTIONS_TABLE', 'FinancialAgent_Transactions')
USERS_TABLE = os.environ.get('DYNAMODB_USERS_TABLE', 'FinancialAgent_Users')
SECRET_ARN = os.environ.get('SECRET_ARN')

# Constants
PLAID_TRANSACTIONS_ENDPOINT = 'https://sandbox.plaid.com/transactions/get'
PLAID_PROD_ENDPOINT = 'https://api.plaid.com/transactions/get'
DEFAULT_LOOKBACK_DAYS = 30


def get_dynamodb_table(table_name: str) -> Any:
    """Get DynamoDB table resource."""
    return dynamodb.Table(table_name)


def get_plaid_credentials() -> Optional[Dict[str, str]]:
    """
    Retrieve Plaid credentials from AWS Secrets Manager.
    
    Returns:
        Dictionary with client_id, secret, and environment, or None if failed
    """
    try:
        if not SECRET_ARN:
            logger.error("SECRET_ARN environment variable not set")
            return None
        
        response = secrets_client.get_secret_value(SecretId=SECRET_ARN)
        
        if 'SecretString' in response:
            secret = json.loads(response['SecretString'])
            logger.info("Retrieved Plaid credentials from Secrets Manager")
            return secret
        else:
            logger.error("No SecretString in Secrets Manager response")
            return None
            
    except Exception as e:
        logger.error(f"Failed to retrieve Plaid credentials: {str(e)}")
        return None


def get_user_plaid_token(user_id: str) -> Optional[str]:
    """
    Retrieve user's Plaid access token from DynamoDB.
    
    Args:
        user_id: User identifier
        
    Returns:
        Plaid access token or None
    """
    try:
        table = get_dynamodb_table(USERS_TABLE)
        response = table.get_item(Key={'userId': user_id})
        
        user = response.get('Item', {})
        access_token = user.get('plaidAccessToken')
        
        if not access_token:
            logger.warning(f"No Plaid access token for user {user_id}")
            return None
        
        logger.info(f"Retrieved Plaid token for user {user_id}")
        return access_token
        
    except Exception as e:
        logger.error(f"Failed to fetch user Plaid token: {str(e)}")
        return None


def fetch_plaid_transactions(
    client_id: str,
    secret: str,
    access_token: str,
    days: int = DEFAULT_LOOKBACK_DAYS,
    use_production: bool = False
) -> Optional[Dict[str, Any]]:
    """
    Fetch transactions from Plaid API.
    
    Args:
        client_id: Plaid client ID
        secret: Plaid secret key
        access_token: User's Plaid access token
        days: Number of days to look back (default 30)
        use_production: Whether to use production Plaid endpoint
        
    Returns:
        Plaid API response or None if failed
    """
    try:
        endpoint = PLAID_PROD_ENDPOINT if use_production else PLAID_TRANSACTIONS_ENDPOINT
        
        # Calculate date range
        end_date = datetime.utcnow().date()
        start_date = end_date - timedelta(days=days)
        
        payload = {
            'client_id': client_id,
            'secret': secret,
            'access_token': access_token,
            'start_date': start_date.isoformat(),
            'end_date': end_date.isoformat(),
            'options': {
                'include_personal_finance_category': True,
                'include_personal_finance_category_confidence': True
            }
        }
        
        logger.info(f"Fetching transactions from Plaid for period {start_date} to {end_date}")
        
        response = requests.post(
            endpoint,
            json=payload,
            timeout=30
        )
        response.raise_for_status()
        
        data = response.json()
        logger.info(f"Plaid API returned {len(data.get('transactions', []))} transactions")
        
        return data
        
    except requests.exceptions.RequestException as e:
        logger.error(f"Plaid API request failed: {str(e)}")
        return None
    except Exception as e:
        logger.error(f"Failed to fetch Plaid transactions: {str(e)}")
        return None


def parse_transactions(plaid_data: Dict[str, Any]) -> List[Dict[str, Any]]:
    """
    Parse Plaid API response and extract relevant transaction fields.
    
    Args:
        plaid_data: Response from Plaid API
        
    Returns:
        List of normalized transaction records
    """
    parsed_transactions = []
    
    try:
        for txn in plaid_data.get('transactions', []):
            # Extract category information
            category = 'Uncategorized'
            if 'personal_finance_category' in txn:
                category = txn['personal_finance_category'].get('primary', category)
            elif txn.get('category'):
                category = txn['category'][0] if isinstance(txn['category'], list) else txn['category']
            
            parsed_txn = {
                'transactionId': txn.get('transaction_id', ''),
                'plaidId': txn.get('transaction_id', ''),
                'amount': float(txn.get('amount', 0)),
                'currency': txn.get('iso_currency_code', 'USD'),
                'date': txn.get('date', ''),
                'timestamp': datetime.fromisoformat(txn.get('date', datetime.utcnow().isoformat())).isoformat(),
                'merchant': txn.get('merchant_name', txn.get('name', 'Unknown')),
                'merchantCategory': category,
                'description': txn.get('name', ''),
                'pending': txn.get('pending', False),
                'accountId': txn.get('account_id', ''),
                'accountName': txn.get('account_name', ''),
                'authorized_date': txn.get('authorized_date', txn.get('date', '')),
                'counterparty': txn.get('counterparty', {})
            }
            
            parsed_transactions.append(parsed_txn)
        
        logger.info(f"Parsed {len(parsed_transactions)} transactions")
        return parsed_transactions
        
    except Exception as e:
        logger.error(f"Failed to parse transactions: {str(e)}")
        return []


def store_transactions_in_dynamodb(user_id: str, transactions: List[Dict[str, Any]]) -> int:
    """
    Store transactions in DynamoDB using batch writer for efficiency.
    
    Args:
        user_id: User identifier
        transactions: List of transaction records
        
    Returns:
        Number of transactions stored
    """
    if not transactions:
        logger.info("No transactions to store")
        return 0
    
    try:
        table = get_dynamodb_table(TRANSACTIONS_TABLE)
        stored_count = 0
        
        # Use batch writer for efficiency (max 25 items per batch)
        with table.batch_writer(batch_size=25) as batch:
            for txn in transactions:
                # Check for duplicates by transaction ID
                try:
                    item = {
                        'userId': user_id,
                        'transactionId': txn['transactionId'],
                        'plaidId': txn.get('plaidId', ''),
                        'amount': Decimal(str(txn.get('amount', 0))),
                        'currency': txn.get('currency', 'USD'),
                        'date': txn.get('date', ''),
                        'timestamp': txn.get('timestamp', datetime.utcnow().isoformat()),
                        'merchant': txn.get('merchant', ''),
                        'merchantCategory': txn.get('merchantCategory', 'Uncategorized'),
                        'description': txn.get('description', ''),
                        'pending': txn.get('pending', False),
                        'accountId': txn.get('accountId', ''),
                        'accountName': txn.get('accountName', ''),
                        'syncedAt': datetime.utcnow().isoformat(),
                        'expiryDate': (datetime.utcnow() + timedelta(days=365)).isoformat()
                    }
                    
                    batch.put_item(Item=item)
                    stored_count += 1
                    
                except Exception as e:
                    logger.warning(f"Failed to store individual transaction: {str(e)}")
                    continue
        
        logger.info(f"Stored {stored_count} transactions for user {user_id}")
        return stored_count
        
    except Exception as e:
        logger.error(f"Failed to store transactions in DynamoDB: {str(e)}")
        return 0


def update_sync_status(user_id: str, status: str, transaction_count: int) -> None:
    """
    Update user record with latest sync status and timestamp.
    
    Args:
        user_id: User identifier
        status: Sync status (success/error)
        transaction_count: Number of transactions synced
    """
    try:
        table = get_dynamodb_table(USERS_TABLE)
        table.update_item(
            Key={'userId': user_id},
            UpdateExpression='SET lastPlaidSync = :timestamp, plaidSyncStatus = :status, lastTransactionCount = :count',
            ExpressionAttributeValues={
                ':timestamp': datetime.utcnow().isoformat(),
                ':status': status,
                ':count': transaction_count
            }
        )
        logger.info(f"Updated sync status for user {user_id}: {status}")
    except Exception as e:
        logger.error(f"Failed to update sync status: {str(e)}")


def get_users_for_sync(limit: int = 100) -> List[str]:
    """
    Get list of users to sync (those with active Plaid connections).
    
    Args:
        limit: Maximum number of users to return
        
    Returns:
        List of user IDs
    """
    try:
        table = get_dynamodb_table(USERS_TABLE)
        
        response = table.scan(
            FilterExpression='bankConnected = :true',
            ExpressionAttributeValues={':true': True},
            Limit=limit,
            ProjectionExpression='userId'
        )
        
        users = [item['userId'] for item in response.get('Items', [])]
        logger.info(f"Found {len(users)} users for sync")
        
        return users
        
    except Exception as e:
        logger.error(f"Failed to get users for sync: {str(e)}")
        return []


def lambda_handler(event: Dict[str, Any], context: Any) -> Dict[str, Any]:
    """
    Main Lambda handler for Plaid bank synchronization.
    
    Triggered by EventBridge every 4 hours
    
    Args:
        event: EventBridge event
        context: Lambda context
        
    Returns:
        Summary of sync results
    """
    try:
        logger.info("Starting Plaid bank sync")
        
        # Get Plaid credentials
        plaid_credentials = get_plaid_credentials()
        if not plaid_credentials:
            logger.error("Failed to get Plaid credentials")
            return {
                'statusCode': 500,
                'body': json.dumps({
                    'error': 'Failed to retrieve Plaid credentials',
                    'timestamp': datetime.utcnow().isoformat()
                })
            }
        
        client_id = plaid_credentials.get('client_id')
        secret = plaid_credentials.get('secret')
        use_production = plaid_credentials.get('environment', 'sandbox') == 'production'
        
        # Get users to sync
        users = get_users_for_sync(limit=100)
        if not users:
            logger.info("No users to sync")
            return {
                'statusCode': 200,
                'body': json.dumps({
                    'message': 'No users with active bank connections',
                    'usersProcessed': 0,
                    'totalTransactions': 0,
                    'timestamp': datetime.utcnow().isoformat()
                })
            }
        
        total_transactions = 0
        successful_syncs = 0
        failed_syncs = 0
        
        # Process each user
        for user_id in users:
            try:
                # Get user's Plaid access token
                access_token = get_user_plaid_token(user_id)
                if not access_token:
                    logger.warning(f"No access token for user {user_id}")
                    failed_syncs += 1
                    continue
                
                # Fetch transactions from Plaid
                plaid_data = fetch_plaid_transactions(
                    client_id,
                    secret,
                    access_token,
                    days=DEFAULT_LOOKBACK_DAYS,
                    use_production=use_production
                )
                
                if not plaid_data:
                    logger.warning(f"Failed to fetch Plaid data for user {user_id}")
                    update_sync_status(user_id, 'error', 0)
                    failed_syncs += 1
                    continue
                
                # Parse transactions
                parsed_transactions = parse_transactions(plaid_data)
                
                # Store in DynamoDB
                stored_count = store_transactions_in_dynamodb(user_id, parsed_transactions)
                
                # Update sync status
                update_sync_status(user_id, 'success', stored_count)
                
                total_transactions += stored_count
                successful_syncs += 1
                
            except Exception as e:
                logger.error(f"Error processing user {user_id}: {str(e)}")
                update_sync_status(user_id, 'error', 0)
                failed_syncs += 1
        
        return {
            'statusCode': 200,
            'body': json.dumps({
                'usersProcessed': len(users),
                'successfulSyncs': successful_syncs,
                'failedSyncs': failed_syncs,
                'totalTransactions': total_transactions,
                'timestamp': datetime.utcnow().isoformat()
            })
        }
        
    except Exception as e:
        logger.error(f"Unexpected error in Plaid connector: {str(e)}", exc_info=True)
        return {
            'statusCode': 500,
            'body': json.dumps({
                'error': 'Internal server error',
                'timestamp': datetime.utcnow().isoformat()
            })
        }
