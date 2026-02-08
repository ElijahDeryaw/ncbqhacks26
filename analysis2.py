import pandas as pd
import numpy as np
import xgboost as xgb
from scipy.stats import skew
from sklearn.metrics import classification_report, accuracy_score
import joblib
import warnings

warnings.filterwarnings('ignore')

def extract_v5_gold_features(df, label=None):
    """
    Feature engineering logic.
    """
    df = df.copy()
    
    # safe division helper
    def safe_div(a, b, default=0.0):
        return np.divide(a, b, out=np.full_like(a, default, dtype=float), where=b!=0)

    df['is_win'] = (df['profit_loss'] > 0).astype(int)
    df['is_loss'] = (df['profit_loss'] < 0).astype(int)
    # Ensure timestamps are numeric for calculation
    df['ts'] = pd.to_datetime(df['timestamp']).astype(np.int64) // 10**9
    
    # 1. POSITION SCALING (Outlier Detector)
    mean_qty = df['quantity'].mean()
    std_qty = df['quantity'].std() + 1e-6
    max_upsize_z = (df['quantity'].max() - mean_qty) / std_qty

    # 2. REACTION TO PAIN (Revenge Detector)
    df['prev_loss'] = df['is_loss'].shift(1).fillna(0)
    # Filter for trades immediately following a loss
    loss_responses = df[df['prev_loss'] == 1]['quantity']
    avg_size_after_loss = loss_responses.mean() if not loss_responses.empty else mean_qty
    size_after_loss = avg_size_after_loss / (mean_qty + 1e-6)

    # 3. DRAWDOWN DYNAMICS (Tilt Detector)
    df['rolling_max_bal'] = df['balance'].cummax()
    df['drawdown'] = df['rolling_max_bal'] - df['balance']
    # Correlation requires variance; if constant, corr is NaN -> fill 0
    drawdown_betting_corr = df[['drawdown', 'quantity']].corr().iloc[0, 1]

    # 4. LOSS AVERSION (Bag Holder Detector)
    wins = df[df['profit_loss'] > 0]['profit_loss']
    losses = df[df['profit_loss'] < 0]['profit_loss'].abs()
    
    max_loss = losses.max() if not losses.empty else 0
    avg_win = wins.mean() if not wins.empty else 1e-6
    hope_ratio = max_loss / avg_win
    
    pl_skew = skew(df['profit_loss']) if len(df) > 5 else 0

    # 5. SEQUENCE STREAKS
    # Calculate streaks efficiently
    grouper = (df['is_loss'] != df['is_loss'].shift()).cumsum()
    df['streak'] = df.groupby(grouper).cumcount() + 1
    # Only count streaks where is_loss == 1
    max_loss_streak = df[df['is_loss'] == 1]['streak'].max()
    max_loss_streak = max_loss_streak if not np.isnan(max_loss_streak) else 0

    # 6. VOLUME INTENSITY
    duration_seconds = df['ts'].max() - df['ts'].min()
    duration_hours = max(duration_seconds / 3600, 0.1)
    intensity = len(df) / duration_hours

    features = {
        'max_upsize_z': np.nan_to_num(max_upsize_z),
        'size_after_loss': np.nan_to_num(size_after_loss, nan=1.0),
        'drawdown_betting_corr': np.nan_to_num(drawdown_betting_corr),
        'hope_ratio': np.nan_to_num(hope_ratio),
        'max_loss_streak': max_loss_streak,
        'pl_skew': np.nan_to_num(pl_skew),
        'log_intensity': np.log1p(intensity),
        'profit_factor': wins.sum() / (losses.sum() + 1e-6),
        'win_rate': df['is_win'].mean(),
    }
    
    if label is not None:
        features['target'] = label
        
    return features

def generate_windows(df, label, window_size=100, step=10):
    """
    Generates feature windows from a specific dataframe slice.
    """
    samples = []
    # If not enough data for one window, skip
    if len(df) < window_size:
        return pd.DataFrame()
        
    for i in range(0, len(df) - window_size, step):
        window = df.iloc[i : i + window_size]
        feats = extract_v5_gold_features(window, label)
        samples.append(feats)
    return pd.DataFrame(samples)

