# GRC Engine

A Governance, Risk, and Compliance (GRC) management application built using React, Python, FastAPI, and SQLite.

## Project Overview

GRC Engine is a web-based application designed to help users manage organisational risks, monitor compliance controls, perform basic security configuration checks, and view security-related information through a dashboard.

## Technologies Used

- **Frontend:** React.js, CSS, JavaScript
- **Backend:** Python, FastAPI
- **Database:** SQLite
- **Development Tools:** Visual Studio Code, Node.js

## Features

### 1. Dashboard
- Displays total identified risks.
- Shows high, medium, and low risk counts.
- Displays compliance information.
- Shows security check statistics.
- Provides a summary of recently added risks.

### 2. Risk Management
- Add new risks.
- View existing risks.
- Edit risk information.
- Delete risk records.
- Automatically calculate risk scores and severity.

### 3. Compliance Monitoring
- Add compliance controls.
- View existing controls.
- Update control information and status.
- Delete compliance records.
- Store compliance information in SQLite.

### 4. Security Checks
- Run basic automated security configuration checks.
- Display passed checks and warnings.
- View check descriptions and severity.

### 5. Reports
- View risk and compliance summaries.
- Export reports using the browser's PDF/print functionality.

## Project Structure

```text
GRC-ENGINE/
│
├── Frontend/
│   └── Backend/
│       ├── main.py
│       └── grc_engine.db
│
├── frontend-app/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── ...
│   └── package.json
│
└── README.md
```

## How to Run the Project

### 1. Start the Backend

Open a terminal and run:

```bash
cd Frontend/Backend
py -m uvicorn main:app --reload
```

Backend URL:

http://127.0.0.1:8000

API documentation:

http://127.0.0.1:8000/docs

### 2. Start the Frontend

Open a second terminal and run:

```bash
cd frontend-app
npm install
npm.cmd run dev
```

Frontend URL:

http://localhost:5173/

## API Endpoints

### Risk Management
- POST /risks
- GET /risks
- PUT /risks/{risk_id}
- DELETE /risks/{risk_id}

### Compliance
- POST /compliance
- GET /compliance
- PUT /compliance/{compliance_id}
- DELETE /compliance/{compliance_id}

### Security Checks
- GET /security-checks

## Project Limitations

- Security checks perform basic local configuration checks and are not a complete enterprise security audit.
- The application does not perform a full vulnerability assessment or scan external systems.
- Compliance information depends on the records entered into the application.

## Future Enhancements

- User authentication and role-based access.
- Advanced security scanning.
- More compliance frameworks.
- Improved reporting and analytics.
- Cloud database integration.

## Conclusion

GRC Engine demonstrates how a web-based application can combine risk management, compliance monitoring, basic security checks, and reporting in one interface. The project was developed to apply frontend development, backend API development, and database management concepts in a practical application.