#!/usr/bin/env python
"""Simple script to run Alembic migrations."""
import subprocess
import sys
import os

# Change to backend directory
os.chdir(os.path.dirname(os.path.abspath(__file__)))

# Run alembic upgrade
result = subprocess.run([sys.executable, "-m", "alembic", "upgrade", "head"], cwd=".")
sys.exit(result.returncode)
