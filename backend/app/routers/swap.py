from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import (
    CreditTransaction,
    Notification,
    SkillExchange,
    SkillSwapListing,
    StudentProfile,
    User,
)
from ..schemas import (
    SkillExchangeProposeRequest,
    SkillSwapListingCreate,
    SkillSwapListingUpdate,
)
from ..security import require_role

router = APIRouter(prefix="/api/swap", tags=["Skill Swap Marketplace"])


def _ensure_student_profile(user: User, db: Session) -> StudentProfile:
    sp = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    if not sp:
        sp = StudentProfile(user_id=user.id, learning_credits=0, availability="Weekends")
        db.add(sp)
        db.commit()
        db.refresh(sp)
    return sp


def _serialize_listing(listing: SkillSwapListing, db: Session, current_user_id: int) -> dict:
    owner = listing.user
    sp = owner.student_profile if owner else None
    completed_count = (
        db.query(SkillExchange)
        .filter(
            SkillExchange.status == "completed",
            ((SkillExchange.proposer_id == listing.user_id) | (SkillExchange.recipient_id == listing.user_id)),
        )
        .count()
    )
    active_exchange = (
        db.query(SkillExchange)
        .filter(
            SkillExchange.listing_id == listing.id,
            SkillExchange.proposer_id == current_user_id,
            SkillExchange.status.in_(["pending", "accepted"]),
        )
        .first()
    )
    return {
        "id": listing.id,
        "user_id": listing.user_id,
        "student_name": owner.full_name if owner else "Student",
        "education": sp.education if sp else "",
        "skill_level": sp.skill_level if sp else "Developing",
        "learning_credits": sp.learning_credits if sp and sp.learning_credits is not None else 0,
        "completed_swaps": completed_count,
        "teach_skill": listing.teach_skill,
        "teach_level": listing.teach_level,
        "learn_skill": listing.learn_skill,
        "learn_level": listing.learn_level,
        "availability": listing.availability,
        "session_format": listing.session_format,
        "description": listing.description or "",
        "is_active": listing.is_active,
        "is_demo": listing.is_demo,
        "is_mine": listing.user_id == current_user_id,
        "has_active_proposal": active_exchange is not None,
        "created_at": listing.created_at.isoformat() if listing.created_at else None,
    }


def _serialize_exchange(ex: SkillExchange, current_user_id: int) -> dict:
    return {
        "id": ex.id,
        "listing_id": ex.listing_id,
        "proposer_id": ex.proposer_id,
        "proposer_name": ex.proposer.full_name if ex.proposer else "Student",
        "recipient_id": ex.recipient_id,
        "recipient_name": ex.recipient.full_name if ex.recipient else "Student",
        "offered_skill": ex.offered_skill,
        "requested_skill": ex.requested_skill,
        "proposed_schedule": ex.proposed_schedule,
        "message": ex.message or "",
        "status": ex.status,
        "proposer_confirmed": ex.proposer_confirmed,
        "recipient_confirmed": ex.recipient_confirmed,
        "credits_awarded": ex.credits_awarded,
        "credit_amount": ex.credit_amount,
        "direction": "outgoing" if ex.proposer_id == current_user_id else "incoming",
        "my_confirmed": ex.proposer_confirmed if ex.proposer_id == current_user_id else ex.recipient_confirmed,
        "partner_confirmed": ex.recipient_confirmed if ex.proposer_id == current_user_id else ex.proposer_confirmed,
        "created_at": ex.created_at.isoformat() if ex.created_at else None,
        "completed_at": ex.completed_at.isoformat() if ex.completed_at else None,
    }


