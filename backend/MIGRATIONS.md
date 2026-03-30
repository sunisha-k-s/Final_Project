# Database Migrations Guide

## To Apply Pending Migrations

Run the following command in the backend directory:

```bash
alembic upgrade head
```

### Alternative Methods

**Using Python script:**
```bash
python run_migrations.py
```

**Using the main.py auto-creation (development only):**
The `Base.metadata.create_all()` in `app/main.py` will create tables but won't handle column additions. Use Alembic for production migrations.

## Migration Status

- **add_ktu_id_to_student_profile** - Pending
  - Adds `ktu_id` column to `student_profiles` table
  - Run this after the next backend restart to enable KTU ID support

## Steps to Enable KTU ID

1. Restart the backend (changes to models are loaded)
2. Run: `alembic upgrade head`
3. Reload the frontend
4. New student registrations can include KTU ID

## Checking Migration History

```bash
alembic history
```

## Current vs Model State

The StudentProfile model currently does NOT include `ktu_id` in the code to avoid database errors. After the migration is applied, update `app/models/student_profile.py` to add:

```python
ktu_id = Column(String, nullable=True, default=None)
```

Then restart the backend.
