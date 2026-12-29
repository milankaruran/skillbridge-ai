from sqlalchemy import text
from sqlalchemy.engine import Engine


def run_migrations(engine: Engine) -> None:
    """
    Lightweight, idempotent schema migrations for existing SQLite databases.
    Ensures newly added columns on existing tables exist before ORM queries run.
    """
    with engine.begin() as conn:
        dialect = engine.dialect.name
        if dialect == "sqlite":
            cols = {
                row[1]
                for row in conn.execute(text("PRAGMA table_info(student_profiles)")).fetchall()
            }
            if cols:
                if "learning_credits" not in cols:
                    conn.execute(
                        text("ALTER TABLE student_profiles ADD COLUMN learning_credits INTEGER DEFAULT 0")
                    )
                if "availability" not in cols:
                    conn.execute(
                        text("ALTER TABLE student_profiles ADD COLUMN availability VARCHAR(80) DEFAULT 'Weekends'")
                    )

            course_cols = {
                row[1]
                for row in conn.execute(text("PRAGMA table_info(courses)")).fetchall()
            }
            if course_cols and "video_url" not in course_cols:
                conn.execute(
                    text("ALTER TABLE courses ADD COLUMN video_url VARCHAR(500) DEFAULT ''")
                )

            enroll_cols = {
                row[1]
                for row in conn.execute(text("PRAGMA table_info(enrollments)")).fetchall()
            }
            if enroll_cols and "video_progress" not in enroll_cols:
                conn.execute(
                    text("ALTER TABLE enrollments ADD COLUMN video_progress TEXT DEFAULT '{}'")
                )

            mq_cols = {
                row[1]
                for row in conn.execute(text("PRAGMA table_info(module_quizzes)")).fetchall()
            }
            if mq_cols:
                if "source_hash" not in mq_cols:
                    conn.execute(text("ALTER TABLE module_quizzes ADD COLUMN source_hash VARCHAR(64) DEFAULT ''"))
                if "generation_mode" not in mq_cols:
                    conn.execute(text("ALTER TABLE module_quizzes ADD COLUMN generation_mode VARCHAR(50) DEFAULT 'content_analyzer'"))
