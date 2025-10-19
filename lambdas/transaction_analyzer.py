"""
Transaction Analyzer Lambda Function
Purpose: Analyze spending patterns and detect anomalies
Triggered by: Bedrock Agent or EventBridge
"""

import json
import logging
import os
from typing import Any, Dict, List, Optional, Tuple
from datetime import datetime, timedelta
from decimal import Decimal
import statistics
import boto3

# Configure logging
logger = logging.getLogger()
logger.setLevel(logging.INFO)

# Initialize AWS clients
dynamodb = boto3.resource('dynamodb')

# Environment variables
DYNAMODB_REGION = os.environ.get('DYNAMODB_REGION', 'us-east-1')
TRANSACTIONS_TABLE = os.environ.get('DYNAMODB_TRANSACTIONS_TABLE', 'FinancialAgent_Transactions')
ALERTS_TABLE = os.environ.get('DYNAMODB_ALERTS_TABLE', 'FinancialAgent_Alerts')

# Constants
ANOMALY_THRESHOLD_SIGMA = 2  # 2 standard deviations
DEFAULT_DAYS = 30


def get_dynamodb_table(table_name: str) -> Any:
    """Get DynamoDB table resource."""
    return dynamodb.Table(table_name)


def get_transactions_for_user(user_id: str, days: int = DEFAULT_DAYS) -> List[Dict[str, Any]]:
    """
    Fetch transactions for a user within the past N days.
    
    Args:
        user_id: User identifier
        days: Number of days to look back (default 30)
        
    Returns:
        List of transactions
    """
    try:
        table = get_dynamodb_table(TRANSACTIONS_TABLE)
        cutoff_date = (datetime.utcnow() - timedelta(days=days)).isoformat()
        
        response = table.query(
            KeyConditionExpression='userId = :user_id AND #ts > :cutoff',
            ExpressionAttributeNames={'#ts': 'timestamp'},
            ExpressionAttributeValues={
                ':user_id': user_id,
                ':cutoff': cutoff_date
            },
            Limit=1000  # Max 1000 recent transactions
        )
        
        transactions = response.get('Items', [])
        logger.info(f"Retrieved {len(transactions)} transactions for user {user_id}")
        
        # Handle pagination if needed
        while 'LastEvaluatedKey' in response:
            response = table.query(
                KeyConditionExpression='userId = :user_id AND #ts > :cutoff',
                ExpressionAttributeNames={'#ts': 'timestamp'},
                ExpressionAttributeValues={
                    ':user_id': user_id,
                    ':cutoff': cutoff_date
                },
                ExclusiveStartKey=response['LastEvaluatedKey'],
                Limit=1000
            )
            transactions.extend(response.get('Items', []))
        
        return transactions
        
    except Exception as e:
        logger.error(f"Failed to fetch transactions for user {user_id}: {str(e)}")
        raise


def categorize_transactions(transactions: List[Dict[str, Any]]) -> Dict[str, List[Dict[str, Any]]]:
    """
    Group transactions by merchant category.
    
    Args:
        transactions: List of transaction records
        
    Returns:
        Dictionary mapping category to list of transactions
    """
    categorized = {}
    
    for transaction in transactions:
        category = transaction.get('merchantCategory', 'Uncategorized')
        amount = float(transaction.get('amount', 0))
        
        if category not in categorized:
            categorized[category] = []
        
        categorized[category].append({
            'amount': amount,
            'merchant': transaction.get('merchant', 'Unknown'),
            'timestamp': transaction.get('timestamp', ''),
            'description': transaction.get('description', '')
        })
    
    logger.info(f"Categorized {len(transactions)} transactions into {len(categorized)} categories")
    return categorized


