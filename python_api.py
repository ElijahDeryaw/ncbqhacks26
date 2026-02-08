"""
Bias Detector API — vectorized sliding-window inference.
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

FEATURE_COLUMNS = [
    'max_upsize_z', 'size_after_loss', 'drawdown_betting_corr',
    'hope_ratio', 'max_loss_streak', 'pl_skew',
    'log_intensity', 'profit_factor', 'win_rate'
]

WINDOW = 100
STEP = 100

print("Loading bias detector model...")
try:
    model = joblib.load(MODEL_PATH)
    print("Model loaded successfully.")
except Exception as e:
    print(f"CRITICAL ERROR LOADING MODEL: {e}")


def extract_features_single(df: pd.DataFrame) -> dict:
    """Fallback for files smaller than one window."""
    df = df.copy()
    df['is_win'] = (df['profit_loss'] > 0).astype(int)
    df['is_loss'] = (df['profit_loss'] < 0).astype(int)
    df['ts'] = pd.to_datetime(df['timestamp']).values.astype('datetime64[s]').astype(np.int64)

    mean_qty = df['quantity'].mean()
    std_qty = df['quantity'].std() + 1e-6
    max_upsize_z = (df['quantity'].max() - mean_qty) / std_qty

    df['prev_loss'] = df['is_loss'].shift(1).fillna(0)
    loss_responses = df[df['prev_loss'] == 1]['quantity']
    avg_size_after_loss = loss_responses.mean() if not loss_responses.empty else mean_qty
    size_after_loss = avg_size_after_loss / (mean_qty + 1e-6)

    df['rolling_max_bal'] = df['balance'].cummax()
    df['drawdown'] = df['rolling_max_bal'] - df['balance']
    drawdown_betting_corr = df[['drawdown', 'quantity']].corr().iloc[0, 1]

    wins = df[df['profit_loss'] > 0]['profit_loss']
    losses = df[df['profit_loss'] < 0]['profit_loss'].abs()
    hope_ratio = (losses.max() / (wins.mean() + 1e-6)) if not wins.empty else 5.0
    pl_skew = skew(df['profit_loss']) if len(df) > 5 else 0.0

    grouper = (df['is_loss'] != df['is_loss'].shift()).cumsum()
    df['streak'] = df.groupby(grouper).cumcount() + 1
    max_loss_streak = df[df['is_loss'] == 1]['streak'].max()
    max_loss_streak = max_loss_streak if not np.isnan(max_loss_streak) else 0

    duration_hours = (df['ts'].max() - df['ts'].min()) / 3600
    intensity = len(df) / max(duration_hours, 0.1)

    return {
        'max_upsize_z': np.nan_to_num(max_upsize_z),
        'size_after_loss': np.nan_to_num(size_after_loss, nan=1.0),
        'drawdown_betting_corr': np.nan_to_num(drawdown_betting_corr),
        'hope_ratio': np.nan_to_num(hope_ratio),
        'max_loss_streak': float(max_loss_streak),
        'pl_skew': np.nan_to_num(pl_skew),
        'log_intensity': float(np.log1p(intensity)),
        'profit_factor': float(wins.sum() / (losses.sum() + 1e-6)),
        'win_rate': float(df['is_win'].mean()),
    }


def predict_vectorized(df: pd.DataFrame):
    """
    Fully vectorized sliding-window inference.
    Converts all windows into numpy arrays and runs a single batch predict.
    """
    n = len(df)

    if n < WINDOW:
        features = extract_features_single(df)
        feat_df = pd.DataFrame([features])[FEATURE_COLUMNS]
        proba = model.predict_proba(feat_df)[0]
        pred_idx = int(model.predict(feat_df)[0])
        return pred_idx, proba, features

    # --- convert columns to contiguous numpy arrays once ---
    qty = df['quantity'].to_numpy(dtype=np.float64, copy=True)
    bal = df['balance'].to_numpy(dtype=np.float64, copy=True)
    pl  = df['profit_loss'].to_numpy(dtype=np.float64, copy=True)
    ts  = pd.to_datetime(df['timestamp']).values.astype('datetime64[s]').astype(np.int64)
    is_win  = (pl > 0).astype(np.float64)
    is_loss = (pl < 0).astype(np.float64)

    # --- build window index matrix: shape (M, WINDOW) ---
    starts = np.arange(0, n - WINDOW + 1, STEP)
    M = len(starts)
    idx = starts[:, None] + np.arange(WINDOW)   # (M, WINDOW)

    qty_w     = qty[idx]      # (M, WINDOW)
    bal_w     = bal[idx]
    pl_w      = pl[idx]
    ts_w      = ts[idx]
    is_win_w  = is_win[idx]
    is_loss_w = is_loss[idx]

    # --- Feature 1: max_upsize_z ---
    mean_qty = qty_w.mean(axis=1)                        # (M,)
    std_qty  = qty_w.std(axis=1) + 1e-6
    max_upsize_z = (qty_w.max(axis=1) - mean_qty) / std_qty

    # --- Feature 2: size_after_loss ---
    prev_loss_w = np.zeros_like(is_loss_w)
    prev_loss_w[:, 1:] = is_loss_w[:, :-1]
    qty_al = np.where(prev_loss_w == 1, qty_w, np.nan)
    with np.errstate(invalid='ignore'):
        avg_al = np.nanmean(qty_al, axis=1)
    avg_al = np.where(np.isnan(avg_al), mean_qty, avg_al)
    size_after_loss = avg_al / (mean_qty + 1e-6)

    # --- Feature 3: drawdown_betting_corr (vectorized Pearson) ---
    running_max = np.maximum.accumulate(bal_w, axis=1)
    dwd = running_max - bal_w
    d_c = dwd - dwd.mean(axis=1, keepdims=True)
    q_c = qty_w - qty_w.mean(axis=1, keepdims=True)
    num  = (d_c * q_c).sum(axis=1)
    denom = np.sqrt((d_c**2).sum(axis=1) * (q_c**2).sum(axis=1)) + 1e-10
    drawdown_betting_corr = num / denom

    # --- Feature 4: hope_ratio ---
    wins_w  = np.where(pl_w > 0, pl_w,  np.nan)
    loss_w  = np.where(pl_w < 0, -pl_w, np.nan)
    with np.errstate(invalid='ignore'):
        max_loss = np.nanmax(loss_w, axis=1)
        mean_win = np.nanmean(wins_w, axis=1)
    hope_ratio = max_loss / (mean_win + 1e-6)
    hope_ratio = np.where(np.isnan(hope_ratio) | np.isnan(mean_win), 5.0, hope_ratio)

    # --- Feature 5: pl_skew (scipy handles 2-D natively) ---
    pl_skew_arr = skew(pl_w, axis=1)

    # --- Feature 6: max_loss_streak (loop over W, parallel over M) ---
    streak_cur = np.zeros(M, dtype=np.float64)
    streak_max = np.zeros(M, dtype=np.float64)
    for j in range(WINDOW):
        streak_cur = (streak_cur + 1) * is_loss_w[:, j]
        streak_max = np.maximum(streak_max, streak_cur)

    # --- Feature 7: log_intensity ---
    duration_hours = (ts_w.max(axis=1) - ts_w.min(axis=1)) / 3600
    intensity = WINDOW / np.maximum(duration_hours, 0.1)
    log_intensity = np.log1p(intensity)

    # --- Feature 8: profit_factor ---
    with np.errstate(invalid='ignore'):
        profit_factor = np.nansum(wins_w, axis=1) / (np.nansum(loss_w, axis=1) + 1e-6)

    # --- Feature 9: win_rate ---
    win_rate = is_win_w.mean(axis=1)

    # --- assemble feature matrix (M, 9) ---
    feat_matrix = np.column_stack([
        np.nan_to_num(max_upsize_z),
        np.nan_to_num(size_after_loss, nan=1.0),
        np.nan_to_num(drawdown_betting_corr),
        np.nan_to_num(hope_ratio),
        streak_max,
        np.nan_to_num(pl_skew_arr),
        log_intensity,
        np.nan_to_num(profit_factor),
        win_rate,
    ])

    # --- single batch prediction ---
    all_probas = model.predict_proba(feat_matrix)   # (M, 4)
    all_preds  = model.predict(feat_matrix)          # (M,)

    pred_idx = int(pd.Series(all_preds).mode()[0])
    proba    = all_probas.mean(axis=0)

    last = {col: float(feat_matrix[-1, i]) for i, col in enumerate(FEATURE_COLUMNS)}
    return pred_idx, proba, last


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

                pred_idx, proba, features = predict_vectorized(df)

                result = {
                    'status': 'success',
                    'prediction': LABEL_MAP[pred_idx],
                    'confidence': float(np.max(proba)),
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
                self.wfile.write(json.dumps({'status': 'error', 'message': str(e)}).encode())
        else:
            self.send_response(404)
            self.end_headers()

    def log_message(self, format, *args):
        print(f"[{self.address_string()}] {format % args}")


if __name__ == '__main__':
    server = HTTPServer(('localhost', 8001), Handler)
    print("Bias Detector API running on http://localhost:8001")
    server.serve_forever()
