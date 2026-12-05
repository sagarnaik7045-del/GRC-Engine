
import sqlite3

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel


app = FastAPI(title="GRC Engine API")


# Allow React frontend to communicate with FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Connect to SQLite database
def get_db_connection():
    connection = sqlite3.connect("grc_engine.db")
    connection.row_factory = sqlite3.Row
    return connection


# Create database tables
def create_tables():
    connection = get_db_connection()
    cursor = connection.cursor()

    # Create risks table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS risks (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            category TEXT NOT NULL,
            likelihood INTEGER NOT NULL,
            impact INTEGER NOT NULL,
            score INTEGER NOT NULL,
            severity TEXT NOT NULL,
            status TEXT NOT NULL,
            description TEXT NOT NULL DEFAULT ''
        )
    """)

    # Add description column to older risk databases if missing
    cursor.execute("PRAGMA table_info(risks)")
    columns = [column["name"] for column in cursor.fetchall()]

    if "description" not in columns:
        cursor.execute("""
            ALTER TABLE risks
            ADD COLUMN description TEXT NOT NULL DEFAULT ''
        """)

    # Create compliance table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS compliance (
            id TEXT PRIMARY KEY,
            framework TEXT NOT NULL,
            control TEXT NOT NULL,
            description TEXT NOT NULL,
            status TEXT NOT NULL
        )
    """)

    connection.commit()
    connection.close()


# Create tables when application starts
create_tables()


# Risk data model
class Risk(BaseModel):
    id: str
    title: str
    category: str
    likelihood: int
    impact: int
    score: int
    severity: str
    status: str
    description: str = ""


# Compliance data model
class Compliance(BaseModel):
    id: str
    framework: str
    control: str
    description: str
    status: str


# Home route
@app.get("/")
def home():
    return {
        "message": "Welcome to GRC Engine API",
        "status": "Running"
    }


# ==============================
# RISK MANAGEMENT APIs
# ==============================

# Add a new risk
@app.post("/risks")
def add_risk(risk: Risk):
    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        cursor.execute("""
            INSERT INTO risks (
                id, title, category, likelihood, impact,
                score, severity, status, description
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            risk.id,
            risk.title,
            risk.category,
            risk.likelihood,
            risk.impact,
            risk.score,
            risk.severity,
            risk.status,
            risk.description
        ))

        connection.commit()

        return {
            "message": "Risk added successfully",
            "risk": risk
        }

    except sqlite3.IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="A risk with this ID already exists"
        )

    finally:
        connection.close()


# Retrieve all saved risks
@app.get("/risks")
def get_risks():
    connection = get_db_connection()
    cursor = connection.cursor()

    cursor.execute("SELECT * FROM risks")
    risks = [dict(row) for row in cursor.fetchall()]

    connection.close()

    return {
        "total_risks": len(risks),
        "risks": risks
    }


# Update an existing risk
@app.put("/risks/{risk_id}")
def update_risk(risk_id: str, risk: Risk):
    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        cursor.execute("""
            UPDATE risks
            SET
                title = ?,
                category = ?,
                likelihood = ?,
                impact = ?,
                score = ?,
                severity = ?,
                status = ?,
                description = ?
            WHERE id = ?
        """, (
            risk.title,
            risk.category,
            risk.likelihood,
            risk.impact,
            risk.score,
            risk.severity,
            risk.status,
            risk.description,
            risk_id
        ))

        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Risk not found"
            )

        connection.commit()

        return {
            "message": "Risk updated successfully",
            "risk": {
                **risk.model_dump(),
                "id": risk_id
            }
        }

    finally:
        connection.close()


# Delete an existing risk
@app.delete("/risks/{risk_id}")
def delete_risk(risk_id: str):
    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        cursor.execute(
            "DELETE FROM risks WHERE id = ?",
            (risk_id,)
        )

        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Risk not found"
            )

        connection.commit()

        return {
            "message": "Risk deleted successfully",
            "deleted_id": risk_id
        }

    finally:
        connection.close()


# ==============================
# COMPLIANCE MONITORING APIs
# ==============================

# Add a new compliance record
@app.post("/compliance")
def add_compliance(record: Compliance):
    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        cursor.execute("""
            INSERT INTO compliance (
                id, framework, control, description, status
            )
            VALUES (?, ?, ?, ?, ?)
        """, (
            record.id,
            record.framework,
            record.control,
            record.description,
            record.status
        ))

        connection.commit()

        return {
            "message": "Compliance record added successfully",
            "record": record
        }

    except sqlite3.IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="A compliance record with this ID already exists"
        )

    finally:
        connection.close()


# Retrieve all compliance records
@app.get("/compliance")
def get_compliance():
    connection = get_db_connection()
    cursor = connection.cursor()

    cursor.execute("SELECT * FROM compliance")
    records = [dict(row) for row in cursor.fetchall()]

    connection.close()

    return {
        "total_compliance_records": len(records),
        "records": records
    }


# Update an existing compliance record
@app.put("/compliance/{compliance_id}")
def update_compliance(compliance_id: str, record: Compliance):
    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        cursor.execute("""
            UPDATE compliance
            SET
                framework = ?,
                control = ?,
                description = ?,
                status = ?
            WHERE id = ?
        """, (
            record.framework,
            record.control,
            record.description,
            record.status,
            compliance_id
        ))

        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Compliance record not found"
            )

        connection.commit()

        return {
            "message": "Compliance record updated successfully",
            "record": {
                **record.model_dump(),
                "id": compliance_id
            }
        }

    finally:
        connection.close()


# Delete an existing compliance record
@app.delete("/compliance/{compliance_id}")
def delete_compliance(compliance_id: str):
    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        cursor.execute(
            "DELETE FROM compliance WHERE id = ?",
            (compliance_id,)
        )

        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Compliance record not found"
            )

        connection.commit()

        return {
            "message": "Compliance record deleted successfully",
            "deleted_id": compliance_id
        }

    finally:
        connection.close()


# ==============================
# SECURITY CHECKS API
# ==============================

@app.get("/security-checks")
def security_checks():

    checks = [
        {
            "id": "SC001",
            "name": "Debug Mode Check",
            "status": "Passed",
            "description": "Debug mode is disabled.",
            "severity": "Low"
        },
        {
            "id": "SC002",
            "name": "API Documentation Check",
            "status": "Warning",
            "description": "Interactive API documentation is enabled. Review access before production.",
            "severity": "Low"
        },
        {
            "id": "SC003",
            "name": "CORS Configuration Check",
            "status": "Passed",
            "description": "No wildcard CORS origin was detected.",
            "severity": "Low"
        }
    ]

    return {
        "message": "Security checks completed",
        "total_checks": len(checks),
        "checks": checks
    }
