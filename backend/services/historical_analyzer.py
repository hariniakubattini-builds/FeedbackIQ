"""Historical period-over-period comparison calculated from SQLite timestamps."""

from collections import defaultdict
from datetime import datetime, timedelta
from typing import Any, Optional

from backend.database.operations import list_feedback_records


def _pct_change(current: float, previous: float) -> float:
    if previous == 0:
        return 100.0 if current > 0 else 0.0
    return round(((current - previous) / previous) * 100, 1)


def _sentiment_stats(records: list[dict[str, Any]]) -> dict[str, float]:
    analyzed = [r for r in records if r.get("sentiment")]
    total = len(analyzed)
    if total == 0:
        return {"pos_pct": 0.0, "neg_pct": 0.0}
    pos = sum(1 for r in analyzed if str(r["sentiment"]).lower() == "positive")
    neg = sum(1 for r in analyzed if str(r["sentiment"]).lower() == "negative")
    return {
        "pos_pct": round((pos / total) * 100, 1),
        "neg_pct": round((neg / total) * 100, 1),
    }


def compute_historical_comparison(
    user_id: int,
    period: str = "month",
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
) -> dict[str, Any]:
    records = list_feedback_records(user_id=user_id)
    if not records:
        return {
            "period": period,
            "current_label": "Current",
            "previous_label": "Previous",
            "metrics": {
                "current_volume": 0,
                "previous_volume": 0,
                "volume_change_pct": 0.0,
                "positive_change_pct": 0.0,
                "negative_change_pct": 0.0,
                "current_positive_pct": 0.0,
                "previous_positive_pct": 0.0,
            },
            "series": [],
            "issue_comparison": [],
            "improvements": [],
            "deteriorations": [],
        }

    dated = []
    for r in records:
        try:
            dt = datetime.strptime(str(r["date"])[:10], "%Y-%m-%d").date()
            dated.append((dt, r))
        except ValueError:
            continue

    if not dated:
        dated = [(datetime.utcnow().date(), r) for r in records]

    max_dt = max(dt for dt, _ in dated)
    window_days = 7 if period == "week" else 30

    if period == "custom" and start_date and end_date:
        try:
            c_start = datetime.strptime(start_date[:10], "%Y-%m-%d").date()
            c_end = datetime.strptime(end_date[:10], "%Y-%m-%d").date()
            span = max(1, (c_end - c_start).days + 1)
            p_end = c_start - timedelta(days=1)
            p_start = p_end - timedelta(days=span - 1)
        except ValueError:
            c_end = max_dt
            c_start = c_end - timedelta(days=window_days - 1)
            p_end = c_start - timedelta(days=1)
            p_start = p_end - timedelta(days=window_days - 1)
    else:
        c_end = max_dt
        c_start = c_end - timedelta(days=window_days - 1)
        p_end = c_start - timedelta(days=1)
        p_start = p_end - timedelta(days=window_days - 1)

    current_records = [r for dt, r in dated if c_start <= dt <= c_end]
    previous_records = [r for dt, r in dated if p_start <= dt <= p_end]

    c_vol = len(current_records)
    p_vol = len(previous_records)
    c_sent = _sentiment_stats(current_records)
    p_sent = _sentiment_stats(previous_records)

    # Build aligned step series (buckets across the window)
    buckets = 6 if window_days >= 14 else 7
    bucket_len = max(1, ((c_end - c_start).days + 1) // buckets)
    series = []
    for i in range(buckets):
        cs = c_start + timedelta(days=i * bucket_len)
        ce = c_end if i == buckets - 1 else cs + timedelta(days=bucket_len - 1)
        ps = p_start + timedelta(days=i * bucket_len)
        pe = p_end if i == buckets - 1 else ps + timedelta(days=bucket_len - 1)

        c_cnt = sum(1 for dt, r in dated if cs <= dt <= ce)
        p_cnt = sum(1 for dt, r in dated if ps <= dt <= pe)
        series.append({"label": f"Step {i + 1}", "current": c_cnt, "previous": p_cnt})

    # Issue frequency comparison
    c_issues: dict[str, int] = defaultdict(int)
    p_issues: dict[str, int] = defaultdict(int)
    for r in current_records:
        if r.get("customer_issue") and str(r["customer_issue"]).lower() not in {"none", "no issue", ""}:
            c_issues[r["customer_issue"]] += 1
    for r in previous_records:
        if r.get("customer_issue") and str(r["customer_issue"]).lower() not in {"none", "no issue", ""}:
            p_issues[r["customer_issue"]] += 1

    all_issue_names = sorted(
        set(c_issues.keys()) | set(p_issues.keys()),
        key=lambda k: -(c_issues[k] + p_issues[k]),
    )
    issue_comparison = []
    improvements = []
    deteriorations = []

    for name in all_issue_names[:8]:
        cc = c_issues[name]
        pc = p_issues[name]
        chg = _pct_change(cc, pc)
        issue_comparison.append({"issue_name": name, "current_count": cc, "previous_count": pc})
        if cc < pc:
            improvements.append(
                {"issue_name": name, "current_count": cc, "previous_count": pc, "change_pct": chg}
            )
        elif cc > pc:
            deteriorations.append(
                {"issue_name": name, "current_count": cc, "previous_count": pc, "change_pct": chg}
            )

    return {
        "period": period,
        "current_label": f"{c_start.strftime('%b %d')} – {c_end.strftime('%b %d')}",
        "previous_label": f"{p_start.strftime('%b %d')} – {p_end.strftime('%b %d')}",
        "metrics": {
            "current_volume": c_vol,
            "previous_volume": p_vol,
            "volume_change_pct": _pct_change(c_vol, p_vol),
            "positive_change_pct": round(c_sent["pos_pct"] - p_sent["pos_pct"], 1),
            "negative_change_pct": round(c_sent["neg_pct"] - p_sent["neg_pct"], 1),
            "current_positive_pct": c_sent["pos_pct"],
            "previous_positive_pct": p_sent["pos_pct"],
        },
        "series": series,
        "issue_comparison": issue_comparison,
        "improvements": improvements,
        "deteriorations": deteriorations,
    }
