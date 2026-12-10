import logging
import tempfile
from pathlib import Path

from django.core.management import call_command
from django.db import OperationalError, ProgrammingError

logger = logging.getLogger(__name__)

DEMO_USERNAMES = (
    "admin",
    "abhishek",
    "akashpatil",
    "test.student.flow@college.edu",
    "rohit",
)


def _needs_seed() -> bool:
    from django.contrib.auth import get_user_model

    User = get_user_model()
    try:
        existing = set(
            User.objects.filter(username__in=DEMO_USERNAMES).values_list("username", flat=True)
        )
        return len(existing) < len(DEMO_USERNAMES)
    except (OperationalError, ProgrammingError):
        return True


def _run_bootstrap() -> None:
    from django.contrib.auth import get_user_model

    User = get_user_model()
    needs_migrate = False
    try:
        User.objects.exists()
    except (OperationalError, ProgrammingError):
        needs_migrate = True

    if needs_migrate:
        logger.info("Running automatic database migrations on startup...")
        call_command("migrate", interactive=False, verbosity=1)

    if _needs_seed():
        logger.info("Seeding demo accounts on startup...")
        call_command("seed_demo_data")


def ensure_database_ready() -> None:
    """Idempotently migrate and seed demo data when booting in fresh environments."""
    if not _needs_seed():
        return

    lock_path = Path(tempfile.gettempdir()) / "sms_db_bootstrap.lock"
    try:
        import fcntl

        with open(lock_path, "w") as lock_file:
            fcntl.flock(lock_file.fileno(), fcntl.LOCK_EX)
            try:
                _run_bootstrap()
            finally:
                fcntl.flock(lock_file.fileno(), fcntl.LOCK_UN)
    except ImportError:
        # fcntl is unavailable on Windows
        _run_bootstrap()
    except Exception:
        logger.exception("Automatic database bootstrap encountered an error.")
