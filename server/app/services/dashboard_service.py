import pandas as pd
import numpy as np
from pathlib import Path
from typing import List, Dict, Any, Optional, Tuple
from app.schemas.visualization_summary import VisualSummaryInput, VisualizationSummaryResponse
from datetime import datetime, timedelta
import json
import logging
"""
Optional heavy dependencies are guarded to allow the API to start even when
scientific/AI packages are not installed in the current Python environment
(e.g., on Python versions without wheels).
"""
try:
    from sklearn.preprocessing import StandardScaler  # type: ignore
    from sklearn.cluster import KMeans  # type: ignore
except Exception:  # ImportError and others
    StandardScaler = None  # type: ignore
    KMeans = None  # type: ignore

try:
    from scipy import stats  # type: ignore
except Exception:
    stats = None  # type: ignore

try:
    import google.generativeai as genai  # type: ignore
except Exception:
    genai = None  # type: ignore

try:
    from bson import ObjectId  # type: ignore
except Exception:
    # Fallback: when pymongo/bson isn't installed, treat ids as strings
    ObjectId = lambda x: x  # type: ignore
import uuid
import re

from app.models.dashboard_model import *
from app.schemas.dashboard_schemas import *
from app.database import files_collection
from app.config import Config
from app.services.summary_service import SummaryService
from app.schemas.visualization_summary import VisualizationSummaryRequest, VisualizationSummaryResponse

# Fix: Import dashboard_collection properly
try:
    from app.database import dashboard_collection
except ImportError:
    # Fallback if not in main database file
    from pymongo import MongoClient
    client = MongoClient(Config.MONGO_URI)
    db = client[Config.DATABASE_NAME]
    dashboard_collection = db.dashboard_visualizations

logger = logging.getLogger(__name__)

