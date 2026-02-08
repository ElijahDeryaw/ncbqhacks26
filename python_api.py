"""
Robust Bias Detector API - Fixed for Feature Alignment
"""
from http.server import HTTPServer, BaseHTTPRequestHandler
import json
import joblib
import pandas as pd
import numpy as np
from scipy.stats import skew
import io
import warnings

warnings.filterwarnings('ignore')

MODEL_PATH = r'C:\Users\Elijah\Downloads\trading_datasets\final_bias_detector.pkl'
LABEL_MAP = {0: 'calm', 1: 'loss_averse', 2: 'overtrader', 3: 'revenge'}

# THE EXACT COLUMN ORDER THE MODEL EXPECTS
FEATURE_COLUMNS = [
    'max_upsize_z', 'size_after_loss', 'drawdown_betting_corr', 
    'hope_ratio', 'max_loss_streak', 'pl_skew', 
    'log_intensity', 'profit_factor', 'win_rate'
]

print("Loading robust bias detector model...")
try:
    model = joblib.load(MODEL_PATH)
    print("Model loaded successfully.")
except Exception as e:
    print(f"CRITICAL ERROR LOADING MODEL: {e}")

def extract_features(df: pd.DataFrame) -> dict:
    """
    Identical feature engineering to the high-performance script.
    """
    df = df.copy()
    
    # 1. Standardize Inputs
    df['is_win'] = (df['profit_loss'] > 0).astype(int)
    df['is_loss'] = (df['profit_loss'] < 0).astype(int)
    
    # Handle timestamp conversion safely
    if not np.issubdtype(df['timestamp'].dtype, np.number):
        df['ts'] = pd.to_datetime(df['timestamp']).values.astype('datetime64[s]').astype(np.int64)
    else:
        df['ts'] = df['timestamp']

    # 2. POSITION SCALING
    mean_qty = df['quantity'].mean()
    std_qty = df['quantity'].std() + 1e-6
    max_upsize_z = (df['quantity'].max() - mean_qty) / std_qty

    # 3. REACTION TO PAIN (Fixed Logic)
    df['prev_loss'] = df['is_loss'].shift(1).fillna(0)
    loss_responses = df[df['prev_loss'] == 1]['quantity']
    avg_size_after_loss = loss_responses.mean() if not loss_responses.empty else mean_qty
    size_after_loss = avg_size_after_loss / (mean_qty + 1e-6)

    # 4. DRAWDOWN DYNAMICS
    df['rolling_max_bal'] = df['balance'].cummax()
    df['drawdown'] = df['rolling_max_bal'] - df['balance']
    # If drawdown or quantity is constant, corr is NaN
    drawdown_betting_corr = df[['drawdown', 'quantity']].corr().iloc[0, 1]

    # 5. LOSS AVERSION
    wins = df[df['profit_loss'] > 0]['profit_loss']
    losses = df[df['profit_loss'] < 0]['profit_loss'].abs()
    hope_ratio = (losses.max() / (wins.mean() + 1e-6)) if not wins.empty else 5.0
    pl_skew = skew(df['profit_loss']) if len(df) > 5 else 0.0

    # 6. SEQUENCE STREAKS (Fixed to match training)
    grouper = (df['is_loss'] != df['is_loss'].shift()).cumsum()
    df['streak'] = df.groupby(grouper).cumcount() + 1
    max_loss_streak = df[df['is_loss'] == 1]['streak'].max()
    max_loss_streak = max_loss_streak if not np.isnan(max_loss_streak) else 0

    # 7. VOLUME
    duration_hours = (df['ts'].max() - df['ts'].min()) / 3600
    intensity = len(df) / max(duration_hours, 0.1)

    # Return as dict, but we will enforce order in the POST handler
    return {
        'max_upsize_z': np.nan_to_num(max_upsize_z),
        'size_after_loss': np.nan_to_num(size_after_loss, nan=1.0),
        'drawdown_betting_corr': np.nan_to_num(drawdown_betting_corr),
        'hope_ratio': np.nan_to_num(hope_ratio),
        'max_loss_streak': float(max_loss_streak),
        'pl_skew': np.nan_to_num(pl_skew),
        'log_intensity': np.log1p(intensity),
        'profit_factor': wins.sum() / (losses.sum() + 1e-6),
        'win_rate': df['is_win'].mean(),
    }

class Handler(BaseHTTPRequestHandler):
    def _cors(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')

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
                    df = pd.read_csv(io.StringIO(body['csv_text']))
                else:
                    df = pd.DataFrame(body['trades'])

                # Sliding window inference — matches test.py exactly
                WINDOW = 100
                STEP = 100
                n = len(df)

                if n >= WINDOW:
                    all_preds = []
                    all_probas = []
                    last_features = None
                    for start in range(0, n - WINDOW + 1, STEP):
                        window_df = df.iloc[start:start + WINDOW].copy()
                        f = extract_features(window_df)
                        feat_df = pd.DataFrame([f])[FEATURE_COLUMNS]
                        p = model.predict_proba(feat_df)[0]
                        all_preds.append(int(model.predict(feat_df)[0]))
                        all_probas.append(p)
                        last_features = f
                    # Dominant prediction across all windows
                    pred_idx = int(pd.Series(all_preds).mode()[0])
                    proba = np.mean(all_probas, axis=0)
                    features_dict = last_features
                else:
                    # Fallback for small files
                    features_dict = extract_features(df)
                    feat_df = pd.DataFrame([features_dict])[FEATURE_COLUMNS]
                    proba = model.predict_proba(feat_df)[0]
                    pred_idx = int(model.predict(feat_df)[0])

                result = {
                    'status': 'success',
                    'prediction': LABEL_MAP[pred_idx],
                    'confidence': float(np.max(proba)),
                    'probabilities': {LABEL_MAP[i]: float(p) for i, p in enumerate(proba)},
                    'features': features_dict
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
                self.wfile.write(json.dumps({'status': 'error', 'message': str(e)}).encode())
        else:
            self.send_response(404)
            self.end_headers()

if __name__ == '__main__':
    server = HTTPServer(('localhost', 8001), Handler)
    print("API established. Listening on port 8001...")
    server.serve_forever()