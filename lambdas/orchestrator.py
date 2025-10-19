"""
Agent Orchestrator Lambda Function
Purpose: Main entry point for financial intelligence queries via API Gateway
Invokes Bedrock Agent and returns structured responses
"""

import json
import logging
import os
from typing import Any, Dict, Optional
from datetime import datetime
import boto3

# Configure logging
logger = logging.getLogger()
logger.setLevel(logging.INFO)

# Environment variables
AGENT_ID = os.environ.get('AGENT_ID')
AGENT_ALIAS_ID = os.environ.get('AGENT_ALIAS_ID')
DYNAMODB_REGION = os.environ.get('DYNAMODB_REGION', 'us-east-1')
BEDROCK_REGION = os.environ.get('BEDROCK_REGION', os.environ.get('AWS_REGION', os.environ.get('AWS_DEFAULT_REGION', 'us-east-1')))
INTERACTIONS_TABLE = os.environ.get('DYNAMODB_INTERACTIONS_TABLE', 'FinancialAgent_Interactions')

# Initialize AWS clients with explicit regions
bedrock_agent_client = boto3.client('bedrock-agent-runtime', region_name=BEDROCK_REGION)
dynamodb = boto3.resource('dynamodb', region_name=DYNAMODB_REGION)

# CORS headers for API responses
CORS_HEADERS = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'POST,OPTIONS'
}


def get_dynamodb_table(table_name: str) -> Any:
    """Get DynamoDB table resource."""
    return dynamodb.Table(table_name)


def store_interaction(user_id: str, query: str, response: str, status: str) -> None:
    """
    Store user interaction in DynamoDB for audit trail.
    
    Args:
        user_id: User identifier
        query: User's query
        response: Agent's response
        status: Interaction status (success/error)
    """
    try:
        table = get_dynamodb_table(INTERACTIONS_TABLE)
        timestamp = datetime.utcnow().isoformat()
        
        table.put_item(
            Item={
                'userId': user_id,
                'timestamp': timestamp,
                'query': query,
                'response': response,
                'status': status,
                'ttl': int(datetime.utcnow().timestamp()) + (90 * 24 * 60 * 60)  # 90 days
            }
        )
        logger.info(f"Stored interaction for user {user_id}")
    except Exception as e:
        logger.error(f"Failed to store interaction: {str(e)}")
        # Don't fail the request if audit logging fails
        pass


def invoke_bedrock_agent(user_id: str, query: str) -> Dict[str, Any]:
    """
    Invoke Bedrock Agent with user query.
    
    Args:
        user_id: User identifier
        query: User's natural language query
        
    Returns:
        Dictionary with agent response
        
    Raises:
        Exception: If agent invocation fails
    """
    try:
        logger.info(f"Invoking Bedrock Agent for user {user_id}")
        
        # Invoke agent
        response = bedrock_agent_client.invoke_agent(
            agentId=AGENT_ID,
            agentAliasId=AGENT_ALIAS_ID,
            sessionId=f"{user_id}-session",
            inputText=query
        )
        
        logger.info("Agent invocation successful")
        
        # Parse event stream response
        agent_response = parse_agent_response(response)
        return agent_response
        
    except Exception as e:
        logger.error(f"Bedrock Agent invocation failed: {str(e)}")
        raise


def parse_agent_response(response: Dict[str, Any]) -> Dict[str, Any]:
    """
    Parse the streaming response from Bedrock Agent.
    
    Args:
        response: Response from bedrock-agent-runtime
        
    Returns:
        Parsed agent response
    """
    try:
        # Access event stream
        event_stream = response.get('completion', [])
        full_response = ""
        
        # Iterate through events in stream
        if isinstance(event_stream, list):
            for event in event_stream:
                if isinstance(event, dict):
                    # Extract text from different event types
                    if 'chunk' in event and isinstance(event['chunk'], dict):
                        chunk_data = event['chunk'].get('bytes', b'').decode('utf-8')
                        full_response += chunk_data
        
        logger.info(f"Parsed agent response: {full_response[:100]}...")
        
        return {
            'success': True,
            'response': full_response if full_response else "Agent completed processing",
            'timestamp': datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Failed to parse agent response: {str(e)}")
        return {
            'success': False,
            'response': "Failed to parse agent response",
            'error': str(e)
        }


def validate_input(event: Dict[str, Any]) -> tuple[bool, Optional[str], Optional[str], Optional[str]]:
    """
    Validate incoming event data.
    
    Args:
        event: Lambda event
        
    Returns:
        Tuple of (is_valid, error_message, user_id, query)
    """
    try:
        # Handle API Gateway proxy format
        if 'body' in event:
            body = json.loads(event['body']) if isinstance(event['body'], str) else event['body']
        else:
            body = event
        
        user_id = body.get('userId', '').strip()
        query = body.get('query', '').strip()
        
        if not user_id:
            return False, "Missing required field: userId", None, None
        
        if not query:
            return False, "Missing required field: query", None, None
        
        if len(query) > 2000:
            return False, "Query exceeds maximum length of 2000 characters", None, None
        
        if len(user_id) > 128:
            return False, "UserId exceeds maximum length of 128 characters", None, None
        
        return True, None, user_id, query
        
    except json.JSONDecodeError:
        return False, "Invalid JSON in request body", None, None
    except Exception as e:
        return False, f"Validation error: {str(e)}", None, None


def lambda_handler(event: Dict[str, Any], context: Any) -> Dict[str, Any]:
    """
    Main Lambda handler for financial intelligence queries.
    
    Args:
        event: API Gateway proxy event
        context: Lambda context
        
    Returns:
        API Gateway proxy response
    """
    try:
        logger.info(f"Received event: {json.dumps(event)[:500]}")
        
        # Validate input
        is_valid, error_msg, user_id, query = validate_input(event)
        
        if not is_valid:
            logger.warning(f"Validation failed: {error_msg}")
            return {
                'statusCode': 400,
                'headers': CORS_HEADERS,
                'body': json.dumps({
                    'error': error_msg,
                    'timestamp': datetime.utcnow().isoformat()
                })
            }
        
        # Check required environment variables
        if not AGENT_ID or not AGENT_ALIAS_ID:
            logger.error("Missing required environment variables: AGENT_ID or AGENT_ALIAS_ID")
            return {
                'statusCode': 500,
                'headers': CORS_HEADERS,
                'body': json.dumps({
                    'error': 'Server configuration error',
                    'timestamp': datetime.utcnow().isoformat()
                })
            }
        
        # Invoke Bedrock Agent
        agent_response = invoke_bedrock_agent(user_id, query)
        
        # Store interaction for audit
        status = 'success' if agent_response.get('success') else 'error'
        store_interaction(user_id, query, agent_response.get('response', ''), status)
        
        # Return successful response
        return {
            'statusCode': 200,
            'headers': CORS_HEADERS,
            'body': json.dumps({
                'success': True,
                'userId': user_id,
                'response': agent_response.get('response', ''),
                'timestamp': datetime.utcnow().isoformat()
            })
        }
        
    except Exception as e:
        logger.error(f"Unexpected error in orchestrator: {str(e)}", exc_info=True)
        return {
            'statusCode': 500,
            'headers': CORS_HEADERS,
            'body': json.dumps({
                'error': 'Internal server error',
                'timestamp': datetime.utcnow().isoformat()
            })
        }
