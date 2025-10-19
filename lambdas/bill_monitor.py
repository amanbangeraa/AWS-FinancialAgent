"""
Bill Monitor Lambda Function
Purpose: Check upcoming bills and send email alerts
Triggered by: EventBridge daily at 8 AM UTC
"""

import json
import logging
import os
from typing import Any, Dict, List, Optional
from datetime import datetime, timedelta
import boto3
from decimal import Decimal

# Configure logging
logger = logging.getLogger()
logger.setLevel(logging.INFO)

# Initialize AWS clients
dynamodb = boto3.resource('dynamodb')
ses_client = boto3.client('ses')

# Environment variables
DYNAMODB_REGION = os.environ.get('DYNAMODB_REGION', 'us-east-1')
BILLS_TABLE = os.environ.get('DYNAMODB_BILLS_TABLE', 'FinancialAgent_Bills')
USERS_TABLE = os.environ.get('DYNAMODB_USERS_TABLE', 'FinancialAgent_Users')
SES_SENDER_EMAIL = os.environ.get('SES_SENDER_EMAIL', 'noreply@financialagent.aws')

# Constants
ALERT_WINDOW_DAYS = 7  # Check bills due in next 7 days


def get_dynamodb_table(table_name: str) -> Any:
    """Get DynamoDB table resource."""
    return dynamodb.Table(table_name)


def scan_users_with_bills() -> List[str]:
    """
    Scan all users who have bills in the system.
    
    Returns:
        List of user IDs with pending bills
    """
    try:
        table = get_dynamodb_table(BILLS_TABLE)
        user_ids = set()
        
        # Scan for all bills with status 'pending'
        response = table.scan(
            FilterExpression='#status = :pending',
            ExpressionAttributeNames={'#status': 'status'},
            ExpressionAttributeValues={':pending': 'pending'},
            ProjectionExpression='userId'
        )
        
        for item in response.get('Items', []):
            user_ids.add(item.get('userId'))
        
        # Handle pagination
        while 'LastEvaluatedKey' in response:
            response = table.scan(
                FilterExpression='#status = :pending',
                ExpressionAttributeNames={'#status': 'status'},
                ExpressionAttributeValues={':pending': 'pending'},
                ProjectionExpression='userId',
                ExclusiveStartKey=response['LastEvaluatedKey']
            )
            for item in response.get('Items', []):
                user_ids.add(item.get('userId'))
        
        user_list = list(user_ids)
        logger.info(f"Found {len(user_list)} users with pending bills")
        return user_list
        
    except Exception as e:
        logger.error(f"Failed to scan users: {str(e)}")
        return []


def get_upcoming_bills(user_id: str, days: int = ALERT_WINDOW_DAYS) -> List[Dict[str, Any]]:
    """
    Get bills due within the specified number of days.
    
    Args:
        user_id: User identifier
        days: Number of days to look ahead (default 7)
        
    Returns:
        List of upcoming bills
    """
    try:
        table = get_dynamodb_table(BILLS_TABLE)
        today = datetime.utcnow().date()
        cutoff_date = (today + timedelta(days=days)).isoformat()
        
        response = table.query(
            KeyConditionExpression='userId = :user_id AND #due <= :cutoff',
            FilterExpression='#status = :pending',
            ExpressionAttributeNames={
                '#due': 'dueDate',
                '#status': 'status'
            },
            ExpressionAttributeValues={
                ':user_id': user_id,
                ':cutoff': cutoff_date,
                ':pending': 'pending'
            }
        )
        
        bills = response.get('Items', [])
        logger.info(f"Found {len(bills)} upcoming bills for user {user_id}")
        return bills
        
    except Exception as e:
        logger.error(f"Failed to fetch upcoming bills for user {user_id}: {str(e)}")
        return []


