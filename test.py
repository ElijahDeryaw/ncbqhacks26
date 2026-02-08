import pandas as pd
import numpy as np
import joblib
import xgboost as xgb
from scipy.stats import skew
import warnings

warnings.filterwarnings('ignore')

# 1. THE EXACT FEATURE ENGINE (Must match training)
def extract_features_for_inference(df):
    df = df.copy()
    
    # Pre-calculations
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
    pl_skew = skew(df['profit_loss']) if len(df) > 5 else 0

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
        'max_loss_streak': max_loss_streak,
        'pl_skew': np.nan_to_num(pl_skew),
        'log_intensity': np.log1p(intensity),
        'profit_factor': wins.sum() / (losses.sum() + 1e-6),
        'win_rate': df['is_win'].mean()
    }

# 2. LOAD MODEL AND DATA
MODEL_PATH = 'final_bias_detector.pkl'
DATA_PATH = 'loss_averse_trader.csv'

try:
    model = joblib.load(MODEL_PATH)
    data = pd.read_csv(DATA_PATH)
    print(f"Successfully loaded model and {len(data)} trades.")
except Exception as e:
    print(f"Error loading files: {e}")
    exit()

# 3. RUN SLIDING WINDOW INFERENCE
# We use a window of 100, stepping by 100 to get distinct snapshots
window_size = 100
step = 100 
results = []

target_map_rev = {0: 'calm', 1: 'loss_averse', 2: 'overtrader', 3: 'revenge'}

print("Analyzing behavior patterns...")

for i in range(0, len(data) - window_size, step):
    window = data.iloc[i : i + window_size]
    features = extract_features_for_inference(window)
    
    # Convert features dict to DataFrame for XGBoost
    df_features = pd.DataFrame([features])
    
    # Predict
    pred_idx = model.predict(df_features)[0]
    pred_label = target_map_rev[pred_idx]
    
    # Probability (Confidence)
    probs = model.predict_proba(df_features)[0]
    confidence = float(np.max(probs))
    
    results.append({
        'start_trade': i,
        'end_trade': i + window_size,
        'detected_bias': pred_label,
        'confidence': confidence
    })

# 4. REPORTING
df_results = pd.DataFrame(results)

print("\n" + "="*40)
print("TRADER BIAS DETECTION REPORT")
print("="*40)
print(f"Total Windows Analyzed: {len(df_results)}")

# Calculate distribution of behaviors
summary = df_results['detected_bias'].value_counts(normalize=True) * 100
print("\nBEHAVIORAL PROFILE:")
for label, percentage in summary.items():
    print(f"- {label.upper():<15}: {percentage:>6.1f}% of the time")

# Detect "Drift" (Has the behavior changed?)
first_half = df_results.iloc[:len(df_results)//2]['detected_bias'].mode()[0]
second_half = df_results.iloc[len(df_results)//2:]['detected_bias'].mode()[0]

print("\nEVOLUTION:")
print(f"Early Stage Dominant Behavior: {first_half.upper()}")
print(f"Late Stage Dominant Behavior:  {second_half.upper()}")

if first_half != second_half:
    print("WARNING: Trader behavior is shifting! Risk profile has changed.")
else:
    print("STABILITY: Trader behavior is consistent across this dataset.")

# Identify high-risk segments
high_risk = df_results[df_results['detected_bias'].isin(['revenge', 'overtrader'])]
if not high_risk.empty:
    print(f"\nCRITICAL: {len(high_risk)} high-risk segments detected.")
    print(f"Example segment: Trades {high_risk.iloc[0]['start_trade']} to {high_risk.iloc[0]['end_trade']}")

print("="*40)