import pandas as pd
import numpy as np
from typing import Dict, List, Any, Optional, Tuple
import re
from datetime import datetime, timedelta
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.cluster import KMeans
from sklearn.ensemble import IsolationForest
from scipy import stats
import json
import logging

logger = logging.getLogger(__name__)

class DataAnalysisUtils:
    """Utility functions for data analysis and processing"""
    
    @staticmethod
    def detect_column_types(df: pd.DataFrame) -> Dict[str, str]:
        """Automatically detect semantic types of columns"""
        
        column_types = {}
        
        for column in df.columns:
            col_lower = column.lower()
            sample_values = df[column].dropna().head(100)
            
            # Check for date/time columns
            if any(keyword in col_lower for keyword in ['date', 'time', 'created', 'updated', 'timestamp']):
                column_types[column] = 'datetime'
            elif pd.api.types.is_datetime64_any_dtype(df[column]):
                column_types[column] = 'datetime'
            
            # Check for categorical columns
            elif df[column].dtype == 'object':
                unique_ratio = len(sample_values.unique()) / len(sample_values) if len(sample_values) > 0 else 0
                
                if unique_ratio < 0.05:  # Very few unique values
                    column_types[column] = 'categorical'
                elif any(keyword in col_lower for keyword in ['category', 'type', 'status', 'region', 'country', 'state']):
                    column_types[column] = 'categorical'
                elif sample_values.astype(str).str.len().max() < 50:  # Short text values
                    column_types[column] = 'categorical'
                else:
                    column_types[column] = 'text'
            
            # Check for ID columns
            elif any(keyword in col_lower for keyword in ['id', 'key', 'index']):
                column_types[column] = 'identifier'
            
            # Check for specific numeric types
            elif pd.api.types.is_numeric_dtype(df[column]):
                if any(keyword in col_lower for keyword in ['price', 'cost', 'revenue', 'amount', 'salary', 'value']):
                    column_types[column] = 'currency'
                elif any(keyword in col_lower for keyword in ['percent', 'rate', 'ratio']):
                    column_types[column] = 'percentage'
                elif any(keyword in col_lower for keyword in ['count', 'quantity', 'number', 'total']):
                    column_types[column] = 'count'
                else:
                    column_types[column] = 'numeric'
            
            # Default
            else:
                column_types[column] = 'unknown'
        
        return column_types

    @staticmethod
    def generate_data_profile(df: pd.DataFrame) -> Dict[str, Any]:
        """Generate comprehensive data profile"""
        
        profile = {
            'basic_info': {
                'rows': len(df),
                'columns': len(df.columns),
                'memory_usage': df.memory_usage(deep=True).sum(),
                'duplicate_rows': df.duplicated().sum()
            },
            'column_info': {},
            'data_quality': {
                'completeness': {},
                'validity': {},
                'consistency': {}
            }
        }
        
        column_types = DataAnalysisUtils.detect_column_types(df)
        
        for column in df.columns:
            col_info = {
                'type': str(df[column].dtype),
                'semantic_type': column_types.get(column, 'unknown'),
                'null_count': df[column].isnull().sum(),
                'null_percentage': df[column].isnull().sum() / len(df) * 100,
                'unique_count': df[column].nunique(),
                'unique_percentage': df[column].nunique() / len(df) * 100
            }
            
            # Add type-specific information
            if pd.api.types.is_numeric_dtype(df[column]):
                col_info.update({
                    'min': float(df[column].min()) if df[column].notna().any() else None,
                    'max': float(df[column].max()) if df[column].notna().any() else None,
                    'mean': float(df[column].mean()) if df[column].notna().any() else None,
                    'median': float(df[column].median()) if df[column].notna().any() else None,
                    'std': float(df[column].std()) if df[column].notna().any() else None,
                    'outliers': len(DataAnalysisUtils.detect_outliers(df[column]))
                })
            
            elif df[column].dtype == 'object':
                col_info.update({
                    'avg_length': df[column].astype(str).str.len().mean(),
                    'max_length': df[column].astype(str).str.len().max(),
                    'most_common': df[column].value_counts().head(5).to_dict()
                })
            
            profile['column_info'][column] = col_info
            
            # Data quality metrics
            profile['data_quality']['completeness'][column] = 100 - col_info['null_percentage']
        
        return profile

    @staticmethod
    def detect_outliers(series: pd.Series, method: str = 'iqr') -> List[int]:
        """Detect outliers in a numeric series"""
        
        if not pd.api.types.is_numeric_dtype(series):
            return []
        
        series_clean = series.dropna()
        if len(series_clean) < 4:
            return []
        
        if method == 'iqr':
            Q1 = series_clean.quantile(0.25)
            Q3 = series_clean.quantile(0.75)
            IQR = Q3 - Q1
            
            lower_bound = Q1 - 1.5 * IQR
            upper_bound = Q3 + 1.5 * IQR
            
            outlier_mask = (series < lower_bound) | (series > upper_bound)
            return series[outlier_mask].index.tolist()
        
        elif method == 'zscore':
            z_scores = np.abs(stats.zscore(series_clean))
            outlier_indices = series_clean[z_scores > 3].index.tolist()
            return outlier_indices
        
        elif method == 'isolation_forest':
            try:
                iso_forest = IsolationForest(contamination=0.1, random_state=42)
                outliers = iso_forest.fit_predict(series_clean.values.reshape(-1, 1))
                outlier_indices = series_clean[outliers == -1].index.tolist()
                return outlier_indices
            except:
                return []
        
        return []

    @staticmethod
    def suggest_visualizations(df: pd.DataFrame, query: str) -> List[Dict[str, Any]]:
        """Suggest appropriate visualizations based on data and query"""
        
        suggestions = []
        query_lower = query.lower()
        column_types = DataAnalysisUtils.detect_column_types(df)
        
        numeric_cols = [col for col, dtype in column_types.items() if dtype in ['numeric', 'currency', 'count']]
        categorical_cols = [col for col, dtype in column_types.items() if dtype == 'categorical']
        datetime_cols = [col for col, dtype in column_types.items() if dtype == 'datetime']
        
        # Time series visualizations
        if datetime_cols and numeric_cols:
            if any(word in query_lower for word in ['trend', 'over time', 'growth', 'change']):
                suggestions.append({
                    'chart_type': 'line',
                    'title': 'Time Series Trend',
                    'x_axis': datetime_cols[0],
                    'y_axis': numeric_cols[0],
                    'description': f'Shows trend of {numeric_cols[0]} over time',
                    'confidence': 0.9
                })
        
        # Comparison visualizations
        if categorical_cols and numeric_cols:
            if any(word in query_lower for word in ['compare', 'vs', 'versus', 'by']):
                suggestions.append({
                    'chart_type': 'bar',
                    'title': 'Category Comparison',
                    'x_axis': categorical_cols[0],
                    'y_axis': numeric_cols[0],
                    'description': f'Compares {numeric_cols[0]} across {categorical_cols[0]}',
                    'confidence': 0.8
                })
        
        # Distribution visualizations
        if any(word in query_lower for word in ['distribution', 'breakdown', 'percentage', 'share']):
            if categorical_cols:
                suggestions.append({
                    'chart_type': 'pie',
                    'title': 'Distribution Analysis',
                    'category': categorical_cols[0],
                    'value': numeric_cols[0] if numeric_cols else 'count',
                    'description': f'Shows distribution of {categorical_cols[0]}',
                    'confidence': 0.7
                })
        
        # Correlation analysis
        if len(numeric_cols) >= 2:
            if any(word in query_lower for word in ['correlation', 'relationship', 'scatter']):
                suggestions.append({
                    'chart_type': 'scatter',
                    'title': 'Correlation Analysis',
                    'x_axis': numeric_cols[0],
                    'y_axis': numeric_cols[1],
                    'description': f'Shows relationship between {numeric_cols[0]} and {numeric_cols[1]}',
                    'confidence': 0.8
                })
        
        return suggestions