def get_user_email(user_id: str) -> Optional[str]:
    """
    Fetch user email from DynamoDB Users table.
    
    Args:
        user_id: User identifier
        
    Returns:
        User email address or None
    """
    try:
        table = get_dynamodb_table(USERS_TABLE)
        response = table.get_item(Key={'userId': user_id})
        
        user = response.get('Item', {})
        email = user.get('email')
        
        if not email:
            logger.warning(f"No email found for user {user_id}")
            return None
        
        logger.info(f"Retrieved email for user {user_id}")
        return email
        
    except Exception as e:
        logger.error(f"Failed to fetch user email for {user_id}: {str(e)}")
        return None


def format_bill_details(bills: List[Dict[str, Any]]) -> str:
    """
    Format bill details into HTML email content.
    
    Args:
        bills: List of bill records
        
    Returns:
        HTML formatted bill details
    """
    html_rows = ""
    total_amount = 0
    
    for bill in bills:
        due_date = bill.get('dueDate', 'N/A')
        bill_name = bill.get('billName', 'Unknown Bill')
        amount = float(bill.get('amount', 0))
        total_amount += amount
        
        days_until_due = (datetime.fromisoformat(due_date).date() - datetime.utcnow().date()).days
        urgency = "URGENT" if days_until_due <= 1 else "Upcoming"
        
        html_rows += f"""
        <tr>
            <td style="padding: 10px; border-bottom: 1px solid #ddd;">{bill_name}</td>
            <td style="padding: 10px; border-bottom: 1px solid #ddd;">${amount:.2f}</td>
            <td style="padding: 10px; border-bottom: 1px solid #ddd;">{due_date}</td>
            <td style="padding: 10px; border-bottom: 1px solid #ddd;">
                <span style="color: {'red' if days_until_due <= 1 else 'orange'}; font-weight: bold;">
                    {urgency} ({days_until_due} days)
                </span>
            </td>
        </tr>
        """
    
    return f"""
    <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
        <thead>
            <tr style="background-color: #f0f0f0;">
                <th style="padding: 10px; text-align: left;">Bill Name</th>
                <th style="padding: 10px; text-align: left;">Amount</th>
                <th style="padding: 10px; text-align: left;">Due Date</th>
                <th style="padding: 10px; text-align: left;">Status</th>
            </tr>
        </thead>
        <tbody>
            {html_rows}
            <tr style="font-weight: bold; background-color: #f9f9f9;">
                <td style="padding: 10px;">TOTAL</td>
                <td style="padding: 10px;">${total_amount:.2f}</td>
                <td colspan="2" style="padding: 10px;"></td>
            </tr>
        </tbody>
    </table>
    """


def send_bill_alert_email(user_email: str, bills: List[Dict[str, Any]]) -> bool:
    """
    Send formatted email alert with bill details via SES.
    
    Args:
        user_email: Recipient email address
        bills: List of bills
        
    Returns:
        True if email sent successfully, False otherwise
    """
    if not bills:
        logger.warning("No bills to include in email")
        return False
    
    try:
        bill_details = format_bill_details(bills)
        
        html_content = f"""
        <html>
            <body style="font-family: Arial, sans-serif; color: #333;">
                <h2 style="color: #0066cc;">Upcoming Bills Alert</h2>
                
                <p>You have <strong>{len(bills)} upcoming bill(s)</strong> due in the next 7 days:</p>
                
                {bill_details}
                
                <p style="margin-top: 20px; font-size: 12px; color: #666;">
                    <strong>Tip:</strong> Review your bills and ensure funds are available. 
                    Set up payment reminders to avoid late fees.
                </p>
                
                <hr style="margin: 20px 0; border: none; border-top: 1px solid #ddd;">
                
                <p style="font-size: 12px; color: #999;">
                    This is an automated alert from Financial Intelligence Agent.
                    Do not reply to this email.
                </p>
            </body>
        </html>
        """
        
        text_content = f"""
Upcoming Bills Alert

You have {len(bills)} upcoming bill(s) due in the next 7 days:

"""
        for bill in bills:
            text_content += f"- {bill.get('billName', 'Unknown')}: ${float(bill.get('amount', 0)):.2f} due on {bill.get('dueDate', 'N/A')}\n"
        
        # Send email via SES
        response = ses_client.send_email(
            Source=SES_SENDER_EMAIL,
            Destination={'ToAddresses': [user_email]},
            Message={
                'Subject': {'Data': f"Bill Alert: {len(bills)} upcoming bill(s) in next 7 days"},
                'Body': {
                    'Html': {'Data': html_content},
                    'Text': {'Data': text_content}
                }
            }
        )
        
        logger.info(f"Email sent successfully to {user_email}, MessageId: {response['MessageId']}")
        return True
        
    except Exception as e:
        logger.error(f"Failed to send email to {user_email}: {str(e)}")
        return False


