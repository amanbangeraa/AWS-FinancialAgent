"""
Bills API Lambda
Purpose: Serve GET /bills for the frontend
Query params:
  - userId (required)

Response: { items: [...], count, userId }
"""

from __future__ import annotations

import json
import os
import logging
from typing import Any, Dict, List

import boto3
from boto3.dynamodb.conditions import Key, Attr

logger = logging.getLogger()
logger.setLevel(logging.INFO)

DYNAMODB_REGION = os.environ.get("DYNAMODB_REGION", "us-east-1")
BILLS_TABLE = os.environ.get("DYNAMODB_BILLS_TABLE", "FinancialAgent_Bills")

dynamodb = boto3.resource("dynamodb", region_name=DYNAMODB_REGION)


def _cors_headers():
    return {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type,Authorization",
        "Access-Control-Allow-Methods": "GET,OPTIONS",
    }


def lambda_handler(event: Dict[str, Any], context: Any) -> Dict[str, Any]:
    qs = event.get("queryStringParameters") or {}
    user_id = (qs.get("userId") or "").strip()
    if not user_id:
        return {
            "statusCode": 400,
            "headers": _cors_headers(),
            "body": json.dumps({"error": "Missing required query param: userId"}),
        }

    table = dynamodb.Table(BILLS_TABLE)
    try:
        try:
            resp = table.query(KeyConditionExpression=Key("userId").eq(user_id))
            items: List[Dict[str, Any]] = resp.get("Items", [])
            while "LastEvaluatedKey" in resp:
                resp = table.query(
                    KeyConditionExpression=Key("userId").eq(user_id),
                    ExclusiveStartKey=resp["LastEvaluatedKey"],
                )
                items.extend(resp.get("Items", []))
        except Exception:
            # Fallback to scan
            resp = table.scan(FilterExpression=Attr("userId").eq(user_id))
            items = resp.get("Items", [])
            while "LastEvaluatedKey" in resp:
                resp = table.scan(
                    FilterExpression=Attr("userId").eq(user_id),
                    ExclusiveStartKey=resp["LastEvaluatedKey"],
                )
                items.extend(resp.get("Items", []))

        # Order by dueDate if present
        items.sort(key=lambda x: x.get("dueDate") or x.get("due") or "")

        return {
            "statusCode": 200,
            "headers": _cors_headers(),
            "body": json.dumps({"items": items, "count": len(items), "userId": user_id}),
        }
    except Exception:
        logger.exception("Failed to fetch bills")
        return {"statusCode": 500, "headers": _cors_headers(), "body": json.dumps({"error": "Internal server error"})}