@router.get("/listings")
def list_swap_listings(
    search: Optional[str] = None,
    skill: Optional[str] = None,
    level: Optional[str] = None,
    availability: Optional[str] = None,
    only_mine: bool = False,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    query = db.query(SkillSwapListing)
    if only_mine:
        query = query.filter(SkillSwapListing.user_id == current_user.id)
    else:
        query = query.filter(SkillSwapListing.is_active == True)

    if level and level != "all":
        query = query.filter(SkillSwapListing.teach_level == level)
    if availability and availability != "all":
        query = query.filter(SkillSwapListing.availability == availability)

    items = query.order_by(SkillSwapListing.created_at.desc()).all()
    search_q = (search or "").strip().lower()
    skill_q = (skill or "").strip().lower()

    results = []
    for item in items:
        if skill_q:
            if skill_q not in item.teach_skill.lower() and skill_q not in item.learn_skill.lower():
                continue
        if search_q:
            owner_name = item.user.full_name if item.user else ""
            haystack = f"{item.teach_skill} {item.learn_skill} {owner_name} {item.description or ''} {item.availability}".lower()
            if search_q not in haystack:
                continue
        results.append(_serialize_listing(item, db, current_user.id))
    return results


@router.post("/listings", status_code=status.HTTP_201_CREATED)
def create_swap_listing(
    payload: SkillSwapListingCreate,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    if payload.teach_skill.strip().lower() == payload.learn_skill.strip().lower():
        raise HTTPException(status_code=400, detail="Teach skill and learn skill must be different.")

    _ensure_student_profile(current_user, db)
    listing = SkillSwapListing(
        user_id=current_user.id,
        teach_skill=payload.teach_skill.strip(),
        teach_level=payload.teach_level,
        learn_skill=payload.learn_skill.strip(),
        learn_level=payload.learn_level,
        availability=payload.availability.strip(),
        session_format=payload.session_format.strip(),
        description=(payload.description or "").strip(),
        is_active=True,
        is_demo=False,
    )
    db.add(listing)
    db.commit()
    db.refresh(listing)
    return _serialize_listing(listing, db, current_user.id)


@router.put("/listings/{listing_id}")
def update_swap_listing(
    listing_id: int,
    payload: SkillSwapListingUpdate,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    listing = db.query(SkillSwapListing).filter(SkillSwapListing.id == listing_id).first()
    if not listing:
        raise HTTPException(status_code=404, detail="Skill swap listing not found.")
    if listing.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="You can only modify your own skill swap listings.")

    updates = payload.model_dump(exclude_unset=True)
    for k, v in updates.items():
        setattr(listing, k, v.strip() if isinstance(v, str) else v)
    db.commit()
    db.refresh(listing)
    return _serialize_listing(listing, db, current_user.id)


@router.delete("/listings/{listing_id}")
def delete_swap_listing(
    listing_id: int,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    listing = db.query(SkillSwapListing).filter(SkillSwapListing.id == listing_id).first()
    if not listing:
        raise HTTPException(status_code=404, detail="Skill swap listing not found.")
    if listing.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="You can only delete your own skill swap listings.")
    db.delete(listing)
    db.commit()
    return {"ok": True}


@router.get("/exchanges")
def list_exchanges(
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    exchanges = (
        db.query(SkillExchange)
        .filter((SkillExchange.proposer_id == current_user.id) | (SkillExchange.recipient_id == current_user.id))
        .order_by(SkillExchange.updated_at.desc())
        .all()
    )
    return [_serialize_exchange(ex, current_user.id) for ex in exchanges]


@router.post("/exchanges", status_code=status.HTTP_201_CREATED)
def propose_exchange(
    payload: SkillExchangeProposeRequest,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    listing = db.query(SkillSwapListing).filter(SkillSwapListing.id == payload.listing_id, SkillSwapListing.is_active == True).first()
    if not listing:
        raise HTTPException(status_code=404, detail="Active skill swap listing not found.")
    if listing.user_id == current_user.id:
        raise HTTPException(status_code=400, detail="You cannot propose a skill exchange with yourself.")

    existing = (
        db.query(SkillExchange)
        .filter(
            SkillExchange.listing_id == listing.id,
            SkillExchange.proposer_id == current_user.id,
            SkillExchange.status.in_(["pending", "accepted"]),
        )
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="You already have an active exchange proposal for this listing.")

    ex = SkillExchange(
        listing_id=listing.id,
        proposer_id=current_user.id,
        recipient_id=listing.user_id,
        offered_skill=payload.offered_skill.strip(),
        requested_skill=listing.teach_skill,
        proposed_schedule=payload.proposed_schedule.strip(),
        message=(payload.message or "").strip(),
        status="pending",
        credit_amount=10,
    )
    db.add(ex)
    db.add(
        Notification(
            user_id=listing.user_id,
            title="New Skill Swap Proposal",
            message=f"{current_user.full_name} wants to learn {listing.teach_skill} and teach {payload.offered_skill.strip()}.",
            link="/skill-swap",
        )
    )
    db.commit()
    db.refresh(ex)
    return _serialize_exchange(ex, current_user.id)


@router.post("/exchanges/{exchange_id}/accept")
def accept_exchange(
    exchange_id: int,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    ex = db.query(SkillExchange).filter(SkillExchange.id == exchange_id).first()
    if not ex:
        raise HTTPException(status_code=404, detail="Exchange not found.")
    if ex.recipient_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only the listing owner can accept this exchange.")
    if ex.status != "pending":
        raise HTTPException(status_code=400, detail=f"Cannot accept an exchange in '{ex.status}' state.")

    ex.status = "accepted"
    db.add(
        Notification(
            user_id=ex.proposer_id,
            title="Skill Swap Accepted!",
            message=f"{current_user.full_name} accepted your {ex.offered_skill} ↔ {ex.requested_skill} exchange.",
            link="/skill-swap",
        )
    )
    db.commit()
    db.refresh(ex)
    return _serialize_exchange(ex, current_user.id)


@router.post("/exchanges/{exchange_id}/decline")
def decline_exchange(
    exchange_id: int,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    ex = db.query(SkillExchange).filter(SkillExchange.id == exchange_id).first()
    if not ex:
        raise HTTPException(status_code=404, detail="Exchange not found.")
    if ex.recipient_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only the listing owner can decline this exchange.")
    if ex.status != "pending":
        raise HTTPException(status_code=400, detail=f"Cannot decline an exchange in '{ex.status}' state.")

    ex.status = "declined"
    db.add(
        Notification(
            user_id=ex.proposer_id,
            title="Skill Swap Declined",
            message=f"{current_user.full_name} declined your {ex.offered_skill} ↔ {ex.requested_skill} proposal.",
            link="/skill-swap",
        )
    )
    db.commit()
    db.refresh(ex)
    return _serialize_exchange(ex, current_user.id)


@router.post("/exchanges/{exchange_id}/cancel")
def cancel_exchange(
    exchange_id: int,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    ex = db.query(SkillExchange).filter(SkillExchange.id == exchange_id).first()
    if not ex:
        raise HTTPException(status_code=404, detail="Exchange not found.")
    if ex.proposer_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only the proposer can cancel this exchange.")
    if ex.status != "pending":
        raise HTTPException(status_code=400, detail=f"Cannot cancel an exchange in '{ex.status}' state.")

    ex.status = "cancelled"
    db.commit()
    db.refresh(ex)
    return _serialize_exchange(ex, current_user.id)


@router.post("/exchanges/{exchange_id}/confirm")
def confirm_exchange_completion(
    exchange_id: int,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    ex = db.query(SkillExchange).filter(SkillExchange.id == exchange_id).first()
    if not ex:
        raise HTTPException(status_code=404, detail="Exchange not found.")
    if current_user.id not in (ex.proposer_id, ex.recipient_id):
        raise HTTPException(status_code=403, detail="Only exchange participants can confirm completion.")
    if ex.status == "completed" or ex.credits_awarded:
        raise HTTPException(
            status_code=400,
            detail="This exchange is already completed and verified learning credits have already been awarded.",
        )
    if ex.status != "accepted":
        raise HTTPException(status_code=400, detail="Exchange must be accepted before confirming completion.")

    now = datetime.now(timezone.utc)
    if current_user.id == ex.proposer_id:
        if ex.proposer_confirmed:
            raise HTTPException(status_code=400, detail="You have already confirmed completion. Waiting for partner.")
        ex.proposer_confirmed = True
        ex.proposer_confirmed_at = now
    else:
        if ex.recipient_confirmed:
            raise HTTPException(status_code=400, detail="You have already confirmed completion. Waiting for partner.")
        ex.recipient_confirmed = True
        ex.recipient_confirmed_at = now

    # Award verified learning credits ONLY when both participants confirm and credits_awarded is False
    if ex.proposer_confirmed and ex.recipient_confirmed and not ex.credits_awarded:
        ex.status = "completed"
        ex.completed_at = now
        ex.credits_awarded = True

        reason = f"Verified Skill Swap completed: {ex.offered_skill} ↔ {ex.requested_skill}"
        for uid in (ex.proposer_id, ex.recipient_id):
            existing_tx = (
                db.query(CreditTransaction)
                .filter(CreditTransaction.user_id == uid, CreditTransaction.exchange_id == ex.id)
                .first()
            )
            if not existing_tx:
                sp = db.query(StudentProfile).filter(StudentProfile.user_id == uid).first()
                if not sp:
                    sp = StudentProfile(user_id=uid, learning_credits=0)
                    db.add(sp)
                    db.flush()
                sp.learning_credits = (sp.learning_credits or 0) + ex.credit_amount
                db.add(
                    CreditTransaction(
                        user_id=uid,
                        exchange_id=ex.id,
                        amount=ex.credit_amount,
                        tx_type="skill_swap_completion",
                        reason=reason,
                    )
                )
            db.add(
                Notification(
                    user_id=uid,
                    title=f"+{ex.credit_amount} Learning Credits Awarded!",
                    message=reason,
                    link="/skill-swap",
                )
            )

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=400, detail="Credits for this exchange were already awarded.")

    db.refresh(ex)
    return _serialize_exchange(ex, current_user.id)


@router.get("/credits")
def get_credit_summary(
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    sp = _ensure_student_profile(current_user, db)
    txs = (
        db.query(CreditTransaction)
        .filter(CreditTransaction.user_id == current_user.id)
        .order_by(CreditTransaction.created_at.desc())
        .all()
    )
    completed_count = (
        db.query(SkillExchange)
        .filter(
            SkillExchange.status == "completed",
            ((SkillExchange.proposer_id == current_user.id) | (SkillExchange.recipient_id == current_user.id)),
        )
        .count()
    )
    return {
        "credit_balance": sp.learning_credits or 0,
        "completed_exchanges": completed_count,
        "transactions": [
            {
                "id": t.id,
                "exchange_id": t.exchange_id,
                "amount": t.amount,
                "tx_type": t.tx_type,
                "reason": t.reason,
                "created_at": t.created_at.isoformat() if t.created_at else None,
            }
            for t in txs
        ],
    }
