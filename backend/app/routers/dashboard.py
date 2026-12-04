from __future__ import annotations

from fastapi import APIRouter, Query

from app.services import analytics

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])

@router.get("/overview")
async def overview() -> dict:

    return analytics.compute_overview()

@router.get("/events")
async def events(limit: int = Query(default=50, ge=1, le=500)) -> dict:
    return {"events": analytics.recent_events(limit=limit)}

@router.get("/dwell")
async def dwell() -> dict:

    return analytics.compute_dwell_times(analytics.load_events())

@router.get("/summary")
async def summary() -> dict:

    ov = analytics.compute_overview()
    return {
        "status": "live",
        "total_requests": ov["totals"]["requests"],
        "attacks_detected": ov["totals"]["attacks_detected"],
        "attack_rate": ov["totals"]["attack_rate"],
        "verdict_breakdown": ov["verdict_breakdown"],
        "routing_breakdown": ov["routing_breakdown"],
        "tier_breakdown": ov["tier_breakdown"],
        "taxonomy_breakdown": {t["taxonomy"]: t["count"] for t in ov["taxonomy_breakdown"]},
    }