class QueryProcessor:
    """Process and interpret natural language queries"""
    
    @staticmethod
    def extract_keywords(query: str) -> Dict[str, List[str]]:
        """Extract keywords from query for analysis"""
        
        query_lower = query.lower()
        
        # Chart type keywords
        chart_keywords = {
            'bar': ['bar', 'compare', 'comparison', 'versus', 'vs', 'by'],
            'line': ['trend', 'over time', 'growth', 'change', 'progression', 'timeline'],
            'pie': ['distribution', 'breakdown', 'percentage', 'share', 'proportion'],
            'area': ['area', 'cumulative', 'stacked'],
            'scatter': ['scatter', 'correlation', 'relationship', 'vs']
        }
        
        # Aggregation keywords
        aggregation_keywords = {
            'sum': ['total', 'sum', 'overall'],
            'mean': ['average', 'mean', 'avg'],
            'count': ['count', 'number of', 'how many'],
            'max': ['maximum', 'max', 'highest', 'top'],
            'min': ['minimum', 'min', 'lowest', 'bottom']
        }
        
        # Time period keywords
        time_keywords = {
            'daily': ['daily', 'per day', 'each day'],
            'weekly': ['weekly', 'per week', 'each week'],
            'monthly': ['monthly', 'per month', 'each month'],
            'yearly': ['yearly', 'per year', 'annually']
        }
        
        extracted = {
            'chart_type': [],
            'aggregation': [],
            'time_period': [],
            'filters': []
        }
        
        # Extract chart types
        for chart_type, keywords in chart_keywords.items():
            if any(keyword in query_lower for keyword in keywords):
                extracted['chart_type'].append(chart_type)
        
        # Extract aggregations
        for agg_type, keywords in aggregation_keywords.items():
            if any(keyword in query_lower for keyword in keywords):
                extracted['aggregation'].append(agg_type)
        
        # Extract time periods
        for period, keywords in time_keywords.items():
            if any(keyword in query_lower for keyword in keywords):
                extracted['time_period'].append(period)
        
        # Extract potential column names (simple approach)
        words = re.findall(r'\b\w+\b', query_lower)
        potential_columns = [word for word in words if len(word) > 2 and word not in 
                           ['the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her', 'was', 'one', 'our', 'out', 'day', 'get', 'has', 'him', 'his', 'how', 'man', 'new', 'now', 'old', 'see', 'two', 'way', 'who', 'boy', 'did', 'its', 'let', 'put', 'say', 'she', 'too', 'use']]
        
        extracted['potential_columns'] = potential_columns
        
        return extracted

    @staticmethod
    def match_columns_to_query(df: pd.DataFrame, query: str) -> Dict[str, Optional[str]]:
        """Match query terms to actual column names"""
        
        query_lower = query.lower()
        columns_lower = {col.lower(): col for col in df.columns}
        
        matches = {
            'x_axis': None,
            'y_axis': None,
            'category': None,
            'value': None
        }
        
        # Simple keyword matching
        for col_lower, col_original in columns_lower.items():
            if col_lower in query_lower:
                # Determine role based on data type
                if pd.api.types.is_numeric_dtype(df[col_original]):
                    if matches['y_axis'] is None:
                        matches['y_axis'] = col_original
                    elif matches['value'] is None:
                        matches['value'] = col_original
                elif df[col_original].dtype == 'object':
                    if matches['category'] is None:
                        matches['category'] = col_original
                    elif matches['x_axis'] is None:
                        matches['x_axis'] = col_original
                elif pd.api.types.is_datetime64_any_dtype(df[col_original]):
                    if matches['x_axis'] is None:
                        matches['x_axis'] = col_original
        
        return matches