def mark_alert_sent(user_id: str, bill_id: str) -> None:
    """
    Update bill record to mark alert as sent.
    
    Args:
        user_id: User identifier
        bill_id: Bill identifier
    """
    try:
        table = get_dynamodb_table(BILLS_TABLE)
        table.update_item(
            Key={
                'userId': user_id,
                'billId': bill_id
            },
            UpdateExpression='SET alertSent = :true, alertSentAt = :timestamp',
            ExpressionAttributeValues={
                ':true': True,
                ':timestamp': datetime.utcnow().isoformat()
            }
        )
        logger.info(f"Marked alert as sent for bill {bill_id}")
    except Exception as e:
        logger.error(f"Failed to mark alert as sent: {str(e)}")


def lambda_handler(event: Dict[str, Any], context: Any) -> Dict[str, Any]:
    """
    Main Lambda handler for bill monitoring and alerting.
    
    Triggered by EventBridge daily at 8 AM UTC
    
    Args:
        event: EventBridge event
        context: Lambda context
        
    Returns:
        Summary of alerts sent
    """
    try:
        logger.info("Starting bill monitor check")
        
        total_alerts_sent = 0
        total_users_checked = 0
        total_bills_found = 0
        failed_emails = []
        
        # Get all users with bills
        users = scan_users_with_bills()
        
        if not users:
            logger.info("No users with bills found")
            return {
                'statusCode': 200,
                'body': json.dumps({
                    'message': 'No bills to check',
                    'usersChecked': 0,
                    'billsFound': 0,
                    'alertsSent': 0,
                    'timestamp': datetime.utcnow().isoformat()
                })
            }
        
        # Process each user
        for user_id in users:
            total_users_checked += 1
            
            # Get upcoming bills for this user
            upcoming_bills = get_upcoming_bills(user_id, ALERT_WINDOW_DAYS)
            total_bills_found += len(upcoming_bills)
            
            if not upcoming_bills:
                logger.info(f"No upcoming bills for user {user_id}")
                continue
            
            # Get user email
            user_email = get_user_email(user_id)
            if not user_email:
                logger.warning(f"Cannot send alert for user {user_id}: no email found")
                failed_emails.append({'userId': user_id, 'reason': 'no_email'})
                continue
            
            # Send email alert
            email_sent = send_bill_alert_email(user_email, upcoming_bills)
            
            if email_sent:
                total_alerts_sent += 1
                
                # Mark alert as sent for each bill
                for bill in upcoming_bills:
                    mark_alert_sent(user_id, bill.get('billId'))
            else:
                failed_emails.append({'userId': user_id, 'reason': 'send_failed'})
        
        return {
            'statusCode': 200,
            'body': json.dumps({
                'usersChecked': total_users_checked,
                'billsFound': total_bills_found,
                'alertsSent': total_alerts_sent,
                'failedEmails': len(failed_emails),
                'failureDetails': failed_emails,
                'timestamp': datetime.utcnow().isoformat()
            })
        }
        
    except Exception as e:
        logger.error(f"Unexpected error in bill monitor: {str(e)}", exc_info=True)
        return {
            'statusCode': 500,
            'body': json.dumps({
                'error': 'Internal server error',
                'timestamp': datetime.utcnow().isoformat()
            })
        }