class DashboardService:
    def __init__(self):
        self.summary_service = SummaryService()
        self.genai_client = genai
        if self.genai_client is not None and getattr(Config, 'GOOGLE_API_KEY', None):
            try:
                self.genai_client.configure(api_key=Config.GOOGLE_API_KEY)
            except Exception:
                # Don't fail startup if configuration fails
                self.genai_client = None
            
    async def generate_visualization_summary(
        self,
        file_id: str,
        visuals: List[VisualSummaryInput]
    ) -> VisualizationSummaryResponse:
        """Generate summary insights for visualizations"""
        try:
            # Get file data
            file_data = await self._get_file_data(file_id, use_cleaned_data=True)
            
            # Generate summary using SummaryService
            return self.summary_service.generate_summary(visuals, file_data)
            
        except Exception as e:
            logger.error(f"Error generating visualization summary: {str(e)}")
            raise
        
    async def process_natural_language_query(
        self, 
        query: str, 
        file_id: Optional[str] = None,
        use_cleaned_data: bool = True,
        filters: Optional[FilterOptions] = None
    ) -> QueryAnalysisResponse:
        """Process a natural language query and generate visualization"""
        
        start_time = datetime.now()
        
        try:
            # Get file data
            file_data = await self._get_file_data(file_id, use_cleaned_data)
            
            # Interpret the query using AI
            interpretation = await self._interpret_query(query, file_data)
            
            # Generate visualization based on interpretation
            visualization = await self._generate_visualization(
                interpretation, file_data, query, file_id
            )
            
            # Generate AI insights
            insights = await self._generate_insights(file_data, visualization, query)
            
            # Generate suggested follow-up queries
            suggested_queries = await self._generate_suggested_queries(query, file_data)
            
            processing_time = (datetime.now() - start_time).total_seconds()
            
            return QueryAnalysisResponse(
                interpretation=interpretation,
                visualization=visualization,
                insights=insights,
                suggested_follow_ups=suggested_queries,
                processing_time=processing_time,
                data_source_info=await self._get_data_source_info(file_id)
            )
            
        except Exception as e:
            logger.error(f"Error processing query '{query}': {str(e)}")
            raise

    async def _get_file_data(self, file_id: Optional[str], use_cleaned_data: bool) -> pd.DataFrame:
        """Get file data (cleaned or raw)"""
        
        if not file_id:
            # Return mock data if no file_id provided
            return self._generate_mock_data()
        
        try:
            # Get file info from database
            file_doc = files_collection.find_one({"_id": ObjectId(file_id)})
            if not file_doc:
                raise ValueError(f"File with ID {file_id} not found")
            
            # Choose file path
            if use_cleaned_data and file_doc.get("cleaned_file_path"):
                file_path = Path(file_doc["cleaned_file_path"])
            else:
                file_path = Path(file_doc["file_path"])
            
            if not file_path.exists():
                raise ValueError(f"File not found at path: {file_path}")
            
            # Read the file
            if str(file_path).endswith(('.xlsx', '.xls')):
                df = pd.read_excel(file_path)
            else:
                df = pd.read_csv(file_path)
            
            logger.info(f"Loaded data with shape: {df.shape}")
            return df
            
        except Exception as e:
            logger.error(f"Error reading file: {str(e)}")
            # Fallback to mock data
            return self._generate_mock_data()

    def _generate_mock_data(self) -> pd.DataFrame:
        """Generate mock data for testing"""
        
        dates = pd.date_range(start='2024-01-01', end='2024-06-30', freq='D')
        np.random.seed(42)
        
        data = {
            'date': dates,
            'revenue': np.random.normal(50000, 10000, len(dates)).cumsum(),
            'users': np.random.poisson(1000, len(dates)).cumsum(),
            'conversion_rate': np.random.uniform(2, 8, len(dates)),
            'region': np.random.choice(['North', 'South', 'East', 'West'], len(dates)),
            'product_category': np.random.choice(['A', 'B', 'C', 'D'], len(dates)),
            'customer_satisfaction': np.random.uniform(3.5, 5.0, len(dates))
        }
        
        return pd.DataFrame(data)

    async def _interpret_query(self, query: str, data: pd.DataFrame) -> QueryInterpretationResponse:
        """Use AI to interpret the natural language query"""
        
        # Analyze the data structure
        data_info = {
            'columns': list(data.columns),
            'dtypes': {col: str(dtype) for col, dtype in data.dtypes.items()},
            'shape': data.shape,
            'numeric_columns': data.select_dtypes(include=[np.number]).columns.tolist(),
            'categorical_columns': data.select_dtypes(include=['object']).columns.tolist(),
            'date_columns': []
        }
        
        # Fix: Check for datetime columns properly
        for col in data.columns:
            if pd.api.types.is_datetime64_any_dtype(data[col]):
                data_info['date_columns'].append(col)
        
        # Create AI prompt
        prompt = f"""
        Analyze this natural language query for data visualization:
        Query: "{query}"
        
        Available data:
        - Columns: {data_info['columns']}
        - Numeric columns: {data_info['numeric_columns']}
        - Categorical columns: {data_info['categorical_columns']}
        - Date columns: {data_info['date_columns']}
        - Data shape: {data_info['shape'][0]} rows, {data_info['shape'][1]} columns
        
        Provide analysis in JSON format:
        {{
            "understanding": "Clear explanation of what the user wants",
            "data_points": ["specific", "analysis", "points"],
            "confidence": 85,
            "predicted_chart_type": "bar",
            "suggested_metrics": ["metric1", "metric2"],
            "x_axis": "column_name_for_x_axis",
            "y_axis": "column_name_for_y_axis",
            "grouping": "optional_grouping_column",
            "aggregation": "sum",
            "filters": ["any", "suggested", "filters"]
        }}
        """
        
        try:
            if (genai is not None) and getattr(Config, 'GOOGLE_API_KEY', None):
                model = genai.GenerativeModel('gemini-1.5-pro')
                response = model.generate_content(prompt)
                
                # Parse the AI response
                response_text = response.text.strip()
                response_text = re.sub(r'```json\s*|\s*```', '', response_text)
                
                ai_analysis = json.loads(response_text)
                
                return QueryInterpretationResponse(
                    query=query,
                    understanding=ai_analysis.get('understanding', ''),
                    data_points=ai_analysis.get('data_points', []),
                    confidence=ai_analysis.get('confidence', 70),
                    predicted_chart_type=ChartType(ai_analysis.get('predicted_chart_type', 'bar')),
                    suggested_metrics=ai_analysis.get('suggested_metrics', [])
                )
            else:
                raise ValueError("Google API key not configured")
                
        except Exception as e:
            logger.error(f"Error interpreting query with AI: {str(e)}")
            # Fallback to rule-based interpretation
            return self._fallback_query_interpretation(query, data_info)

    def _fallback_query_interpretation(self, query: str, data_info: Dict) -> QueryInterpretationResponse:
        """Fallback rule-based query interpretation"""
        
        query_lower = query.lower()
        
        # Determine chart type
        if any(word in query_lower for word in ['trend', 'over time', 'growth', 'change']):
            chart_type = ChartType.LINE
        elif any(word in query_lower for word in ['compare', 'vs', 'versus', 'between']):
            chart_type = ChartType.BAR
        elif any(word in query_lower for word in ['distribution', 'breakdown', 'percentage', 'share']):
            chart_type = ChartType.PIE
        else:
            chart_type = ChartType.BAR
        
        return QueryInterpretationResponse(
            query=query,
            understanding=f"Analysis request for data visualization using {chart_type.value} chart",
            data_points=[f"Using {data_info['shape'][0]} data points", f"From {len(data_info['columns'])} columns"],
            confidence=60,
            predicted_chart_type=chart_type,
            suggested_metrics=data_info['numeric_columns'][:3]
        )

    async def _generate_visualization(
        self, 
        interpretation: QueryInterpretationResponse, 
        data: pd.DataFrame,
        original_query: str,
        file_id: Optional[str]
    ) -> VisualizationResponse:
        """Generate visualization based on interpretation"""
        
        try:
            # Extract data for visualization
            viz_data = self._extract_visualization_data(
                data, interpretation, original_query
            )
            
            # Create visualization object
            viz_id = str(uuid.uuid4())
            
            # Store visualization in database
            visualization_doc = {
                'id': viz_id,
                'title': self._generate_title(original_query, interpretation),
                'description': interpretation.understanding,
                'chart_type': interpretation.predicted_chart_type.value,
                'data': [point.dict() for point in viz_data],
                'query': original_query,
                'file_id': file_id,
                'created_at': datetime.utcnow(),
                'updated_at': datetime.utcnow(),
                'metadata': {
                    'confidence': interpretation.confidence,
                    'data_points_count': len(viz_data)
                }
            }
            
            # Save to dashboard collection
            try:
                dashboard_collection.insert_one(visualization_doc)
            except Exception as e:
                logger.warning(f"Could not save visualization to database: {str(e)}")
            
            return VisualizationResponse(
                id=viz_id,
                title=visualization_doc['title'],
                description=visualization_doc['description'],
                chart_type=ChartType(visualization_doc['chart_type']),
                data=[ChartDataPointResponse(**point.dict()) for point in viz_data],
                query=original_query,
                created_at=visualization_doc['created_at'],
                updated_at=visualization_doc['updated_at'],
                metadata=visualization_doc['metadata']
            )
            
        except Exception as e:
            logger.error(f"Error generating visualization: {str(e)}")
            raise

    def _extract_visualization_data(
        self, 
        data: pd.DataFrame, 
        interpretation: QueryInterpretationResponse,
        query: str
    ) -> List[ChartDataPointResponse]:
        """Extract and format data for visualization"""
        
        query_lower = query.lower()
        viz_data = []
        
        logger.info(f"Extracting visualization data. Available columns: {list(data.columns)}")
        logger.info(f"Query: {query_lower}")
        
        try:
            # SALES TRENDS ANALYSIS
            if 'sales' in query_lower or 'sale' in query_lower:
                # Look for sales-related columns
                sales_cols = [col for col in data.columns if any(word in col.lower() for word in ['sale', 'sales', 'total_sale', 'revenue', 'amount'])]
                date_cols = [col for col in data.columns if any(word in col.lower() for word in ['date', 'time', 'created', 'timestamp'])]
                
                if sales_cols and 'trend' in query_lower:
                    sales_col = sales_cols[0]
                    
                    # Check if we have a date column
                    if date_cols:
                        date_col = date_cols[0]
                        
                        # Try to convert to datetime if not already
                        if not pd.api.types.is_datetime64_any_dtype(data[date_col]):
                            data[date_col] = pd.to_datetime(data[date_col], errors='coerce')
                        
                        # Group by date and sum sales
                        if pd.api.types.is_datetime64_any_dtype(data[date_col]):
                            # Daily sales
                            data_sorted = data.sort_values(date_col)
                            grouped = data_sorted.groupby(data_sorted[date_col].dt.date)[sales_col].sum()
                            
                            viz_data = [
                                ChartDataPointResponse(
                                    name=str(date), 
                                    value=float(value),
                                    formatted_value=f"${value:,.2f}" if 'price' in sales_col.lower() or 'amount' in sales_col.lower() else f"{value:,.2f}"
                                )
                                for date, value in grouped.items()
                            ]
                            
                            logger.info(f"Created {len(viz_data)} data points from date-based sales trends")
                    
                    # Fallback: if no date column, show by transaction or product
                    if not viz_data:
                        product_cols = [col for col in data.columns if any(word in col.lower() for word in ['product', 'item', 'category'])]
                        
                        if product_cols:
                            product_col = product_cols[0]
                            grouped = data.groupby(product_col)[sales_col].sum().sort_values(ascending=False)
                            
                            viz_data = [
                                ChartDataPointResponse(
                                    name=str(name), 
                                    value=float(value),
                                    formatted_value=f"${value:,.2f}"
                                )
                                for name, value in grouped.head(15).items()
                            ]
                            
                            logger.info(f"Created {len(viz_data)} data points from product-based sales")
                
                # If still no data, show total sales by any available category
                if not viz_data and sales_cols:
                    sales_col = sales_cols[0]
                    # Get first categorical column
                    cat_cols = data.select_dtypes(include=['object']).columns.tolist()
                    
                    if cat_cols:
                        cat_col = cat_cols[0]
                        grouped = data.groupby(cat_col)[sales_col].sum().sort_values(ascending=False)
                        
                        viz_data = [
                            ChartDataPointResponse(
                                name=str(name), 
                                value=float(value),
                                formatted_value=f"${value:,.2f}"
                            )
                            for name, value in grouped.head(10).items()
                        ]
                        
                        logger.info(f"Created {len(viz_data)} data points from category-based sales")
            
            # REVENUE ANALYSIS
            elif 'revenue' in query_lower and any(col in data.columns for col in ['revenue', 'sales', 'amount', 'total_sale']):
                revenue_col = next((col for col in ['revenue', 'total_sale', 'sales', 'amount'] if col in data.columns), None)
                if revenue_col:
                    if 'trend' in query_lower or 'time' in query_lower:
                        # Time series
                        date_col = next((col for col in data.columns if 'date' in col.lower()), None)
                        if date_col and pd.api.types.is_datetime64_any_dtype(data[date_col]):
                            grouped = data.groupby(data[date_col].dt.to_period('M'))[revenue_col].sum()
                            viz_data = [
                                ChartDataPointResponse(
                                    name=str(period), 
                                    value=float(value),
                                    formatted_value=f"${value:,.0f}"
                                )
                                for period, value in grouped.head(12).items()
                            ]
                    else:
                        # Top categories by revenue
                        cat_cols = [col for col in data.columns if 'category' in col.lower() or 'product' in col.lower()]
                        if cat_cols:
                            cat_col = cat_cols[0]
                            grouped = data.groupby(cat_col)[revenue_col].sum().sort_values(ascending=False)
                            viz_data = [
                                ChartDataPointResponse(
                                    name=str(cat), 
                                    value=float(value),
                                    formatted_value=f"${value:,.0f}"
                                )
                                for cat, value in grouped.head(10).items()
                            ]
            
            elif 'user' in query_lower or 'customer' in query_lower:
                # User-based visualization
                user_cols = [col for col in data.columns if any(word in col.lower() for word in ['user', 'customer', 'count'])]
                if user_cols:
                    user_col = user_cols[0]
                    if 'growth' in query_lower:
                        date_col = next((col for col in data.columns if 'date' in col.lower()), None)
                        if date_col and pd.api.types.is_datetime64_any_dtype(data[date_col]):
                            grouped = data.groupby(data[date_col].dt.to_period('M'))[user_col].sum()
                        else:
                            grouped = data[user_col].head(10)
                        viz_data = [
                            ChartDataPointResponse(
                                name=str(idx), 
                                value=float(value),
                                formatted_value=f"{value:,.0f}"
                            )
                            for idx, value in grouped.items()
                        ]
            
            elif 'satisfaction' in query_lower:
                # Satisfaction by region/category
                satisfaction_cols = [col for col in data.columns if 'satisfaction' in col.lower()]
                if satisfaction_cols and 'region' in data.columns:
                    satisfaction_col = satisfaction_cols[0]
                    grouped = data.groupby('region')[satisfaction_col].mean()
                    viz_data = [
                        ChartDataPointResponse(
                            name=str(region), 
                            value=float(score),
                            formatted_value=f"{score:.1f}/5.0"
                        )
                        for region, score in grouped.items()
                    ]
            
            # Fallback: use first numeric column
            if not viz_data:
                numeric_cols = data.select_dtypes(include=[np.number]).columns
                if len(numeric_cols) > 0:
                    col = numeric_cols[0]
                    if len(data) > 20:
                        # Aggregate by first categorical column or use top 10 values
                        cat_cols = data.select_dtypes(include=['object']).columns
                        if len(cat_cols) > 0:
                            grouped = data.groupby(cat_cols[0])[col].sum().sort_values(ascending=False)
                            viz_data = [
                                ChartDataPointResponse(
                                    name=str(cat), 
                                    value=float(value)
                                )
                                for cat, value in grouped.head(10).items()
                            ]
                        else:
                            # Use rolling mean for time series
                            values = data[col].rolling(window=7).mean().dropna()
                            viz_data = [
                                ChartDataPointResponse(
                                    name=f"Point {i+1}", 
                                    value=float(value)
                                )
                                for i, value in enumerate(values.head(20))
                            ]
                    else:
                        # Use raw data
                        viz_data = [
                            ChartDataPointResponse(
                                name=f"Point {i+1}", 
                                value=float(row[col]) if pd.notna(row[col]) else 0
                            )
                            for i, (_, row) in enumerate(data.head(10).iterrows())
                        ]
        
        except Exception as e:
            logger.error(f"Error extracting visualization data: {str(e)}")
            # Ultimate fallback
            viz_data = [
                ChartDataPointResponse(name=f"Item {i}", value=float(np.random.randint(100, 1000)))
                for i in range(5)
            ]
        
        return viz_data

    def _generate_title(self, query: str, interpretation: QueryInterpretationResponse) -> str:
        """Generate a title for the visualization"""
        
        query_lower = query.lower()
        
        if 'trend' in query_lower:
            return "Trend Analysis"
        elif 'comparison' in query_lower or 'compare' in query_lower:
            return "Comparative Analysis" 
        elif 'revenue' in query_lower:
            return "Revenue Analysis"
        elif 'user' in query_lower or 'customer' in query_lower:
            return "User Analytics"
        elif 'satisfaction' in query_lower:
            return "Customer Satisfaction Analysis"
        else:
            return "Data Analysis Results"

    async def _generate_insights(
        self, 
        data: pd.DataFrame, 
        visualization: VisualizationResponse,
        query: str
    ) -> List[AIInsightResponse]:
        """Generate AI insights from the data and visualization"""
        
        insights = []
        
        try:
            # Statistical insights
            numeric_cols = data.select_dtypes(include=[np.number]).columns
            
            for col in numeric_cols[:3]:  # Analyze first 3 numeric columns
                values = data[col].dropna()
                
                if len(values) > 10:
                    # Trend analysis
                    if len(values) > 30:
                        trend = self._analyze_trend(values)
                        if trend['strength'] > 0.7:
                            insights.append(AIInsightResponse(
                                type=InsightType.TREND.value,
                                title=f"{col.title()} Shows {trend['direction']} Trend",
                                description=f"The data shows a {trend['direction']} trend with {trend['strength']:.1%} strength.",
                                impact=ImpactLevel.POSITIVE.value if trend['direction'] == 'upward' else ImpactLevel.NEGATIVE.value,
                                confidence=int(trend['strength'] * 100),
                                icon="TrendingUp" if trend['direction'] == 'upward' else "TrendingDown",
                                created_at=datetime.utcnow(),
                                field_analyzed=col
                            ))
                    
                    # Outlier detection
                    outliers = self._detect_outliers(values)
                    if len(outliers) > 0:
                        insights.append(AIInsightResponse(
                            type=InsightType.ANOMALY.value,
                            title=f"Outliers Detected in {col.title()}",
                            description=f"Found {len(outliers)} unusual values that may need attention.",
                            impact=ImpactLevel.NEUTRAL.value,
                            confidence=85,
                            icon="AlertCircle",
                            created_at=datetime.utcnow(),
                            field_analyzed=col
                        ))
            
            # Query-specific insights
            query_lower = query.lower()
            if 'growth' in query_lower:
                insights.append(AIInsightResponse(
                    type=InsightType.PREDICTION.value,
                    title="Growth Projection",
                    description="Based on current trends, continued growth is expected.",
                    impact=ImpactLevel.POSITIVE.value,
                    confidence=78,
                    icon="Target",
                    created_at=datetime.utcnow()
                ))
        
        except Exception as e:
            logger.error(f"Error generating insights: {str(e)}")
        
        # Ensure we have at least one insight
        if not insights:
            insights.append(AIInsightResponse(
                type=InsightType.TREND.value,
                title="Data Analysis Complete",
                description="Your data has been analyzed and visualized successfully.",
                impact=ImpactLevel.POSITIVE.value,
                confidence=90,
                icon="CheckCircle",
                created_at=datetime.utcnow()
            ))
        
        return insights

    def _analyze_trend(self, values: pd.Series) -> Dict[str, Any]:
        """Analyze trend in time series data"""
        try:
            x = np.arange(len(values))
            y = values.values

            if stats is not None:
                # Linear regression to find trend (scipy available)
                slope, intercept, r_value, p_value, std_err = stats.linregress(x, y)
                direction = "upward" if slope > 0 else "downward"
                strength = abs(r_value)
                r_sq = r_value**2
            else:
                # Fallback simple trend using numpy polyfit when scipy is unavailable
                coef = np.polyfit(x, y, 1)
                slope = float(coef[0])
                direction = "upward" if slope > 0 else "downward"
                # Approximate strength via normalized slope
                y_range = np.ptp(y) if np.ptp(y) != 0 else 1.0
                strength = min(1.0, max(0.0, abs(slope) * len(y) / (y_range + 1e-9)))
                r_sq = 0.0

            return {
                'direction': direction,
                'strength': strength,
                'slope': slope,
                'r_squared': r_sq
            }
        except Exception as e:
            logger.error(f"Error analyzing trend: {str(e)}")
            return {'direction': 'neutral', 'strength': 0, 'slope': 0, 'r_squared': 0}

    def _detect_outliers(self, values: pd.Series) -> List[float]:
        """Detect outliers using IQR method"""
        try:
            Q1 = values.quantile(0.25)
            Q3 = values.quantile(0.75)
            IQR = Q3 - Q1
            
            lower_bound = Q1 - 1.5 * IQR
            upper_bound = Q3 + 1.5 * IQR
            
            outliers = values[(values < lower_bound) | (values > upper_bound)]
            return outliers.tolist()
        except Exception as e:
            logger.error(f"Error detecting outliers: {str(e)}")
            return []

    async def _generate_suggested_queries(
        self, 
        current_query: str, 
        data: pd.DataFrame
    ) -> List[SuggestedQueryResponse]:
        """Generate suggested follow-up queries"""
        
        suggestions = []
        
        try:
            # Analyze current query to suggest related queries
            query_lower = current_query.lower()
            columns = data.columns.tolist()
            
            # Generic suggestions based on available columns
            if any('revenue' in col.lower() or 'sales' in col.lower() for col in columns):
                suggestions.extend([
                    SuggestedQueryResponse(
                        query="What drove the revenue changes?",
                        description="Analyze factors contributing to revenue variations",
                        expected_chart_type=ChartType.BAR,
                        relevance_score=0.8
                    ),
                    SuggestedQueryResponse(
                        query="Show revenue trends by category",
                        description="Break down revenue performance by different categories",
                        expected_chart_type=ChartType.LINE,
                        relevance_score=0.7
                    )
                ])
            
            if any('user' in col.lower() or 'customer' in col.lower() for col in columns):
                suggestions.extend([
                    SuggestedQueryResponse(
                        query="Compare user acquisition trends",
                        description="Analyze how user growth has changed over time",
                        expected_chart_type=ChartType.LINE,
                        relevance_score=0.75
                    ),
                    SuggestedQueryResponse(
                        query="Which regions have the most users?",
                        description="Geographic distribution of user base",
                        expected_chart_type=ChartType.BAR,
                        relevance_score=0.65
                    )
                ])
            
            if 'region' in columns or 'location' in columns:
                suggestions.append(
                    SuggestedQueryResponse(
                        query="Compare performance by region",
                        description="Regional comparison of key metrics",
                        expected_chart_type=ChartType.BAR,
                        relevance_score=0.7
                    )
                )
            
            # Query-specific suggestions
            if 'trend' not in query_lower:
                suggestions.append(
                    SuggestedQueryResponse(
                        query=f"Show trends for {current_query.split()[-1] if current_query.split() else 'data'}",
                        description="View time-based trends for the analyzed data",
                        expected_chart_type=ChartType.LINE,
                        relevance_score=0.6
                    )
                )
        
        except Exception as e:
            logger.error(f"Error generating suggested queries: {str(e)}")
        
        return suggestions[:5]  # Return top 5 suggestions

    async def get_dashboard_analytics(self, file_id: Optional[str] = None) -> DashboardAnalyticsResponse:
        """Get comprehensive dashboard analytics"""
        
        try:
            # Get data summary
            summary = await self._get_data_summary(file_id)
            
            # Get recent visualizations
            visualizations = await self._get_recent_visualizations(file_id)
            
            # Get AI insights
            insights = await self._get_recent_insights()
            
            # Get suggested queries
            suggested_queries = await self._get_popular_queries()
            
            # Get query history
            query_history = await self._get_query_history()
            
            # Get active filters (mock for now)
            active_filters = FilterOptions()
            
            return DashboardAnalyticsResponse(
                summary=summary,
                visualizations=visualizations,
                insights=insights,
                suggested_queries=suggested_queries,
                query_history=query_history,
                active_filters=active_filters
            )
            
        except Exception as e:
            logger.error(f"Error getting dashboard analytics: {str(e)}")
            raise

    async def _get_data_summary(self, file_id: Optional[str] = None) -> DataSummaryResponse:
        """Get data summary statistics"""
        
        try:
            if file_id:
                data = await self._get_file_data(file_id, use_cleaned_data=True)
                total_records = len(data)
                data_sources = [{"name": "Uploaded File", "count": total_records, "type": "file"}]
            else:
                # Mock data
                total_records = 25600
                data_sources = [
                    {"name": "Sales Data", "count": 12500, "type": "sales"},
                    {"name": "User Analytics", "count": 8200, "type": "users"},
                    {"name": "Marketing Campaigns", "count": 3100, "type": "marketing"},
                    {"name": "Support Tickets", "count": 1800, "type": "support"}
                ]
            
            return DataSummaryResponse(
                total_records=total_records,
                total_records_change="+12%",
                total_records_trend="up",
                data_sources=data_sources,
                last_updated="2 min ago",
                last_updated_change="Real-time",
                query_success_rate=98.5,
                query_success_change="+2.1%",
                data_quality_score=94.2
            )
            
        except Exception as e:
            logger.error(f"Error getting data summary: {str(e)}")
            # Return default summary
            return DataSummaryResponse(
                total_records=0,
                total_records_change="No change",
                total_records_trend="neutral",
                data_sources=[],
                last_updated="Unknown",
                last_updated_change="No data",
                query_success_rate=0.0,
                query_success_change="No change"
            )

    async def _get_recent_visualizations(self, file_id: Optional[str] = None) -> List[VisualizationResponse]:
        """Get recent visualizations"""
        
        try:
            query_filter = {"file_id": file_id} if file_id else {}
            
            recent_viz = list(dashboard_collection.find(query_filter)
                             .sort("created_at", -1)
                             .limit(10))
            
            visualizations = []
            for viz in recent_viz:
                viz_data = [ChartDataPointResponse(**point) for point in viz.get('data', [])]
                
                visualizations.append(VisualizationResponse(
                    id=viz['id'],
                    title=viz['title'],
                    description=viz['description'],
                    chart_type=ChartType(viz['chart_type']),
                    data=viz_data,
                    query=viz['query'],
                    created_at=viz['created_at'],
                    updated_at=viz['updated_at'],
                    metadata=viz.get('metadata', {})
                ))
            
            return visualizations
            
        except Exception as e:
            logger.error(f"Error getting recent visualizations: {str(e)}")
            return []

    async def _get_recent_insights(self) -> List[AIInsightResponse]:
        """Get recent AI insights"""
        
        # Return mock insights for now
        mock_insights = [
            AIInsightResponse(
                type=InsightType.TREND.value,
                title="Strong Growth Trend",
                description="Sales have increased by 23% over the analyzed period, with consistent month-over-month growth.",
                impact=ImpactLevel.POSITIVE.value,
                confidence=92,
                icon="TrendingUp",
                created_at=datetime.utcnow(),
                field_analyzed="revenue"
            ),
            AIInsightResponse(
                type=InsightType.ANOMALY.value,
                title="March Revenue Spike",
                description="March showed a 45% increase compared to February, likely due to seasonal promotions.",
                impact=ImpactLevel.NEUTRAL.value,
                confidence=87,
                icon="AlertCircle",
                created_at=datetime.utcnow(),
                field_analyzed="revenue"
            ),
            AIInsightResponse(
                type=InsightType.PREDICTION.value,
                title="Projected Growth",
                description="Based on current trends, July revenue is projected to reach $2.3M (+15% from June).",
                impact=ImpactLevel.POSITIVE.value,
                confidence=78,
                icon="Target",
                created_at=datetime.utcnow(),
                field_analyzed="revenue"
            )
        ]
        
        return mock_insights

    async def _get_popular_queries(self) -> List[SuggestedQueryResponse]:
        """Get popular/suggested queries"""
        
        return [
            SuggestedQueryResponse(
                query="Show me sales trends over the last 6 months",
                description="Analyze sales performance trends",
                expected_chart_type=ChartType.LINE,
                relevance_score=0.9
            ),
            SuggestedQueryResponse(
                query="What are the top performing products by revenue?",
                description="Product performance analysis",
                expected_chart_type=ChartType.BAR,
                relevance_score=0.85
            ),
            SuggestedQueryResponse(
                query="Compare customer satisfaction scores by region",
                description="Regional satisfaction comparison",
                expected_chart_type=ChartType.BAR,
                relevance_score=0.8
            ),
            SuggestedQueryResponse(
                query="Display monthly user growth rate",
                description="User acquisition trends",
                expected_chart_type=ChartType.LINE,
                relevance_score=0.75
            ),
            SuggestedQueryResponse(
                query="Analyze conversion rates by marketing channel",
                description="Marketing channel effectiveness",
                expected_chart_type=ChartType.PIE,
                relevance_score=0.7
            )
        ]

    async def _get_query_history(self) -> List[str]:
        """Get query history"""
        
        # Mock query history for now
        return [
            "Show me sales trends over the last 6 months",
            "What are the top performing products by revenue?",
            "Compare customer satisfaction scores by region",
            "Display monthly user growth rate",
            "Analyze conversion rates by marketing channel"
        ]

    async def _get_data_source_info(self, file_id: Optional[str]) -> Dict[str, Any]:
        """Get information about the data source"""
        
        if not file_id:
            return {
                "source_type": "mock_data",
                "description": "Generated mock data for demonstration"
            }
        
        try:
            file_doc = files_collection.find_one({"_id": ObjectId(file_id)})
            if file_doc:
                return {
                    "source_type": "uploaded_file",
                    "filename": file_doc.get("filename"),
                    "upload_date": file_doc.get("upload_date"),
                    "is_cleaned": bool(file_doc.get("cleaned_file_path")),
                    "file_size": file_doc.get("size"),
                    "cleaning_suggestions_count": len(file_doc.get("cleaning_suggestions", []))
                }
        except Exception as e:
            logger.error(f"Error getting data source info: {str(e)}")
        
        return {"source_type": "unknown", "description": "Data source information unavailable"}

    async def export_visualization(self, viz_id: str, format: str) -> str:
        """Export visualization in specified format"""
        
        try:
            viz_doc = dashboard_collection.find_one({"id": viz_id})
            if not viz_doc:
                raise ValueError(f"Visualization {viz_id} not found")
            
            # For now, return a mock export URL
            export_filename = f"{viz_id}_export.{format}"
            export_path = f"exports/{export_filename}"
            
            # In a real implementation, you would:
            # 1. Generate the chart using matplotlib/plotly
            # 2. Save it in the requested format
            # 3. Return the file path or URL
            
            return export_path
            
        except Exception as e:
            logger.error(f"Error exporting visualization: {str(e)}")
            raise

    async def customize_visualization(
        self, 
        viz_id: str, 
        customization: VisualizationCustomizationRequest
    ) -> VisualizationResponse:
        """Customize an existing visualization"""
        
        try:
            # Update visualization in database
            update_data = {}
            
            if customization.title:
                update_data["title"] = customization.title
            if customization.description:
                update_data["description"] = customization.description
            if customization.chart_type:
                update_data["chart_type"] = customization.chart_type.value
            
            update_data["updated_at"] = datetime.utcnow()
            
            result = dashboard_collection.update_one(
                {"id": viz_id},
                {"$set": update_data}
            )
            
            if result.matched_count == 0:
                raise ValueError(f"Visualization {viz_id} not found")
            
            # Return updated visualization
            updated_viz = dashboard_collection.find_one({"id": viz_id})
            
            return VisualizationResponse(
                id=updated_viz['id'],
                title=updated_viz['title'],
                description=updated_viz['description'],
                chart_type=ChartType(updated_viz['chart_type']),
                data=[ChartDataPointResponse(**point) for point in updated_viz['data']],
                query=updated_viz['query'],
                created_at=updated_viz['created_at'],
                updated_at=updated_viz['updated_at'],
                metadata=updated_viz.get('metadata', {})
            )
            
        except Exception as e:
            logger.error(f"Error customizing visualization: {str(e)}")
            raise