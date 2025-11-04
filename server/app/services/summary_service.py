import pandas as pd
import numpy as np
from typing import List, Dict, Any
from datetime import datetime
import logging
from app.schemas.visualization_summary import VisualizationSummaryResponse, VisualSummaryInput

logger = logging.getLogger(__name__)

class SummaryService:
    @staticmethod
    def _calculate_correlations(data: pd.DataFrame) -> List[Dict[str, Any]]:
        """Calculate correlations between numeric columns"""
        numeric_cols = data.select_dtypes(include=[np.number]).columns
        correlations = []
        
        if len(numeric_cols) > 1:
            corr_matrix = data[numeric_cols].corr()
            for i in range(len(numeric_cols)):
                for j in range(i + 1, len(numeric_cols)):
                    col1, col2 = numeric_cols[i], numeric_cols[j]
                    corr_value = corr_matrix.iloc[i, j]
                    if abs(corr_value) > 0.5:  # Only include strong correlations
                        correlations.append({
                            "fields": [col1, col2],
                            "correlation": round(corr_value, 3),
                            "strength": "strong" if abs(corr_value) > 0.7 else "moderate"
                        })
        
        return correlations

    @staticmethod
    def _identify_trends(data: pd.DataFrame, time_column: str = None) -> List[Dict[str, Any]]:
        """Identify trends in the data"""
        trends = []
        numeric_cols = data.select_dtypes(include=[np.number]).columns
        
        for col in numeric_cols:
            series = data[col]
            trend = {
                "field": col,
                "mean": round(series.mean(), 2),
                "median": round(series.median(), 2),
                "std": round(series.std(), 2),
                "trend_direction": "increasing" if series.is_monotonic_increasing else
                                "decreasing" if series.is_monotonic_decreasing else "fluctuating"
            }
            trends.append(trend)
        
        return trends

    @staticmethod
    def _generate_insights(correlations: List[Dict[str, Any]], trends: List[Dict[str, Any]]) -> List[str]:
        """Generate insights based on correlations and trends"""
        insights = []
        
        # Correlation insights
        for corr in correlations:
            if corr["correlation"] > 0.7:
                insights.append(
                    f"Strong positive correlation ({corr['correlation']:.2f}) found between {corr['fields'][0]} and {corr['fields'][1]}"
                )
            elif corr["correlation"] < -0.7:
                insights.append(
                    f"Strong negative correlation ({corr['correlation']:.2f}) found between {corr['fields'][0]} and {corr['fields'][1]}"
                )
        
        # Trend insights
        for trend in trends:
            insights.append(
                f"{trend['field']} shows a {trend['trend_direction']} trend with mean {trend['mean']:.2f}"
            )
        
        return insights

    @staticmethod
    def _generate_recommendations(
        correlations: List[Dict[str, Any]], 
        trends: List[Dict[str, Any]]
    ) -> List[str]:
        """Generate recommendations based on analysis"""
        recommendations = []
        
        # Correlation-based recommendations
        strong_correlations = [c for c in correlations if abs(c["correlation"]) > 0.7]
        if strong_correlations:
            recommendations.append(
                "Consider creating scatter plots for strongly correlated variables to visualize relationships"
            )
        
        # Trend-based recommendations
        increasing_trends = [t for t in trends if t["trend_direction"] == "increasing"]
        decreasing_trends = [t for t in trends if t["trend_direction"] == "decreasing"]
        
        if increasing_trends:
            recommendations.append(
                f"Monitor rapidly increasing trends in: {', '.join([t['field'] for t in increasing_trends])}"
            )
        if decreasing_trends:
            recommendations.append(
                f"Investigate decreasing trends in: {', '.join([t['field'] for t in decreasing_trends])}"
            )
        
        return recommendations

    def generate_summary(
        self, 
        visuals: List[VisualSummaryInput], 
        file_data: pd.DataFrame
    ) -> VisualizationSummaryResponse:
        """Generate comprehensive summary from visualizations and data"""
        try:
            # Calculate correlations
            correlations = self._calculate_correlations(file_data)
            
            # Identify trends
            trends = self._identify_trends(file_data)
            
            # Generate insights
            insights = self._generate_insights(correlations, trends)
            
            # Generate recommendations
            recommendations = self._generate_recommendations(correlations, trends)
            
            # Create overall summary
            summary = "\n".join([
                "Data Analysis Summary:",
                f"- Analyzed {len(visuals)} visualizations",
                f"- Found {len(correlations)} significant correlations",
                f"- Identified {len(trends)} notable trends",
                f"- Generated {len(insights)} insights"
            ])
            
            # Calculate confidence score based on data quality
            confidence_score = min(0.95, 0.5 + (len(insights) * 0.1))
            
            return VisualizationSummaryResponse(
                summary=summary,
                insights=insights,
                correlations=correlations,
                trends=trends,
                recommendations=recommendations,
                generated_at=datetime.now(),
                confidence_score=confidence_score
            )
        
        except Exception as e:
            logger.error(f"Error generating summary: {str(e)}")
            raise