def prepare_data_strict_split(files):
    """
    PREVENTS OVERFITTING:
    Splits the raw CSV data into First 80% (Train) and Last 20% (Test)
    BEFORE generating windows. This ensures the Test windows
    never overlap with Training windows.
    """
    train_dfs = []
    test_dfs = []
    
    window_size = 100
    step = 10 
    
    for label, path in files.items():
        print(f"Processing {label}...")
        try:
            raw_data = pd.read_csv(path)
            
            # Sort by time just in case
            if 'timestamp' in raw_data.columns:
                raw_data['timestamp'] = pd.to_datetime(raw_data['timestamp'])
                raw_data = raw_data.sort_values('timestamp').reset_index(drop=True)

            # --- THE CRITICAL FIX ---
            # Split index, not random shuffle
            split_idx = int(len(raw_data) * 0.80)
            
            # Raw Slices
            raw_train = raw_data.iloc[:split_idx]
            raw_test = raw_data.iloc[split_idx:]
            
            # Generate Windows for Train
            df_feat_train = generate_windows(raw_train, label, window_size, step)
            if not df_feat_train.empty:
                train_dfs.append(df_feat_train)
                
            # Generate Windows for Test
            df_feat_test = generate_windows(raw_test, label, window_size, step)
            if not df_feat_test.empty:
                test_dfs.append(df_feat_test)
                
        except Exception as e:
            print(f"Error reading {path}: {e}")

    # Concatenate all
    X_train_full = pd.concat(train_dfs, ignore_index=True).fillna(0)
    X_test_full = pd.concat(test_dfs, ignore_index=True).fillna(0)
    
    return X_train_full, X_test_full

# --- EXECUTION ---
files = {
    'calm': 'calm_trader.csv', 
    'loss_averse': 'loss_averse_trader.csv', 
    'overtrader': 'overtrader.csv', 
    'revenge': 'revenge_trader.csv'
}

target_map = {'calm': 0, 'loss_averse': 1, 'overtrader': 2, 'revenge': 3}

print("1. Preparing Data with Strict Temporal Split...")
df_train, df_test = prepare_data_strict_split(files)

# Prepare Matrices
X_train = df_train.drop(['target'], axis=1)
y_train = df_train['target'].map(target_map)

X_test = df_test.drop(['target'], axis=1)
y_test = df_test['target'].map(target_map)

print(f"Training Samples: {len(X_train)} | Testing Samples: {len(X_test)}")

# 2. Define Model with Early Stopping in the constructor
model = xgb.XGBClassifier(
    n_estimators=1000,
    max_depth=4,
    learning_rate=0.03,
    subsample=0.7,
    colsample_bytree=0.7,
    reg_lambda=1.0,
    reg_alpha=0.1,
    random_state=42,
    n_jobs=-1,
    # --- FIX: Move early stopping here ---
    early_stopping_rounds=50,
    eval_metric="mlogloss"  # Required for multi-class early stopping
)

print("2. Training with Early Stopping...")

# 3. Train the model
# We still pass the eval_set, but the stopping logic is already in the model object
eval_set = [(X_test, y_test)]

model.fit(
    X_train, 
    y_train,
    eval_set=eval_set,
    verbose=False
)

# 4. Evaluation
print("\n--- ROBUST ACCURACY REPORT ---")
y_pred = model.predict(X_test)
print(classification_report(y_test, y_pred, target_names=list(target_map.keys())))

# Feature Importance
importances = pd.Series(model.feature_importances_, index=X_train.columns).sort_values(ascending=False)
print("\nMost Predictive Behaviors:")
print(importances.head(5))

joblib.dump(model, 'final_robust_bias_detector.pkl')
print("\nModel saved as 'final_robust_bias_detector.pkl'.")
