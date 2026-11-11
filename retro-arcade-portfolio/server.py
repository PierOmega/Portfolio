"""
CyberVault Arcade & Telemetry Lab - Local Server
Powered by Starlette & Uvicorn with SQLite persistence & Pandas analytics
"""
import os
import sys
import json
import sqlite3
from datetime import datetime

if sys.stdout.encoding and sys.stdout.encoding.lower() != 'utf-8':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
from starlette.applications import Starlette
from starlette.routing import Route, Mount
from starlette.responses import JSONResponse, Response, FileResponse
from starlette.staticfiles import StaticFiles
import uvicorn
import pandas as pd

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, 'data')
DB_PATH = os.path.join(BASE_DIR, 'telemetry.db')

def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS sessions (
            sessionId TEXT PRIMARY KEY,
            gameId TEXT,
            language TEXT,
            framework TEXT,
            timestamp TEXT,
            durationSec INTEGER,
            score INTEGER,
            fpsAvg REAL,
            fpsMin REAL,
            deathReason TEXT,
            browser TEXT,
            device TEXT
        )
    ''')
    conn.commit()
    
    # Check if empty, seed from sample_telemetry.json
    cursor.execute('SELECT COUNT(*) FROM sessions')
    count = cursor.fetchone()[0]
    sample_file = os.path.join(DATA_DIR, 'sample_telemetry.json')
    if count == 0 and os.path.exists(sample_file):
        try:
            with open(sample_file, 'r', encoding='utf-8') as f:
                records = json.load(f)
                for r in records:
                    cursor.execute('''
                        INSERT OR IGNORE INTO sessions VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ''', (
                        r.get('sessionId'), r.get('gameId'), r.get('language'), r.get('framework'),
                        r.get('timestamp'), r.get('durationSec'), r.get('score'), r.get('fpsAvg'),
                        r.get('fpsMin'), r.get('deathReason'), r.get('browser'), r.get('device')
                    ))
            conn.commit()
            print(f"[DB] Seeded {len(records)} sample telemetry sessions.")
        except Exception as e:
            print(f"[DB] Error seeding data: {e}")
    conn.close()

# Initialize DB on load
init_db()

async def record_telemetry(request):
    try:
        data = await request.json()
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute('''
            INSERT OR REPLACE INTO sessions VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            data.get('sessionId', f'sess_{int(datetime.now().timestamp()*1000)}'),
            data.get('gameId'),
            data.get('language'),
            data.get('framework'),
            data.get('timestamp', datetime.now().isoformat() + 'Z'),
            data.get('durationSec', 0),
            data.get('score', 0),
            data.get('fpsAvg', 60.0),
            data.get('fpsMin', 55.0),
            data.get('deathReason', 'Session Complete'),
            data.get('browser', 'Browser'),
            data.get('device', 'Desktop')
        ))
        conn.commit()
        conn.close()
        return JSONResponse({'status': 'ok', 'message': 'Telemetry logged'})
    except Exception as e:
        return JSONResponse({'status': 'error', 'detail': str(e)}, status_code=500)

async def get_stats(request):
    try:
        conn = sqlite3.connect(DB_PATH)
        df = pd.read_sql_query('SELECT * FROM sessions', conn)
        conn.close()

        if df.empty:
            return JSONResponse({'totalSessions': 0})

        stats = {
            'totalSessions': int(len(df)),
            'totalHours': round(float(df['durationSec'].sum() / 3600), 1),
            'avgDurationSec': int(df['durationSec'].mean()),
            'languageBreakdown': df['language'].value_counts().to_dict(),
            'avgFpsByLang': df.groupby('language')['fpsAvg'].mean().round(1).to_dict()
        }
        return JSONResponse(stats)
    except Exception as e:
        return JSONResponse({'error': str(e)}, status_code=500)

async def export_csv(request):
    try:
        conn = sqlite3.connect(DB_PATH)
        df = pd.read_sql_query('SELECT * FROM sessions ORDER BY timestamp DESC', conn)
        conn.close()
        csv_data = df.to_csv(index=False)
        return Response(csv_data, media_type='text/csv', headers={'Content-Disposition': 'attachment; filename=telemetry_export.csv'})
    except Exception as e:
        return Response(str(e), status_code=500)

async def add_game(request):
    try:
        new_game = await request.json()
        games_file = os.path.join(DATA_DIR, 'games.json')
        games = []
        if os.path.exists(games_file):
            with open(games_file, 'r', encoding='utf-8') as f:
                games = json.load(f)
        games.insert(0, new_game)
        with open(games_file, 'w', encoding='utf-8') as f:
            json.dump(games, f, indent=2)
        return JSONResponse({'status': 'ok', 'totalGames': len(games)})
    except Exception as e:
        return JSONResponse({'error': str(e)}, status_code=500)

async def add_analysis(request):
    try:
        new_analysis = await request.json()
        analyses_file = os.path.join(DATA_DIR, 'analyses.json')
        analyses = []
        if os.path.exists(analyses_file):
            with open(analyses_file, 'r', encoding='utf-8') as f:
                analyses = json.load(f)
        analyses.insert(0, new_analysis)
        with open(analyses_file, 'w', encoding='utf-8') as f:
            json.dump(analyses, f, indent=2)
        return JSONResponse({'status': 'ok', 'totalAnalyses': len(analyses)})
    except Exception as e:
        return JSONResponse({'error': str(e)}, status_code=500)

routes = [
    Route('/api/telemetry', record_telemetry, methods=['POST']),
    Route('/api/telemetry/stats', get_stats, methods=['GET']),
    Route('/api/telemetry/export.csv', export_csv, methods=['GET']),
    Route('/api/games', add_game, methods=['POST']),
    Route('/api/analysis', add_analysis, methods=['POST']),
    Mount('/', app=StaticFiles(directory=BASE_DIR, html=True), name='static')
]

app = Starlette(routes=routes)

if __name__ == '__main__':
    host = os.environ.get('HOST', '0.0.0.0')
    port = int(os.environ.get('PORT', 8000))
    print("=" * 65)
    print(" 🕹️  CYBERVAULT // FLASH ARCADE & TELEMETRY LAB SERVER")
    print(f"    Binding: http://{host}:{port}")
    print("    - On this PC:      http://localhost:8000")
    print("    - On your LAN:     http://<your-local-ip>:8000")
    print("=" * 65)
    uvicorn.run(app, host=host, port=port, log_level='info')
