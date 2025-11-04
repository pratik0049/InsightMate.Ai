import pandas as pd
import numpy as np
try:
    from sklearn.impute import SimpleImputer  # type: ignore
except Exception:
    SimpleImputer = None  # Fallback handled in code
from pathlib import Path
from typing import Dict, List, Tuple, Optional


def _normalize_columns(df: pd.DataFrame) -> Tuple[pd.DataFrame, List[str]]:
    actions: List[str] = []
    new_cols = []
    for c in df.columns:
        nc = str(c).strip().replace(" ", "_")
        nc = "".join(ch for ch in nc if ch.isalnum() or ch == "_")
        new_cols.append(nc)
        if nc != c:
            actions.append(f"Renamed column '{c}' -> '{nc}'")
    df.columns = new_cols
    return df, actions


def _choose_numeric_imputer(series: pd.Series) -> str:
    s = pd.to_numeric(series, errors='coerce')
    if s.dropna().empty:
        return 'median'
    try:
        skew = s.skew()
    except Exception:
        skew = 0
    return 'median' if abs(skew) > 1.0 else 'mean'


def _impute_numeric(df: pd.DataFrame, col: str) -> Tuple[List[str], pd.DataFrame]:
    s = pd.to_numeric(df[col], errors='coerce')
    missing_frac = float(s.isna().mean())
    if missing_frac == 0:
        return [], df
    strategy = _choose_numeric_imputer(s)
    if SimpleImputer is not None:
        imputer = SimpleImputer(strategy=strategy)
        df[col] = imputer.fit_transform(s.to_frame()).ravel()
    else:
        # Minimal fallback imputation without sklearn
        fill_value = s.mean() if strategy == 'mean' else s.median()
        df[col] = s.fillna(fill_value)
    return [f"Imputed numeric column '{col}' with {strategy} (missing {missing_frac:.1%})"], df


def _impute_categorical(df: pd.DataFrame, col: str) -> Tuple[List[str], pd.DataFrame]:
    s = df[col].astype(object)
    missing_frac = float(s.isna().mean())
    if missing_frac == 0:
        return [], df
    try:
        mode_val = s.mode().iloc[0]
    except Exception:
        mode_val = None
    fill = mode_val if pd.notna(mode_val) and str(mode_val) != "" else "Unknown"
    df[col] = s.fillna(fill)
    return [f"Filled categorical column '{col}' with '{fill}' (missing {missing_frac:.1%})"], df


def _clip_outliers_iqr(df: pd.DataFrame) -> Tuple[List[str], pd.DataFrame]:
    actions: List[str] = []
    for c in list(df.columns):
        try:
            if pd.api.types.is_numeric_dtype(df[c]):
                s = pd.to_numeric(df[c], errors='coerce')
                q1 = s.quantile(0.25)
                q3 = s.quantile(0.75)
                iqr = q3 - q1
                if pd.isna(iqr) or iqr == 0:
                    continue
                lower = q1 - 1.5 * iqr
                upper = q3 + 1.5 * iqr
                before = s.copy()
                clipped = s.clip(lower=lower, upper=upper)
                changed = int((before != clipped) & before.notna())
                df[c] = clipped
                if changed > 0:
                    actions.append(f"Clipped outliers in numeric column '{c}' using IQR (changed {changed} values)")
        except Exception:
            continue
    return actions, df


def clean_dataframe(df: pd.DataFrame, persist_path: Optional[Path] = None) -> Dict:
    actions: List[str] = []
    profile_before = {
        "rows": int(df.shape[0]),
        "columns": int(df.shape[1]),
        "dtypes": {str(k): str(v) for k, v in df.dtypes.items()},
        "missing_counts": {str(k): int(v) for k, v in df.isna().sum().items()},
        "duplicate_count": int(df.duplicated().sum()),
        "size": int(df.size),
    }

    df, col_actions = _normalize_columns(df)
    actions.extend(col_actions)

    # Soft convert object columns to numeric or datetime when obvious
    for c in list(df.columns):
        try:
            if df[c].dtype == object:
                conv_num = pd.to_numeric(df[c], errors='coerce')
                if conv_num.notna().mean() > 0.8:
                    df[c] = conv_num
                    actions.append(f"Converted column '{c}' to numeric (auto)")
                    continue
                conv_dt = pd.to_datetime(df[c], errors='coerce', infer_datetime_format=True)
                if conv_dt.notna().mean() > 0.8:
                    df[c] = conv_dt
                    actions.append(f"Converted column '{c}' to datetime (auto)")
        except Exception:
            continue

    # Impute by dtype
    for c in list(df.columns):
        try:
            if pd.api.types.is_numeric_dtype(df[c]):
                act, df = _impute_numeric(df, c)
                actions.extend(act)
            elif pd.api.types.is_datetime64_any_dtype(df[c]):
                # Fill datetime NaNs with mode if available, else forward/back fill
                s = pd.to_datetime(df[c], errors='coerce')
                if s.isna().any():
                    try:
                        mode_val = s.mode().iloc[0]
                    except Exception:
                        mode_val = None
                    if pd.notna(mode_val):
                        df[c] = s.fillna(mode_val)
                        actions.append(f"Filled datetime column '{c}' with mode value")
                    else:
                        df[c] = s.ffill().bfill()
                        actions.append(f"Forward/back filled datetime column '{c}'")
            else:
                act, df = _impute_categorical(df, c)
                actions.extend(act)
        except Exception:
            continue

    # Drop duplicates
    try:
        dup_count = int(df.duplicated().sum())
        if dup_count > 0:
            df = df.drop_duplicates().reset_index(drop=True)
            actions.append(f"Dropped {dup_count} duplicate rows")
    except Exception:
        pass

    # Handle outliers by clipping numeric columns using IQR
    try:
        outlier_actions, df = _clip_outliers_iqr(df)
        actions.extend(outlier_actions)
    except Exception:
        pass

    profile = {
        "rows": int(df.shape[0]),
        "columns": int(df.shape[1]),
        "dtypes": {str(k): str(v) for k, v in df.dtypes.items()},
        "missing_counts": {str(k): int(v) for k, v in df.isna().sum().items()},
        "duplicate_count": int(df.duplicated().sum()),
    }

    cleaned_path = None
    if persist_path is not None:
        persist_path.parent.mkdir(parents=True, exist_ok=True)
        df.to_csv(persist_path, index=False)
        cleaned_path = str(persist_path)
        actions.append(f"Saved cleaned CSV to {cleaned_path}")

    return {
        "cleaned_df": df,
        "actions": actions,
        "profile": profile,
        "profile_before": profile_before,
        "cleaned_path": cleaned_path,
    }


def quick_profile(df: pd.DataFrame) -> Dict:
    return {
        "rows": int(df.shape[0]),
        "columns": int(df.shape[1]),
        "dtypes": {str(k): str(v) for k, v in df.dtypes.items()},
        "missing_counts": {str(k): int(v) for k, v in df.isna().sum().items()},
        "duplicate_count": int(df.duplicated().sum()),
        "columns_list": [str(c) for c in df.columns],
        "size": int(df.size),
    }
