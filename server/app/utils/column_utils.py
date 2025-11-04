import pandas as pd
import numpy as np
from typing import List, Tuple, Union, Optional

def detect_column_type(series: pd.Series) -> str:
    """
    Enhanced Power BI-like column type detection with safe ordering.
    Returns one of: 'whole number', 'decimal number', 'text', 'datetime', 'categorical'

    Important: We prioritize numeric detection before datetime to avoid
    misclassifying integers as timestamps.
    """
    try:
        # Handle empty series
        if series.empty:
            return 'text'

        # Remove null values for type detection
        clean_series = series.dropna()
        if clean_series.empty:
            return 'text'

        # Get base dtype and sample
        dtype = str(clean_series.dtype)
        sample = clean_series.head(1000)  # Limit sample size for performance

        # 1) STRONGLY TYPED NUMERIC COLUMNS
        if dtype.startswith(('int', 'float')):
            try:
                # If any value has a fractional part, it's decimal
                if dtype.startswith('int'):
                    return 'whole number'
                # float column: check if effectively all whole numbers
                is_whole = sample.apply(lambda x: float(x).is_integer()).all()
                return 'whole number' if is_whole else 'decimal number'
            except Exception:
                return 'decimal number'

        # 2) DATETIME DTYPE COLUMNS
        if dtype.startswith('datetime64'):
            return 'datetime'

        # 3) OBJECT/STRING COLUMNS: try numeric first, then datetime
        if dtype == 'object':
            # Try converting to numeric (handle formatted numbers)
            cleaned = (
                clean_series.astype(str)
                .str.replace(',', '', regex=False)
                .str.replace('$', '', regex=False)
                .str.replace('%', '', regex=False)
                .str.strip()
            )

            numeric_coerced = pd.to_numeric(cleaned, errors='coerce')
            numeric_ratio = numeric_coerced.notna().mean()

            # If majority are numeric, classify as numeric
            if numeric_ratio >= 0.8:
                # Percentage or currency hint -> decimal
                if cleaned.str.contains('%', regex=False).any() or cleaned.str.contains('$', regex=False).any():
                    return 'decimal number'
                # Determine whole vs decimal
                head_sample = numeric_coerced.dropna().head(1000)
                if not head_sample.empty and head_sample.apply(lambda x: float(x).is_integer()).all():
                    return 'whole number'
                return 'decimal number'

            # If not numeric: check for datetime ONLY if strings look like dates
            looks_like_date = cleaned.str.contains(r"[-/]|T|\bjan\b|\bfeb\b|\bmar\b|\bapr\b|\bmay\b|\bjun\b|\bjul\b|\baug\b|\bsep\b|\boct\b|\bnov\b|\bdec\b",
                                                   case=False, regex=True).mean() >= 0.5
            if looks_like_date:
                dt_coerced = pd.to_datetime(cleaned, errors='coerce', infer_datetime_format=True)
                if dt_coerced.notna().mean() >= 0.8:
                    return 'datetime'

            # Otherwise, determine categorical vs text
            unique_count = int(clean_series.nunique())
            total_count = int(len(clean_series))

            # Common categorical patterns
            lower_sample = sample.astype(str).str.lower()
            yes_no_set = {'yes', 'no', 'true', 'false', 'y', 'n', 't', 'f'}
            if set(lower_sample.unique()).issubset(yes_no_set):
                return 'categorical'

            # Categorical by cardinality
            if unique_count <= 20:
                return 'categorical'
            if total_count > 50 and (unique_count / max(total_count, 1) < 0.15):
                return 'categorical'

            # Short codes likely categorical
            avg_length = sample.astype(str).str.len().mean()
            if avg_length < 3 and unique_count < total_count * 0.3:
                return 'categorical'

            # Default text for object types
            return 'text'

        # Fallback for other types
        return 'text'

    except Exception:
        # Be safe: default to text on unexpected errors
        return 'text'

def get_recommended_visualizations(x_type: str, y_type: Optional[str] = None) -> List[dict]:
    """
    Get recommended visualization types based on column types.
    Returns a list of dictionaries with visualization info.
    """
    recommendations = []
    
    def add_recommendation(chart_type: str, confidence: float, description: str):
        recommendations.append({
            'type': chart_type,
            'confidence': confidence,
            'description': description
        })

    # Single column visualizations
    if not y_type:
        if x_type == 'categorical':
            add_recommendation('pie', 0.9, 'Show distribution of categories')
            add_recommendation('bar', 0.8, 'Compare categories')
        elif x_type in ['whole number', 'decimal number']:
            add_recommendation('histogram', 0.9, 'Show distribution of values')
            add_recommendation('box', 0.7, 'Show statistical summary')
        elif x_type == 'datetime':
            add_recommendation('timeline', 0.9, 'Show events over time')
        return recommendations

    # Two-column visualizations
    if x_type == 'datetime':
        if y_type in ['whole number', 'decimal number']:
            add_recommendation('line', 0.9, 'Show trends over time')
            add_recommendation('area', 0.7, 'Show cumulative trends')
        else:
            add_recommendation('bar', 0.8, 'Compare categories over time')

    elif x_type == 'categorical':
        if y_type in ['whole number', 'decimal number']:
            add_recommendation('bar', 0.9, 'Compare numeric values across categories')
            add_recommendation('pie', 0.7, 'Show proportional distribution')
        else:
            add_recommendation('heatmap', 0.8, 'Show category relationships')

    elif x_type in ['whole number', 'decimal number']:
        if y_type in ['whole number', 'decimal number']:
            add_recommendation('scatter', 0.9, 'Show correlation between numbers')
            add_recommendation('line', 0.7, 'Show trends if ordered')
        else:
            add_recommendation('bar', 0.8, 'Compare categories by number')

    return recommendations

def validate_aggregation(series: pd.Series, agg_type: str) -> Tuple[bool, str]:
    """
    Validate if an aggregation type is appropriate for a series.
    Returns (is_valid, reason)
    """
    try:
        # Try to convert to numeric, handling formatted numbers
        if series.dtype == 'object':
            series = series.str.replace(',', '')\
                         .str.replace('$', '')\
                         .str.replace('%', '')\
                         .str.strip()
        numeric_series = pd.to_numeric(series, errors='coerce')
        
        # Check for sufficient valid numeric values
        valid_count = numeric_series.notna().sum()
        if valid_count < len(series) * 0.5:
            return False, "Less than 50% valid numeric values"

        # Validate specific aggregation types
        if agg_type == 'sum':
            if numeric_series.min() < 0 and numeric_series.max() > 0:
                return True, "Warning: Contains both positive and negative values"
            return True, "Valid for summation"
            
        elif agg_type == 'average':
            if numeric_series.std() / numeric_series.mean() > 2:
                return True, "Warning: High variance in values"
            return True, "Valid for averaging"
            
        elif agg_type in ['min', 'max']:
            return True, "Valid for min/max"
            
        elif agg_type == 'count':
            return True, "Valid for counting"
            
        return False, f"Unknown aggregation type: {agg_type}"
        
    except Exception as e:
        return False, str(e)