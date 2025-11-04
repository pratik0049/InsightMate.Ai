# InsightMate AI — Architecture & Diagrams

This document provides high-level system diagrams, module hierarchy, and workflow sequences from login to logout, plus the data-cleaning → report generation flow.

## System overview

```mermaid
flowchart LR
  subgraph Client[Frontend (Vite + React)]
    UI[Pages/Components]
    Axios[Axios API Client]
  end

  subgraph Dev[Vite Dev Server]
    Proxy[/Proxy /api → :8000/]
  end

  subgraph Server[Backend (FastAPI + Uvicorn)]
    Main[app.main]
    Routers[[Routers\n- auth\n- file\n- dashboard\n- chat\n- gemini]]
    Services[[Services\n- auth_service\n- data_cleaning\n- dashboard_service]]
    Models[(Models)]
    Schemas[(Pydantic Schemas)]
  end

  subgraph Storage[Persistence]
    Manifest[(uploads/files_manifest.json)]
    Uploads[(uploads/files/*)]
    Cleaned[(uploads/cleaned/*)]
    DB[(SQLite/optional Mongo)]
  end

  Client --> Axios --> Proxy --> Main --> Routers
  Routers --> Services
  Services --> Models
  Services --> Schemas
  Routers <-->|read/write| Storage

  subgraph Optional[Optional Integrations]
    Chroma[(chroma_db)]
    Gemini[(Google Generative AI)]
  end
  Services -. embeddings .-> Chroma
  Services -. LLM prompts .-> Gemini
```

## Module hierarchy (folders → key modules)

```mermaid
graph TD
  A[InsightMate-AI-main]
  A --> C[client]
  A --> S[server]

  subgraph Client
    C --> Csrc[src/]
    Csrc --> Pages[pages/]
    Csrc --> Comp[components/]
    Csrc --> Utils[utils/]
    Csrc --> Styles[styles/]

    Pages --> Landing[landing/]
    Pages --> Signin[signin/]
    Pages --> Signup[signup/]
    Pages --> Cleaning[data-cleaning-interface/]
    Pages --> Analytics[analytics-dashboard/]
    Pages --> Report[report-generator/]
    Pages --> Home[home-dashboard/]

    Comp --> UI[components/ui/*]
    Comp --> Base[AppIcon, AppImage, ErrorBoundary, ScrollToTop]
    Utils --> Axios[axios.js]
    Utils --> CN[cn.js]
  end

  subgraph Server
    S --> Sapp[app/]
    Sapp --> Main[main.py]
    Sapp --> Config[config.py]
    Sapp --> DB[database.py]
    Sapp --> Routers[routers/]
    Sapp --> Services[services/]
    Sapp --> Models[models/]
    Sapp --> Schemas[schemas/]
    Sapp --> UtilsS[utils/]

    Routers --> RAuth[auth.py]
    Routers --> RFile[file_router.py]
    Routers --> RDash[dashboard_router.py]
    Routers --> RChat[chat.py]
    Routers --> RGem[gemini_router.py]

    Services --> SAuth[auth_service.py]
    Services --> SClean[data_cleaning.py]
    Services --> SDash[dashboard_service.py]

    Models --> MUser[user_model.py]
    Models --> MFile[file_model.py]
    Models --> MDash[dashboard_model.py]
  end
```

## Login → Logout sequence

```mermaid
sequenceDiagram
  autonumber
  participant U as User
  participant FE as Frontend (React)
  participant API as FastAPI /api/auth
  participant SVC as AuthService
  participant DB as Database

  U->>FE: Open Sign In / Sign Up
  FE->>API: POST /api/auth/register (full_name, email, password)
  API->>SVC: register_user()
  SVC->>DB: Create user (hash password)
  DB-->>SVC: OK (user)
  SVC-->>API: user
  API-->>FE: TokenResponse { access_token, user }
  FE->>FE: Store token (e.g., localStorage/headers)

  U->>FE: Login form submit
  FE->>API: POST /api/auth/login (email, password)
  API->>SVC: login_user()
  SVC->>DB: Verify user + password
  DB-->>SVC: OK
  SVC-->>API: user
  API-->>FE: TokenResponse { access_token, user }
  FE->>FE: Set auth state (token, user)

  Note over FE,API: Authenticated requests include Bearer token

  U->>FE: Logout click
  FE->>FE: Clear token + user state
  FE-->>U: Redirect to Sign In
```

## Data-cleaning to report generation activity

```mermaid
flowchart TD
  U[User] -->|Upload CSV/XLSX| UP[POST /api/files/upload]
  UP -->|save bytes| FS[(uploads/files)]
  UP -->|profile| PROF{{quick_profile}}
  PROF -->|rows, cols, dtypes, missing, duplicates| FE[React Cleaning UI]

  FE -->|GET /api/files/data/:id| Preview[Preview Rows]
  FE -->|GET /api/files/profile/:id| EDA[EDA Summary]
  FE -->|POST /api/files/clean/:id| Clean[Clean Pipeline]
  Clean -->|actions + profile_before/after| FE
  Clean -->|persist| CLN[(uploads/cleaned)]

  FE --> Ctx[Build Report Context]
  Ctx -->|metrics + schema + deltas| ReportUI[Report Generator]
  ReportUI -->|Render| PreviewR[Dark PDF-like Preview]
  ReportUI -->|Download| PDF[[Export PDF (client-side)]]

  FE -->|Optional| Dash[POST /api/dashboard/import]
  Dash --> Analytics[Analytics Dashboard]
  Analytics --> Insights[Key Insights]
  Insights --> ReportUI
```

## Backend service relationships (UML-style class diagram)

```mermaid
classDiagram
  class AuthService {
    +register_user(db, full_name, email, password)
    +login_user(db, email, password)
  }
  class DashboardService {
    +generate_visualization_summary(file_id, visuals)
    +process_natural_language_query(query, file_id, use_cleaned)
    +get_dashboard_analytics(file_id)
  }
  class DataCleaning {
    +clean_dataframe(df, persist_path)
    +quick_profile(df)
  }

  class FileRouter
  class DashboardRouter
  class AuthRouter

  AuthRouter --> AuthService
  DashboardRouter --> DashboardService
  FileRouter --> DataCleaning

  class UserModel
  class FileModel
  class DashboardModel

  AuthService --> UserModel
  DashboardService --> DashboardModel
  FileRouter --> FileModel
```

## Notes

- Auth endpoints are defined in `server/app/routers/auth.py` and backed by `services/auth_service.py` (JWT via python-jose; password hashing via passlib).
- File operations and cleaning are under `routers/file_router.py` with cleaning/profile logic in `services/data_cleaning.py` and files persisted under `uploads/`.
- Reports are generated client-side from live profile and cleaning outputs, rendered in the Report Generator page with a fully dark theme.
- Dashboard analytics can optionally import the cleaned dataset via `POST /api/dashboard/import` and feed insights into the report.