class ChartDataProcessor:
    """Process data for different chart types"""
    
    @staticmethod
    def prepare_bar_chart_data(
        df: pd.DataFrame, 
        x_col: str, 
        y_col: str, 
        aggregation: str = 'sum',
        limit: int = 20
    ) -> List[Dict[str, Any]]:
        """Prepare data for bar chart"""
        
        try:
            if aggregation == 'sum':
                grouped = df.groupby(x_col)[y_col].sum()
            elif aggregation == 'mean':
                grouped = df.groupby(x_col)[y_col].mean()
            elif aggregation == 'count':
                grouped = df.groupby(x_col)[y_col].count()
            elif aggregation == 'max':
                grouped = df.groupby(x_col)[y_col].max()
            elif aggregation == 'min':
                grouped = df.groupby(x_col)[y_col].min()
            else:
                grouped = df.groupby(x_col)[y_col].sum()
            
            # Sort and limit
            grouped = grouped.sort_values(ascending=False).head(limit)
            
            return [
                {
                    'name': str(name),
                    'value': float(value) if pd.notna(value) else 0,
                    'formatted_value': ChartDataProcessor._format_value(value, y_col)
                }
                for name, value in grouped.items()
            ]
            
        except Exception as e:
            logger.error(f"Error preparing bar chart data: {str(e)}")
            return []

    @staticmethod
    def prepare_line_chart_data(
        df: pd.DataFrame, 
        x_col: str, 
        y_col: str, 
        aggregation: str = 'sum',
        time_period: str = 'daily'
    ) -> List[Dict[str, Any]]:
        """Prepare data for line chart"""
        
        try:
            # Convert x_col to datetime if not already
            if not pd.api.types.is_datetime64_any_dtype(df[x_col]):
                df[x_col] = pd.to_datetime(df[x_col], errors='coerce')
            
            # Group by time period
            if time_period == 'daily':
                df['period'] = df[x_col].dt.date
            elif time_period == 'weekly':
                df['period'] = df[x_col].dt.to_period('W')
            elif time_period == 'monthly':
                df['period'] = df[x_col].dt.to_period('M')
            elif time_period == 'yearly':
                df['period'] = df[x_col].dt.to_period('Y')
            else:
                df['period'] = df[x_col].dt.date
            
            # Aggregate
            if aggregation == 'sum':
                grouped = df.groupby('period')[y_col].sum()
            elif aggregation == 'mean':
                grouped = df.groupby('period')[y_col].mean()
            elif aggregation == 'count':
                grouped = df.groupby('period')[y_col].count()
            else:
                grouped = df.groupby('period')[y_col].sum()
            
            return [
                {
                    'name': str(period),
                    'value': float(value) if pd.notna(value) else 0,
                    'formatted_value': ChartDataProcessor._format_value(value, y_col)
                }
                for period, value in grouped.items()
            ]
            
        except Exception as e:
            logger.error(f"Error preparing line chart data: {str(e)}")
            return []

    @staticmethod
    def prepare_pie_chart_data(
        df: pd.DataFrame, 
        category_col: str, 
        value_col: Optional[str] = None,
        limit: int = 10
    ) -> List[Dict[str, Any]]:
        """Prepare data for pie chart"""
        
        try:
            if value_col and value_col in df.columns:
                grouped = df.groupby(category_col)[value_col].sum()
            else:
                grouped = df[category_col].value_counts()
            
            # Get top categories
            grouped = grouped.sort_values(ascending=False).head(limit)
            
            return [
                {
                    'name': str(name),
                    'value': float(value) if pd.notna(value) else 0,
                    'formatted_value': ChartDataProcessor._format_value(value, value_col or 'count')
                }
                for name, value in grouped.items()
            ]
            
        except Exception as e:
            logger.error(f"Error preparing pie chart data: {str(e)}")
            return []

    @staticmethod
    def _format_value(value: float, column_name: str) -> str:
        """Format value for display"""
        
        if pd.isna(value):
            return "N/A"
        
        column_lower = column_name.lower()
        
        if any(keyword in column_lower for keyword in ['price', 'cost', 'revenue', 'amount', 'salary']):
            return f"${value:,.2f}"
        elif any(keyword in column_lower for keyword in ['percent', 'rate']):
            return f"{value:.1f}%"
        elif any(keyword in column_lower for keyword in ['count', 'quantity', 'number']):
            return f"{int(value):,}"
        else:
            return f"{value:,.2f}"

