# EARTHLY — Conscious Choices. Better Planet.

Full-stack sustainable e-commerce marketplace available in **two complete runnable editions**:

1. **Python + Django + MySQL + HTML5 + CSS3 + Vanilla JavaScript Edition** (`django_backend/`)
2. **Live Preview Edition (Node.js/Express + SQLite + React/TypeScript)** (root directory)

---

## Run the Python + Django + MySQL + HTML/CSS/JS Edition (VS Code / Windows / macOS / Linux)

### Step 1: Create the MySQL Database
Open **MySQL Workbench** or **MySQL Shell** and run:
```sql
CREATE DATABASE earthly_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### Step 2: Open `django_backend/` and Create a Python Virtual Environment
```bash
cd django_backend
python -m venv venv
```
Activate it:
- **Windows (PowerShell / VS Code):** `.\venv\Scripts\Activate.ps1`
- **macOS / Linux:** `source venv/bin/activate`

### Step 3: Install Python Dependencies
```bash
pip install -r requirements.txt
```
*(Uses pure-Python `PyMySQL`, so no C++ Build Tools are required on Windows.)*

### Step 4: Configure `.env`
Copy `.env.example` to `.env` inside `django_backend/` and set your MySQL username & password:
```env
DB_ENGINE=django.db.backends.mysql
DB_NAME=earthly_db
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_HOST=127.0.0.1
DB_PORT=3306
```

### Step 5: Create Tables & Seed All 50 Products, Categories, Reviews & Q&As
```bash
python manage.py makemigrations store
python manage.py migrate
python manage.py seed_earthly
```

### Step 6: Start the Full-Stack Django Server
```bash
python manage.py runserver 8000
```
Open **`http://127.0.0.1:8000`** in your browser to use the complete **HTML + CSS + JavaScript** storefront backed by **Python Django + MySQL** (including 5 languages: English, Hindi, Spanish, French, Marathi, Eco-Wallet, Gift Cards `EARTHGIFT25` / `ECOGIFT50`, Auto-Refill Subscriptions, Eco-Member Tiers, Printable Invoices, and Store Admin).
