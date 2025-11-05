import pandas as pd
import numpy as np
try:
    from sklearn.impute import SimpleImputer  # type: ignore
except Exception:
    SimpleImputer = None  # Fallback handled in code
from pathlib import Path
from typing import Dict, List, Tuple, Optional


def _is_integer_like(series: pd.Series) -> bool:
    """Return True if all non-null numeric values are integers (within a small tolerance)."""
    s = pd.to_numeric(series, errors='coerce')
    s = s.dropna()
    if s.empty:
        return False
    return np.all(np.isclose(s, np.round(s)))


def _infer_friendly_dtype(col: pd.Series) -> str:
    """Infer a friendly dtype label for display: int, float, bool, datetime, category, text."""
    try:
        # Exact dtype checks first
        if pd.api.types.is_bool_dtype(col):
            return 'bool'
        if pd.api.types.is_datetime64_any_dtype(col):
            return 'datetime'
        if pd.api.types.is_integer_dtype(col):
            return 'int'
        if pd.api.types.is_float_dtype(col):
            # If float but all values are integer-like, show int
            return 'int' if _is_integer_like(col) else 'float'

        # Object or mixed: try to coerce
        s_obj = col
        # Try numeric
        s_num = pd.to_numeric(s_obj, errors='coerce')
        if s_num.notna().mean() >= 0.9:
            return 'int' if _is_integer_like(s_num) else 'float'

        # Try datetime
        s_dt = pd.to_datetime(s_obj, errors='coerce', infer_datetime_format=True)
        if s_dt.notna().mean() >= 0.9:
            return 'datetime'

        # Heuristic category vs text based on cardinality
        non_null = s_obj.dropna().astype(str)
        n = len(non_null)
        nunique = non_null.nunique() if n else 0
        if n and (nunique <= 50 or nunique / max(1, n) <= 0.5):
            return 'category'
        return 'text'
    except Exception:
        return str(col.dtype)


def _friendly_dtypes_map(df: pd.DataFrame) -> Dict[str, str]:
    return {str(c): _infer_friendly_dtype(df[c]) for c in df.columns}


def _coerce_obvious_types_for_profile(df: pd.DataFrame) -> pd.DataFrame:
    """Coerce object columns that are obviously numeric or datetime for accurate dtype reporting.
    - If >=80% of non-empty values parse to numeric -> convert to numeric
      - If numeric values are integer-like, cast to nullable Int64
    - Else if >=80% parse to datetime -> convert to datetime
    This avoids showing dates as object and ints as float when possible without imputing.
    """
    out = df.copy()
    for c in list(out.columns):
        try:
            s = out[c]
            if s.dtype == object:
                # Try numeric coercion
                s_num = pd.to_numeric(s, errors='coerce')
                if s_num.notna().mean() >= 0.8:
                    # If integer-like, use pandas nullable Int64 dtype
                    if s_num.dropna().pipe(lambda x: np.all(np.isclose(x, np.round(x)))):
                        out[c] = s_num.round().astype('Int64')
                    else:
                        out[c] = s_num.astype('float64')
                    continue
                # Try datetime coercion
                s_dt = pd.to_datetime(s, errors='coerce', infer_datetime_format=True)
                if s_dt.notna().mean() >= 0.8:
                    out[c] = s_dt
        except Exception:
            continue
    return out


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
                # Count how many non-null values were adjusted by clipping
                changed = int(((before != clipped) & before.notna()).sum())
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
        "friendly_dtypes": _friendly_dtypes_map(df),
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
        "friendly_dtypes": _friendly_dtypes_map(df),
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
    # Coerce obvious types to report accurate Python/pandas dtypes (int64/Int64, float64, datetime64[ns], bool, object)
    df_types = _coerce_obvious_types_for_profile(df)
    return {
        "rows": int(df.shape[0]),
        "columns": int(df.shape[1]),
        "dtypes": {str(k): str(v) for k, v in df_types.dtypes.items()},
        "friendly_dtypes": _friendly_dtypes_map(df),
        "missing_counts": {str(k): int(v) for k, v in df.isna().sum().items()},
        "duplicate_count": int(df.duplicated().sum()),
        "columns_list": [str(c) for c in df.columns],
        "size": int(df.size),
    }
