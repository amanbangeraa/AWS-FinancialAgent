"""
Transactions API Lambda
Purpose: Serve GET /transactions for the frontend
Query params:
  - userId (required)
  - days (optional, default 30) limits to recent items by timestamp if available

Response shape:
  statusCode, headers (with CORS), body: { items: [...], count, userId, days }
"""

from __future__ import annotations

import json
import os
import logging
from datetime import datetime, timedelta
from typing import Any, Dict, List

import boto3
from boto3.dynamodb.conditions import Key, Attr

logger = logging.getLogger()
logger.setLevel(logging.INFO)

DYNAMODB_REGION = os.environ.get("DYNAMODB_REGION", "us-east-1")
TRANSACTIONS_TABLE = os.environ.get("DYNAMODB_TRANSACTIONS_TABLE", "FinancialAgent_Transactions")

dynamodb = boto3.resource("dynamodb", region_name=DYNAMODB_REGION)


def _cors_headers():
    return {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type,Authorization",
        "Access-Control-Allow-Methods": "GET,OPTIONS",
    }


def _parse_params(event: Dict[str, Any]) -> tuple[str | None, int]:
    qs = event.get("queryStringParameters") or {}
    user_id = (qs.get("userId") or "").strip()
    days_raw = qs.get("days") or "30"
    try:
        days = max(1, min(int(days_raw), 365))
    except Exception:
        days = 30
    return (user_id if user_id else None), days


def _fetch_transactions(user_id: str, days: int) -> List[Dict[str, Any]]:
    table = dynamodb.Table(TRANSACTIONS_TABLE)

    # Query by partition key (userId). Sort key schema may vary; apply time filter as FilterExpression if 'timestamp' exists
    try:
        response = table.query(
            KeyConditionExpression=Key("userId").eq(user_id)
        )
        items = response.get("Items", [])
        while "LastEvaluatedKey" in response:
            response = table.query(
                KeyConditionExpression=Key("userId").eq(user_id),
                ExclusiveStartKey=response["LastEvaluatedKey"],
            )
            items.extend(response.get("Items", []))
    except Exception as e:
        logger.error(f"DynamoDB query failed, falling back to scan: {e}")
        # Fallback to scan (slower) if table schema prevents query
        response = table.scan(
            FilterExpression=Attr("userId").eq(user_id)
        )
        items = response.get("Items", [])
        while "LastEvaluatedKey" in response:
            response = table.scan(
                FilterExpression=Attr("userId").eq(user_id),
                ExclusiveStartKey=response["LastEvaluatedKey"],
            )
            items.extend(response.get("Items", []))

    # Optional recent days filter using 'timestamp' field if present
    cutoff_iso = (datetime.utcnow() - timedelta(days=days)).isoformat()
    filtered: List[Dict[str, Any]] = []
    for it in items:
        ts = it.get("timestamp") or it.get("date")
        if not ts:
            filtered.append(it)
            continue
        try:
            # Normalize to ISO string comparable; allow 'YYYY-MM-DD' or full ISO
            ts_iso = ts if len(ts) > 10 else f"{ts}T00:00:00Z"
            if ts_iso >= cutoff_iso:
                filtered.append(it)
        except Exception:
            filtered.append(it)

    # Sort descending by timestamp/date if available
    def _sort_key(x: Dict[str, Any]):
        v = x.get("timestamp") or x.get("date") or ""
        return v

    filtered.sort(key=_sort_key, reverse=True)
    return filtered


def lambda_handler(event: Dict[str, Any], context: Any) -> Dict[str, Any]:
    logger.info(f"Received event: {json.dumps(event)[:500]}")
    user_id, days = _parse_params(event)
    if not user_id:
        return {
            "statusCode": 400,
            "headers": _cors_headers(),
            "body": json.dumps({"error": "Missing required query param: userId"}),
        }

    try:
        items = _fetch_transactions(user_id, days)
        return {
            "statusCode": 200,
            "headers": _cors_headers(),
            "body": json.dumps({
                "items": items,
                "count": len(items),
                "userId": user_id,
                "days": days,
            }),
        }
    except Exception as e:
        logger.exception("Failed to fetch transactions")
        return {
            "statusCode": 500,
            "headers": _cors_headers(),
            "body": json.dumps({"error": "Internal server error"}),
        }
