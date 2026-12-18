"""Structured SQLite CRUD operations for FeedbackIQ."""

from datetime import datetime, timedelta
from typing import Any, Optional
from backend.database.connection import db_session


def ping_database() -> bool:
    """Verify SQLite connectivity."""
    with db_session() as conn:
        row = conn.execute("SELECT 1 AS ok").fetchone()
        return bool(row and row["ok"] == 1)


# --- Users ---

def create_user(full_name: str, email: str, password_hash: str, role: str = "Product Lead") -> dict[str, Any]:
    with db_session() as conn:
        cur = conn.execute(
            """
            INSERT INTO users (full_name, email, password_hash, role)
            VALUES (?, ?, ?, ?)
            """,
            (full_name, email.lower().strip(), password_hash, role),
        )
        user_id = cur.lastrowid
        row = conn.execute(
            "SELECT id, full_name, email, role, created_at FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()
        return dict(row)


def get_user_by_email(email: str) -> Optional[dict[str, Any]]:
    with db_session() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE email = ?",
            (email.lower().strip(),),
        ).fetchone()
        return dict(row) if row else None


def get_user_by_id(user_id: int) -> Optional[dict[str, Any]]:
    with db_session() as conn:
        row = conn.execute(
            "SELECT id, full_name, email, role, created_at FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()
        return dict(row) if row else None


def update_user_profile(user_id: int, full_name: str, role: str) -> Optional[dict[str, Any]]:
    with db_session() as conn:
        conn.execute(
            "UPDATE users SET full_name = ?, role = ? WHERE id = ?",
            (full_name, role, user_id),
        )
        row = conn.execute(
            "SELECT id, full_name, email, role, created_at FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()
        return dict(row) if row else None


def update_user_password(user_id: int, password_hash: str) -> None:
    with db_session() as conn:
        conn.execute(
            "UPDATE users SET password_hash = ? WHERE id = ?",
            (password_hash, user_id),
        )


# --- Datasets & Feedback Records ---

def insert_dataset_with_records(
    user_id: int,
    filename: str,
    records: list[dict[str, Any]],
    is_sample: bool = False,
) -> int:
    with db_session() as conn:
        cur = conn.execute(
            """
            INSERT INTO datasets (user_id, filename, row_count, is_sample)
            VALUES (?, ?, ?, ?)
            """,
            (user_id, filename, len(records), 1 if is_sample else 0),
        )
        dataset_id = cur.lastrowid

        rows_to_insert = [
            (
                user_id,
                dataset_id,
                r["feedback_id"],
                r.get("customer_id", ""),
                r["feedback_text"],
                r["date"],
                r.get("source", "General"),
                r.get("product", "Core"),
                1 if is_sample else 0,
            )
            for r in records
        ]
        conn.executemany(
            """
            INSERT INTO feedback_records
            (user_id, dataset_id, feedback_id, customer_id, feedback_text, date, source, product, is_sample)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            rows_to_insert,
        )
        return int(dataset_id)


def list_datasets(user_id: int) -> list[dict[str, Any]]:
    with db_session() as conn:
        rows = conn.execute(
            "SELECT * FROM datasets WHERE user_id = ? ORDER BY id DESC",
            (user_id,),
        ).fetchall()
        return [dict(r) for r in rows]


def _range_cutoff(range_key: Optional[str]) -> Optional[str]:
    if not range_key or range_key == "all":
        return None
    days_map = {"7d": 7, "30d": 30, "90d": 90}
    days = days_map.get(range_key)
    if not days:
        return None
    # Anchor to the latest feedback date if dataset dates are in a specific window, or today
    return (datetime.utcnow() - timedelta(days=days)).strftime("%Y-%m-%d")


def list_feedback_records(
    user_id: int,
    dataset_id: Optional[int] = None,
    range_key: Optional[str] = None,
    source: Optional[str] = None,
    search: Optional[str] = None,
    unanalyzed_only: bool = False,
) -> list[dict[str, Any]]:
    with db_session() as conn:
        query = """
            SELECT
                fr.*,
                ar.sentiment,
                ar.main_topic,
                ar.customer_issue,
                ar.severity,
                ar.emotion,
                ar.summary,
                ar.provider AS analysis_provider
            FROM feedback_records fr
            LEFT JOIN analysis_results ar ON ar.record_id = fr.id
            WHERE fr.user_id = ?
        """
        params: list[Any] = [user_id]

        if dataset_id is not None:
            query += " AND fr.dataset_id = ?"
            params.append(dataset_id)
        if source:
            query += " AND fr.source = ?"
            params.append(source)
        if search:
            like = f"%{search.strip()}%"
            query += " AND (fr.feedback_text LIKE ? OR COALESCE(ar.customer_issue, '') LIKE ? OR COALESCE(ar.main_topic, '') LIKE ?)"
            params.extend([like, like, like])
        if unanalyzed_only:
            query += " AND ar.id IS NULL"

        if range_key and range_key != "all":
            max_row = conn.execute(
                "SELECT MAX(date) AS max_date FROM feedback_records WHERE user_id = ?",
                (user_id,),
            ).fetchone()
            if max_row and max_row["max_date"]:
                try:
                    anchor = datetime.strptime(max_row["max_date"][:10], "%Y-%m-%d")
                    days = {"7d": 7, "30d": 30, "90d": 90}.get(range_key)
                    if days:
                        cutoff = (anchor - timedelta(days=days)).strftime("%Y-%m-%d")
                        query += " AND fr.date >= ?"
                        params.append(cutoff)
                except ValueError:
                    pass

        query += " ORDER BY fr.date DESC, fr.id DESC"
        rows = conn.execute(query, params).fetchall()
        return [dict(r) for r in rows]


def get_feedback_by_id(user_id: int, record_id: int) -> Optional[dict[str, Any]]:
    with db_session() as conn:
        row = conn.execute(
            """
            SELECT
                fr.*,
                ar.sentiment,
                ar.main_topic,
                ar.customer_issue,
                ar.severity,
                ar.emotion,
                ar.summary,
                ar.provider AS analysis_provider
            FROM feedback_records fr
            LEFT JOIN analysis_results ar ON ar.record_id = fr.id
            WHERE fr.user_id = ? AND fr.id = ?
            """,
            (user_id, record_id),
        ).fetchone()
        return dict(row) if row else None


def clear_user_data(user_id: int, scope: str = "all") -> None:
    with db_session() as conn:
        if scope == "sample":
            conn.execute("DELETE FROM feedback_records WHERE user_id = ? AND is_sample = 1", (user_id,))
            conn.execute("DELETE FROM datasets WHERE user_id = ? AND is_sample = 1", (user_id,))
        else:
            conn.execute("DELETE FROM analysis_results WHERE user_id = ?", (user_id,))
            conn.execute("DELETE FROM feedback_records WHERE user_id = ?", (user_id,))
            conn.execute("DELETE FROM datasets WHERE user_id = ?", (user_id,))
            conn.execute("DELETE FROM issues WHERE user_id = ?", (user_id,))
            conn.execute("DELETE FROM recommendations WHERE user_id = ?", (user_id,))
            conn.execute("DELETE FROM actions WHERE user_id = ?", (user_id,))
            conn.execute("DELETE FROM memory_logs WHERE user_id = ?", (user_id,))


# --- Analysis, Issues, Recommendations ---

def save_analysis_results(user_id: int, dataset_id: int, items: list[dict[str, Any]], provider: str) -> int:
    with db_session() as conn:
        rows = [
            (
                user_id,
                int(item["record_id"]),
                dataset_id,
                item["sentiment"],
                item["main_topic"],
                item["customer_issue"],
                item["severity"],
                item["emotion"],
                item["summary"],
                provider,
            )
            for item in items
        ]
        conn.executemany(
            """
            INSERT OR REPLACE INTO analysis_results
            (user_id, record_id, dataset_id, sentiment, main_topic, customer_issue, severity, emotion, summary, provider)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            rows,
        )
        return len(rows)


def replace_issues_and_recommendations(
    user_id: int,
    dataset_id: Optional[int],
    issues: list[dict[str, Any]],
    recommendations: list[dict[str, Any]],
) -> None:
    with db_session() as conn:
        conn.execute("DELETE FROM issues WHERE user_id = ?", (user_id,))
        if issues:
            conn.executemany(
                """
                INSERT INTO issues (user_id, dataset_id, issue_name, frequency, severity, priority, share_pct)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                [
                    (
                        user_id,
                        dataset_id,
                        i["issue_name"],
                        int(i["frequency"]),
                        i.get("severity", "Medium"),
                        i.get("priority", "Medium"),
                        float(i.get("share_pct", 0.0)),
                    )
                    for i in issues
                ],
            )
        if recommendations:
            conn.execute("DELETE FROM recommendations WHERE user_id = ?", (user_id,))
            conn.executemany(
                """
                INSERT INTO recommendations
                (user_id, dataset_id, problem_identified, supporting_evidence, suggested_improvement, priority, expected_impact, related_issue)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                [
                    (
                        user_id,
                        dataset_id,
                        r["problem_identified"],
                        r.get("supporting_evidence", ""),
                        r["suggested_improvement"],
                        r.get("priority", "Medium"),
                        r.get("expected_impact", ""),
                        r.get("related_issue", ""),
                    )
                    for r in recommendations
                ],
            )


def list_recommendations(user_id: int) -> list[dict[str, Any]]:
    with db_session() as conn:
        rows = conn.execute(
            "SELECT * FROM recommendations WHERE user_id = ? ORDER BY id DESC",
            (user_id,),
        ).fetchall()
        return [dict(r) for r in rows]


# --- Actions CRUD ---

def list_actions(
    user_id: int,
    priority: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
) -> list[dict[str, Any]]:
    with db_session() as conn:
        query = "SELECT * FROM actions WHERE user_id = ?"
        params: list[Any] = [user_id]
        if priority:
            query += " AND LOWER(priority) = LOWER(?)"
            params.append(priority)
        if status:
            query += " AND LOWER(status) = LOWER(?)"
            params.append(status)
        if search:
            like = f"%{search.strip()}%"
            query += " AND (title LIKE ? OR description LIKE ? OR related_issue LIKE ?)"
            params.extend([like, like, like])
        query += " ORDER BY id DESC"
        rows = conn.execute(query, params).fetchall()
        return [dict(r) for r in rows]


def create_action(user_id: int, data: dict[str, Any]) -> dict[str, Any]:
    with db_session() as conn:
        cur = conn.execute(
            """
            INSERT INTO actions (user_id, title, description, priority, status, assignee, due_date, related_issue)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                data["title"],
                data.get("description", ""),
                data.get("priority", "Medium"),
                data.get("status", "pending"),
                data.get("assignee") or "",
                data.get("due_date") or "",
                data.get("related_issue") or "",
            ),
        )
        row = conn.execute("SELECT * FROM actions WHERE id = ?", (cur.lastrowid,)).fetchone()
        return dict(row)


def update_action(user_id: int, action_id: int, updates: dict[str, Any]) -> Optional[dict[str, Any]]:
    allowed = {"title", "description", "priority", "status", "assignee", "due_date", "related_issue"}
    fields = {k: v for k, v in updates.items() if k in allowed and v is not None}
    if not fields:
        with db_session() as conn:
            row = conn.execute(
                "SELECT * FROM actions WHERE id = ? AND user_id = ?",
                (action_id, user_id),
            ).fetchone()
            return dict(row) if row else None

    set_clause = ", ".join(f"{k} = ?" for k in fields) + ", updated_at = CURRENT_TIMESTAMP"
    values = list(fields.values()) + [action_id, user_id]
    with db_session() as conn:
        cur = conn.execute(
            f"UPDATE actions SET {set_clause} WHERE id = ? AND user_id = ?",
            values,
        )
        if cur.rowcount == 0:
            return None
        row = conn.execute("SELECT * FROM actions WHERE id = ?", (action_id,)).fetchone()
        return dict(row) if row else None


def delete_action(user_id: int, action_id: int) -> bool:
    with db_session() as conn:
        cur = conn.execute(
            "DELETE FROM actions WHERE id = ? AND user_id = ?",
            (action_id, user_id),
        )
        return cur.rowcount > 0


# --- Memory Logs ---

def add_memory_log(
    user_id: int,
    category: str,
    content: str,
    stored_in_hindsight: bool,
    hindsight_status: str,
) -> dict[str, Any]:
    with db_session() as conn:
        cur = conn.execute(
            """
            INSERT INTO memory_logs (user_id, category, content, stored_in_hindsight, hindsight_status)
            VALUES (?, ?, ?, ?, ?)
            """,
            (user_id, category, content, 1 if stored_in_hindsight else 0, hindsight_status),
        )
        row = conn.execute("SELECT * FROM memory_logs WHERE id = ?", (cur.lastrowid,)).fetchone()
        return dict(row)


def list_memory_logs(user_id: int, limit: int = 30) -> list[dict[str, Any]]:
    with db_session() as conn:
        rows = conn.execute(
            "SELECT * FROM memory_logs WHERE user_id = ? ORDER BY id DESC LIMIT ?",
            (user_id, limit),
        ).fetchall()
        return [dict(r) for r in rows]
