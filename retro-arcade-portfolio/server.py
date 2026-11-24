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
from starlette.middleware import Middleware
from starlette.middleware.base import BaseHTTPMiddleware
import uvicorn
import pandas as pd
import mimetypes

mimetypes.add_type('application/wasm', '.wasm')
mimetypes.add_type('application/octet-stream', '.pck')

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
            return JSONResponse({
                'totalSessions': 0,
                'totalHours': 0.0,
                'avgDurationSec': 0,
                'topLanguage': 'None',
                'languageBreakdown': {},
                'treeMeteorsTop5': [],
                'treeBestSurvival': 180
            })

        lang_counts = df['language'].value_counts()
        top_lang = lang_counts.index[0] if len(lang_counts) > 0 else 'None'

        tree_df = df[df['gameId'] == 'tree-meteors'] if 'gameId' in df.columns else pd.DataFrame()
        tree_top5 = []
        tree_best = 180
        if not tree_df.empty:
            sorted_tree = tree_df.sort_values(by='durationSec', ascending=False)
            tree_best = int(sorted_tree['durationSec'].iloc[0])
            for _, r in sorted_tree.head(5).iterrows():
                tree_top5.append({
                    'durationSec': int(r.get('durationSec', 0)),
                    'deathReason': str(r.get('deathReason', 'Session Finished')),
                    'timestamp': str(r.get('timestamp', ''))
                })

        stats = {
            'totalSessions': int(len(df)),
            'totalHours': round(float(df['durationSec'].sum() / 3600), 1),
            'avgDurationSec': int(df['durationSec'].mean()),
            'topLanguage': str(top_lang),
            'treeMeteorsTop5': tree_top5,
            'treeBestSurvival': tree_best,
            'languageBreakdown': lang_counts.to_dict()
        }
        return JSONResponse(stats)
    except Exception as e:
        return JSONResponse({'error': str(e)}, status_code=500)

async def export_csv(request):
    try:
        conn = sqlite3.connect(DB_PATH)
        df = pd.read_sql_query('SELECT * FROM sessions ORDER BY timestamp DESC', conn)
        conn.close()
        columns = ['sessionId', 'gameId', 'language', 'framework', 'timestamp', 'durationSec', 'deathReason', 'browser', 'device']
        available = [c for c in columns if c in df.columns]
        csv_data = df[available].to_csv(index=False)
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

class NoCacheMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        response = await call_next(request)
        path = request.url.path.lower()
        if path.endswith(('.html', '.js', '.json', '.css')) or path == '/' or path == '':
            response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
            response.headers['Pragma'] = 'no-cache'
            response.headers['Expires'] = '0'
        return response

routes = [
    Route('/api/telemetry', record_telemetry, methods=['POST']),
    Route('/api/telemetry/stats', get_stats, methods=['GET']),
    Route('/api/telemetry/export.csv', export_csv, methods=['GET']),
    Route('/api/games', add_game, methods=['POST']),
    Route('/api/analysis', add_analysis, methods=['POST']),
    Mount('/', app=StaticFiles(directory=BASE_DIR, html=True), name='static')
]

app = Starlette(routes=routes, middleware=[Middleware(NoCacheMiddleware)])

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
