"""Create the throwaway SIMULATED member used by `npm run capture`. Run from the repo root with the project venv:

    .venv\Scripts\python demo-video\scripts\make_demo_member.py

It adds one extra user, `demo_member`, licensed for all four products, next to the three demo users (which are not touched).
The generated password is written only to demo-video/scratch/demo_member.txt (git-ignored), never printed.
Remove the user afterwards from the admin page if you do not want it.
"""
import secrets
import sys
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
load_dotenv(ROOT / ".env")

from src.access import open_store  # noqa: E402
from src.auth import hash_password  # noqa: E402
from src.llm import load_config  # noqa: E402

cfg = load_config()
store = open_store(cfg)
admin = next(u["user"] for u in cfg["auth"]["demo_users"] if u["role"] == "admin")
user = "demo_member"
if store.password_hash(user) is not None:
    sys.exit("demo_member already exists; leaving it alone")
store.add_user(admin, user, "member")
for product in ("kubernetes", "postgres", "kafka", "github"):
    store.grant(admin, user, product)
password = secrets.token_urlsafe(14)
store.set_password_hash(user, hash_password(password))
out = ROOT / "demo-video" / "scratch" / "demo_member.txt"
out.parent.mkdir(exist_ok=True)
out.write_text(f"{user}\n{password}\n")
print(f"created {user} (licenses: all 4 products); password saved to {out.relative_to(ROOT)}")