def calculate_statistics(amounts: List[float]) -> Dict[str, float]:
    """
    Calculate statistical metrics for transaction amounts.
    
    Args:
        amounts: List of transaction amounts
        
    Returns:
        Dictionary with statistics
    """
    if not amounts:
        return {
            'mean': 0,
            'stdev': 0,
            'min': 0,
            'max': 0,
            'count': 0
        }
    
    try:
        mean = statistics.mean(amounts)
        stdev = statistics.stdev(amounts) if len(amounts) > 1 else 0
        
        return {
            'mean': round(mean, 2),
            'stdev': round(stdev, 2),
            'min': round(min(amounts), 2),
            'max': round(max(amounts), 2),
            'count': len(amounts)
        }
    except Exception as e:
        logger.error(f"Failed to calculate statistics: {str(e)}")
        return {
            'mean': 0,
            'stdev': 0,
            'min': 0,
            'max': 0,
            'count': len(amounts)
        }


def detect_anomalies(
    categorized: Dict[str, List[Dict[str, Any]]]
) -> Tuple[List[Dict[str, Any]], Dict[str, Dict[str, Any]]]:
    """
    Detect anomalous transactions using statistical methods.
    
    Logic: Transaction is anomalous if amount > (mean + ANOMALY_THRESHOLD_SIGMA * stdev)
    
    Args:
        categorized: Transactions grouped by category
        
    Returns:
        Tuple of (anomalies list, category statistics)
    """
    anomalies = []
    category_stats = {}
    
    for category, transactions in categorized.items():
        amounts = [t['amount'] for t in transactions]
        stats = calculate_statistics(amounts)
        category_stats[category] = stats
        
        # Calculate threshold
        threshold = stats['mean'] + (ANOMALY_THRESHOLD_SIGMA * stats['stdev'])
        
        # Find anomalies
        for transaction in transactions:
            if transaction['amount'] > threshold:
                anomalies.append({
                    'category': category,
                    'merchant': transaction['merchant'],
                    'amount': transaction['amount'],
                    'timestamp': transaction['timestamp'],
                    'description': transaction['description'],
                    'threshold': round(threshold, 2),
                    'severity': 'high' if transaction['amount'] > (threshold * 1.5) else 'medium'
                })
        
        logger.info(f"Category '{category}': Mean=${stats['mean']}, StDev=${stats['stdev']}, "
                   f"Threshold=${round(threshold, 2)}, Anomalies detected: {len([a for a in anomalies if a['category'] == category])}")
    
    return anomalies, category_stats


def create_alert_record(user_id: str, anomaly: Dict[str, Any]) -> None:
    """
    Create alert record in DynamoDB for detected anomaly.
    
    Args:
        user_id: User identifier
        anomaly: Anomaly record
    """
    try:
        table = get_dynamodb_table(ALERTS_TABLE)
        alert_id = f"anomaly-{datetime.utcnow().timestamp()}"
        
        table.put_item(
            Item={
                'userId': user_id,
                'alertId': alert_id,
                'type': 'spending_anomaly',
                'severity': anomaly.get('severity', 'medium'),
                'category': anomaly.get('category'),
                'merchant': anomaly.get('merchant'),
                'amount': Decimal(str(anomaly.get('amount', 0))),
                'threshold': Decimal(str(anomaly.get('threshold', 0))),
                'timestamp': datetime.utcnow().isoformat(),
                'description': f"Unusual transaction detected: ${anomaly['amount']:.2f} at {anomaly['merchant']}",
                'status': 'active',
                'ttl': int(datetime.utcnow().timestamp()) + (30 * 24 * 60 * 60)  # 30 days
            }
        )
        logger.info(f"Created alert {alert_id} for user {user_id}")
    except Exception as e:
        logger.error(f"Failed to create alert record: {str(e)}")


