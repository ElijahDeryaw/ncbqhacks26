"""
Bias Detector API - loads final_bias_detector.pkl and serves psychology predictions.
Run: python python_api.py
"""
from http.server import HTTPServer, BaseHTTPRequestHandler
import json
import joblib
import pandas as pd
import numpy as np
from scipy.stats import skew
import io
import os

MODEL_PATH = r'C:\Users\Elijah\Downloads\trading_datasets\final_bias_detector.pkl'
LABEL_MAP = {0: 'calm', 1: 'loss_averse', 2: 'overtrader', 3: 'revenge'}

print("Loading bias detector model...")
model = joblib.load(MODEL_PATH)
print("Model loaded successfully.")


def extract_features(df: pd.DataFrame) -> dict:
    df = df.copy()
    df['is_win'] = (df['profit_loss'] > 0).astype(int)
    df['is_loss'] = (df['profit_loss'] < 0).astype(int)
    df['ts'] = pd.to_datetime(df['timestamp']).values.astype('datetime64[s]').astype(np.int64)

    mean_qty = df['quantity'].mean()
    std_qty = df['quantity'].std() + 1e-6
    max_upsize_z = (df['quantity'].max() - mean_qty) / std_qty

    df['prev_loss'] = df['is_loss'].shift(1).fillna(0)
    size_after_loss = df[df['prev_loss'] == 1]['quantity'].mean() / (mean_qty + 1e-6)

    df['rolling_max_bal'] = df['balance'].cummax()
    df['drawdown'] = df['rolling_max_bal'] - df['balance']
    drawdown_betting_corr = df[['drawdown', 'quantity']].corr().iloc[0, 1]

    wins = df[df['profit_loss'] > 0]['profit_loss']
    losses = df[df['profit_loss'] < 0]['profit_loss'].abs()
    hope_ratio = losses.max() / (wins.mean() + 1e-6) if len(wins) > 0 else 5.0
    pl_skew = skew(df['profit_loss']) if len(df) > 5 else 0.0

    df['streak'] = df['is_loss'].groupby(
        (df['is_loss'] != df['is_loss'].shift()).cumsum()
    ).cumcount() + 1
    df.loc[df['profit_loss'] >= 0, 'streak'] = 0
    max_loss_streak = df['streak'].max()

    duration_hours = (df['ts'].max() - df['ts'].min()) / 3600
    intensity = len(df) / max(duration_hours, 0.1)

    return {
        'max_upsize_z': float(np.nan_to_num(max_upsize_z)),
        'size_after_loss': float(np.nan_to_num(size_after_loss, nan=1.0)),
        'drawdown_betting_corr': float(np.nan_to_num(drawdown_betting_corr)),
        'hope_ratio': float(np.nan_to_num(hope_ratio)),
        'max_loss_streak': float(max_loss_streak),
        'pl_skew': float(np.nan_to_num(pl_skew)),
        'log_intensity': float(np.log1p(intensity)),
        'profit_factor': float(wins.sum() / (losses.sum() + 1e-6)),
        'win_rate': float(df['is_win'].mean()),
    }


class Handler(BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        self.send_response(200)
        self._cors()
        self.end_headers()

    def do_POST(self):
        if self.path in ('/predict', '/predict_from_csv'):
            try:
                length = int(self.headers['Content-Length'])
                body = json.loads(self.rfile.read(length))

                if self.path == '/predict_from_csv':
                    # Read full unfiltered CSV so Python gets all rows
                    csv_text = body['csv_text']
                    df = pd.read_csv(io.StringIO(csv_text))
                    # Use last 100 trades (model trained on 100-trade windows)
                    df = df.tail(100) if len(df) >= 100 else df
                else:
                    trades = body['trades']
                    window = trades[-100:] if len(trades) >= 100 else trades
                    df = pd.DataFrame(window)

                features = extract_features(df)
                feat_df = pd.DataFrame([features])
                proba = model.predict_proba(feat_df)[0]
                pred = int(model.predict(feat_df)[0])
                result = {
                    'prediction': LABEL_MAP[pred],
                    'probabilities': {LABEL_MAP[i]: float(p) for i, p in enumerate(proba)},
                    'features': features,
                }
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self._cors()
                self.end_headers()
                self.wfile.write(json.dumps(result).encode())
            except Exception as e:
                self.send_response(500)
                self.send_header('Content-Type', 'application/json')
                self._cors()
                self.end_headers()
                self.wfile.write(json.dumps({'error': str(e)}).encode())
        else:
            self.send_response(404)
            self.end_headers()

    def _cors(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')

    def log_message(self, format, *args):
        print(f"[{self.address_string()}] {format % args}")


if __name__ == '__main__':
    server = HTTPServer(('localhost', 8001), Handler)
    print("Bias Detector API running on http://localhost:8001")
    print("Press Ctrl+C to stop.")
    server.serve_forever()
