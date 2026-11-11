"""
Telemetry Data Analysis Tool
Uses Pandas, NumPy & Matplotlib to analyze player gameplay telemetry
and produce empirical reports ready to publish on CyberVault.
"""
import os
import sys
import json
import sqlite3

# Ensure UTF-8 output on Windows terminals
if sys.stdout.encoding and sys.stdout.encoding.lower() != 'utf-8':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

import pandas as pd
import numpy as np

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, 'telemetry.db')
JSON_PATH = os.path.join(BASE_DIR, 'data', 'sample_telemetry.json')

def load_data():
    if os.path.exists(DB_PATH):
        try:
            conn = sqlite3.connect(DB_PATH)
            df = pd.read_sql_query('SELECT * FROM sessions', conn)
            conn.close()
            if not df.empty:
                print(f"[Data] Loaded {len(df)} records from SQLite database.")
                return df
        except Exception as e:
            print(f"[Data] Could not read SQLite, falling back to JSON: {e}")

    if os.path.exists(JSON_PATH):
        with open(JSON_PATH, 'r', encoding='utf-8') as f:
            records = json.load(f)
        df = pd.DataFrame(records)
        print(f"[Data] Loaded {len(df)} records from sample_telemetry.json.")
        return df

    raise FileNotFoundError("No telemetry data found in SQLite or JSON.")

def run_analysis():
    df = load_data()

    print("\n" + "=" * 65)
    print(" 📊  CYBERVAULT TELEMETRY LAB // STATISTICAL SUMMARY")
    print("=" * 65)

    total_sessions = len(df)
    total_hours = df['durationSec'].sum() / 3600
    avg_duration = df['durationSec'].mean()

    print(f"Total Recorded Sessions: {total_sessions:,}")
    print(f"Total Player Gameplay Time: {total_hours:.1f} hours")
    print(f"Average Play Duration: {avg_duration:.1f} seconds")

    # 1. Benchmark by Programming Language
    print("\n" + "-" * 65)
    print(" ⚡ 1. PERFORMANCE & ENGAGEMENT BY PROGRAMMING LANGUAGE")
    print("-" * 65)

    lang_stats = df.groupby('language').agg(
        Plays=('sessionId', 'count'),
        Share_Pct=('sessionId', lambda x: round(len(x) / total_sessions * 100, 1)),
        Avg_Duration_s=('durationSec', lambda x: round(x.mean(), 1)),
        Median_Score=('score', 'median'),
        Avg_FPS=('fpsAvg', lambda x: round(x.mean(), 1)),
        Low_1Pct_FPS=('fpsMin', lambda x: round(np.percentile(x, 1), 1))
    ).sort_values(by='Plays', ascending=False)

    print(lang_stats.to_string())

    # 2. Death / Termination Reasons
    print("\n" + "-" * 65)
    print(" ☠️  2. TOP FAILURE MODES & CHURN TRIGGERS")
    print("-" * 65)
    death_counts = df['deathReason'].value_counts().head(8)
    for reason, count in death_counts.items():
        pct = (count / total_sessions) * 100
        bar = "█" * int(pct / 2)
        print(f"{reason:<26} | {count:>5} ({pct:>5.1f}%) {bar}")

    # 3. Generate Markdown Report Output
    print("\n" + "=" * 65)
    print(" 📝 GENERATED MARKDOWN SNIPPET FOR 'PUBLISH NEW ANALYSIS'")
    print("=" * 65)
    md_output = f"""
### Empirical Performance Analysis Across {total_sessions:,} Sessions

| Language | Plays | Share (%) | Avg Duration | Avg FPS | 1% Low FPS |
| :--- | :--- | :--- | :--- | :--- | :--- |
"""
    for lang, row in lang_stats.iterrows():
        md_output += f"| **{lang}** | {row['Plays']} | {row['Share_Pct']}% | {row['Avg_Duration_s']}s | {row['Avg_FPS']} | {row['Low_1Pct_FPS']} |\n"

    print(md_output)

    # 4. Generate Plot Image
    try:
        import matplotlib.pyplot as plt
        plt.style.use('dark_background')
        fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 5))

        # Chart 1: Plays by Language
        colors = ['#f97316', '#00ffcc', '#ff007f', '#3b82f6', '#06b6d4', '#a855f7']
        ax1.bar(lang_stats.index, lang_stats['Plays'], color=colors[:len(lang_stats)], edgecolor='#ffffff', alpha=0.85)
        ax1.set_title('Total Gameplay Sessions by Language', color='#00ffcc', fontsize=12, fontweight='bold')
        ax1.set_ylabel('Sessions')
        ax1.grid(axis='y', linestyle='--', alpha=0.2)

        # Chart 2: FPS Comparison
        ax2.bar(lang_stats.index, lang_stats['Avg_FPS'], color='#00ffcc', alpha=0.7, label='Average FPS')
        ax2.plot(lang_stats.index, lang_stats['Low_1Pct_FPS'], color='#ff007f', marker='o', linewidth=2, label='1% Low FPS')
        ax2.set_title('Frame Rate Stability (Average vs 1% Lows)', color='#ff007f', fontsize=12, fontweight='bold')
        ax2.set_ylabel('FPS')
        ax2.set_ylim(40, 65)
        ax2.legend()
        ax2.grid(axis='y', linestyle='--', alpha=0.2)

        plt.tight_layout()
        output_chart = os.path.join(BASE_DIR, 'assets', 'telemetry_benchmark_chart.png')
        plt.savefig(output_chart, dpi=150)
        plt.close()
        print(f"\n[Chart] Generated benchmark visualization at: {output_chart}")
    except Exception as e:
        print(f"[Chart] Could not render matplotlib plot: {e}")

if __name__ == '__main__':
    run_analysis()