def lambda_handler(event: Dict[str, Any], context: Any) -> Dict[str, Any]:
    """
    Main Lambda handler for transaction analysis.
    Supports both Bedrock Agent and direct invocations.
    
    Expected input (Bedrock Agent):
    {
        "apiPath": "/analyze-transactions",
        "httpMethod": "POST",
        "requestBody": {
            "content": {
                "application/json": {
                    "userId": "user123",
                    "days": 30
                }
            }
        }
    }
    
    Expected input (Direct):
    {
        "userId": "user123",
        "days": 30
    }
    
    Args:
        event: Lambda event
        context: Lambda context
        
    Returns:
        Analysis results
    """
    try:
        logger.info(f"Received event: {json.dumps(event)}")
        
        # Check if this is a Bedrock Agent call
        is_bedrock_agent = 'apiPath' in event or 'agent' in event
        
        # Extract parameters based on source
        if is_bedrock_agent:
            # Bedrock Agent format
            request_body = event.get('requestBody', {}).get('content', {}).get('application/json', {})
            if isinstance(request_body, str):
                request_body = json.loads(request_body)
            user_id = request_body.get('userId')
            days = int(request_body.get('days', DEFAULT_DAYS))
        else:
            # Direct invocation or API Gateway format
            user_id = event.get('userId') or event.get('httpPathParameters', {}).get('userId')
            days = int(event.get('days', DEFAULT_DAYS))
        
        if not user_id:
            logger.error("Missing required parameter: userId")
            error_response = {'error': 'Missing userId parameter'}
            
            if is_bedrock_agent:
                return {
                    'messageVersion': '1.0',
                    'response': {
                        'actionGroup': event.get('actionGroup', ''),
                        'apiPath': event.get('apiPath', ''),
                        'httpMethod': event.get('httpMethod', ''),
                        'httpStatusCode': 400,
                        'responseBody': {
                            'application/json': {
                                'body': json.dumps(error_response)
                            }
                        }
                    }
                }
            else:
                return {
                    'statusCode': 400,
                    'body': json.dumps(error_response)
                }
        
        # Validate days parameter
        days = max(1, min(days, 365))  # Clamp between 1 and 365 days
        
        # Fetch transactions
        transactions = get_transactions_for_user(user_id, days)
        
        # Prepare response data
        if not transactions:
            logger.info(f"No transactions found for user {user_id}")
            response_data = {
                'success': True,
                'userId': user_id,
                'transactionCount': 0,
                'anomalies': [],
                'categoryStats': {},
                'message': 'No transactions found',
                'timestamp': datetime.utcnow().isoformat()
            }
        else:
            # Categorize transactions
            categorized = categorize_transactions(transactions)
            
            # Detect anomalies
            anomalies, category_stats = detect_anomalies(categorized)
            
            # Create alert records for anomalies
            for anomaly in anomalies:
                create_alert_record(user_id, anomaly)
            
            response_data = {
                'success': True,
                'userId': user_id,
                'transactionCount': len(transactions),
                'categoryCount': len(categorized),
                'anomalies': anomalies,
                'categoryStats': category_stats,
                'anomalyThreshold': f"{ANOMALY_THRESHOLD_SIGMA} sigma",
                'timestamp': datetime.utcnow().isoformat()
            }
        
        # Return in appropriate format
        if is_bedrock_agent:
            return {
                'messageVersion': '1.0',
                'response': {
                    'actionGroup': event.get('actionGroup', ''),
                    'apiPath': event.get('apiPath', ''),
                    'httpMethod': event.get('httpMethod', ''),
                    'httpStatusCode': 200,
                    'responseBody': {
                        'application/json': {
                            'body': json.dumps(response_data)
                        }
                    }
                }
            }
        else:
            return {
                'statusCode': 200,
                'body': json.dumps(response_data)
            }
        
    except Exception as e:
        logger.error(f"Unexpected error in transaction analyzer: {str(e)}", exc_info=True)
        error_response = {
            'error': 'Internal server error',
            'message': str(e),
            'timestamp': datetime.utcnow().isoformat()
        }
        
        # Check if variable is_bedrock_agent was set
        try:
            is_agent = is_bedrock_agent
        except:
            is_agent = 'apiPath' in event or 'agent' in event
        
        if is_agent:
            return {
                'messageVersion': '1.0',
                'response': {
                    'actionGroup': event.get('actionGroup', ''),
                    'apiPath': event.get('apiPath', ''),
                    'httpMethod': event.get('httpMethod', ''),
                    'httpStatusCode': 500,
                    'responseBody': {
                        'application/json': {
                            'body': json.dumps(error_response)
                        }
                    }
                }
            }
        else:
            return {
                'statusCode': 500,
                'body': json.dumps(error_response)
            }