class InsightGenerator:
    """Generate AI insights from data analysis"""
    
    @staticmethod
    def generate_statistical_insights(df: pd.DataFrame, column: str) -> List[Dict[str, Any]]:
        """Generate statistical insights for a column"""
        
        insights = []
        
        if not pd.api.types.is_numeric_dtype(df[column]):
            return insights
        
        values = df[column].dropna()
        if len(values) < 2:
            return insights
        
        try:
            # Basic statistics
            mean_val = values.mean()
            median_val = values.median()
            std_val = values.std()
            
            # Skewness analysis
            skewness = values.skew()
            if abs(skewness) > 1:
                direction = "right" if skewness > 0 else "left"
                insights.append({
                    'type': 'distribution',
                    'title': f'{column} Distribution is Skewed',
                    'description': f'The data is {direction}-skewed, indicating most values are {"lower" if skewness > 0 else "higher"} than average',
                    'confidence': min(90, int(abs(skewness) * 30))
                })
            
            # Outlier detection
            outliers = DataAnalysisUtils.detect_outliers(values)
            if len(outliers) > len(values) * 0.05:  # More than 5% outliers
                insights.append({
                    'type': 'anomaly',
                    'title': f'Outliers Detected in {column}',
                    'description': f'Found {len(outliers)} outlier values ({len(outliers)/len(values)*100:.1f}% of data)',
                    'confidence': 80
                })
            
            # Variance analysis
            cv = std_val / mean_val if mean_val != 0 else 0  # Coefficient of variation
            if cv > 1:
                insights.append({
                    'type': 'variability',
                    'title': f'High Variability in {column}',
                    'description': f'The data shows high variability (CV = {cv:.2f}), indicating inconsistent values',
                    'confidence': 75
                })
            
        except Exception as e:
            logger.error(f"Error generating statistical insights: {str(e)}")
        
        return insights

    @staticmethod
    def generate_trend_insights(df: pd.DataFrame, time_col: str, value_col: str) -> List[Dict[str, Any]]:
        """Generate trend-based insights"""
        
        insights = []
        
        try:
            # Sort by time
            df_sorted = df.sort_values(time_col)
            values = df_sorted[value_col].dropna()
            
            if len(values) < 3:
                return insights
            
            # Calculate trend
            x = np.arange(len(values))
            y = values.values
            
            slope, intercept, r_value, p_value, std_err = stats.linregress(x, y)
            
            # Trend strength
            r_squared = r_value ** 2
            
            if r_squared > 0.5:  # Strong trend
                direction = "upward" if slope > 0 else "downward"
                insights.append({
                    'type': 'trend',
                    'title': f'Strong {direction.title()} Trend',
                    'description': f'{value_col} shows a {direction} trend with {r_squared:.1%} predictability',
                    'confidence': int(r_squared * 100)
                })
            
            # Recent changes
            if len(values) >= 10:
                recent_avg = values.tail(5).mean()
                earlier_avg = values.head(5).mean()
                
                if recent_avg > earlier_avg * 1.1:  # 10% increase
                    change_pct = (recent_avg - earlier_avg) / earlier_avg * 100
                    insights.append({
                        'type': 'recent_change',
                        'title': 'Recent Improvement Detected',
                        'description': f'Recent values are {change_pct:.1f}% higher than earlier values',
                        'confidence': 85
                    })
                elif recent_avg < earlier_avg * 0.9:  # 10% decrease
                    change_pct = (earlier_avg - recent_avg) / earlier_avg * 100
                    insights.append({
                        'type': 'recent_change',
                        'title': 'Recent Decline Detected',
                        'description': f'Recent values are {change_pct:.1f}% lower than earlier values',
                        'confidence': 85
                    })
            
        except Exception as e:
            logger.error(f"Error generating trend insights: {str(e)}")
        
        return insights