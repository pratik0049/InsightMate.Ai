# Add this to your existing database.py or create a new file

from pymongo import MongoClient, ASCENDING, DESCENDING
from app.config import Config
import logging
from datetime import datetime, timedelta

logger = logging.getLogger(__name__)

# MongoDB connection (use your existing connection)
client = MongoClient(Config.MONGODB_URL)
db = client[Config.DATABASE_NAME]

# Collections
files_collection = db.files  # Your existing collection
dashboard_collection = db.dashboard_visualizations  # New collection for dashboard
query_history_collection = db.query_history  # New collection for query history
insights_collection = db.ai_insights  # New collection for AI insights

def setup_dashboard_indexes():
    """Setup indexes for dashboard collections"""
    
    try:
        # Dashboard visualizations indexes
        dashboard_collection.create_index([("id", ASCENDING)], unique=True)
        dashboard_collection.create_index([("file_id", ASCENDING)])
        dashboard_collection.create_index([("created_at", DESCENDING)])
        dashboard_collection.create_index([("chart_type", ASCENDING)])
        dashboard_collection.create_index([("query", "text")])  # Text search on queries
        
        # Query history indexes
        query_history_collection.create_index([("user_id", ASCENDING)])
        query_history_collection.create_index([("created_at", DESCENDING)])
        query_history_collection.create_index([("query", "text")])
        
        # AI insights indexes
        insights_collection.create_index([("file_id", ASCENDING)])
        insights_collection.create_index([("type", ASCENDING)])
        insights_collection.create_index([("created_at", DESCENDING)])
        insights_collection.create_index([("confidence", DESCENDING)])
        
        logger.info("Dashboard database indexes created successfully")
        
    except Exception as e:
        logger.error(f"Error creating dashboard indexes: {str(e)}")

def init_dashboard_collections():
    """Initialize dashboard collections with sample data if needed"""
    
    try:
        # Check if collections are empty and add sample data
        if dashboard_collection.count_documents({}) == 0:
            sample_visualizations = [
                {
                    "id": "sample_viz_1",
                    "title": "Sales Trends",
                    "description": "Monthly sales performance trends",
                    "chart_type": "line",
                    "data": [
                        {"name": "Jan", "value": 120000},
                        {"name": "Feb", "value": 135000},
                        {"name": "Mar", "value": 195000},
                        {"name": "Apr", "value": 168000},
                        {"name": "May", "value": 189000},
                        {"name": "Jun", "value": 210000}
                    ],
                    "query": "Show me sales trends over the last 6 months",
                    "created_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow(),
                    "metadata": {"confidence": 95, "data_points_count": 6}
                },
                {
                    "id": "sample_viz_2", 
                    "title": "Product Performance",
                    "description": "Top performing products by revenue",
                    "chart_type": "bar",
                    "data": [
                        {"name": "Product A", "value": 850000},
                        {"name": "Product B", "value": 720000},
                        {"name": "Product C", "value": 650000},
                        {"name": "Product D", "value": 580000},
                        {"name": "Product E", "value": 420000}
                    ],
                    "query": "What are the top performing products by revenue?",
                    "created_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow(),
                    "metadata": {"confidence": 90, "data_points_count": 5}
                }
            ]
            
            dashboard_collection.insert_many(sample_visualizations)
            logger.info("Sample visualizations inserted")
        
        # Initialize query history collection
        if query_history_collection.count_documents({}) == 0:
            sample_queries = [
                {
                    "id": "query_1",
                    "query": "Show me sales trends over the last 6 months",
                    "user_id": "demo_user",
                    "file_id": None,
                    "processing_time": 2.3,
                    "success": True,
                    "created_at": datetime.utcnow()
                },
                {
                    "id": "query_2",
                    "query": "What are the top performing products by revenue?",
                    "user_id": "demo_user", 
                    "file_id": None,
                    "processing_time": 1.8,
                    "success": True,
                    "created_at": datetime.utcnow()
                }
            ]
            
            query_history_collection.insert_many(sample_queries)
            logger.info("Sample query history inserted")
        
        # Initialize insights collection
        if insights_collection.count_documents({}) == 0:
            sample_insights = [
                {
                    "id": "insight_1",
                    "type": "trend",
                    "title": "Strong Growth Trend",
                    "description": "Sales have increased by 23% over the analyzed period, with consistent month-over-month growth.",
                    "impact": "positive",
                    "confidence": 92,
                    "icon": "TrendingUp",
                    "field_analyzed": "revenue",
                    "file_id": None,
                    "created_at": datetime.utcnow()
                },
                {
                    "id": "insight_2",
                    "type": "anomaly",
                    "title": "March Revenue Spike", 
                    "description": "March showed a 45% increase compared to February, likely due to seasonal promotions.",
                    "impact": "neutral",
                    "confidence": 87,
                    "icon": "AlertCircle",
                    "field_analyzed": "revenue",
                    "file_id": None,
                    "created_at": datetime.utcnow()
                },
                {
                    "id": "insight_3",
                    "type": "prediction",
                    "title": "Projected Growth",
                    "description": "Based on current trends, July revenue is projected to reach $2.3M (+15% from June).",
                    "impact": "positive", 
                    "confidence": 78,
                    "icon": "Target",
                    "field_analyzed": "revenue",
                    "file_id": None,
                    "created_at": datetime.utcnow()
                }
            ]
            
            insights_collection.insert_many(sample_insights)
            logger.info("Sample insights inserted")
            
    except Exception as e:
        logger.error(f"Error initializing dashboard collections: {str(e)}")

# Dashboard-specific database operations
class DashboardDB:
    """Database operations specific to dashboard functionality"""
    
    @staticmethod
    def save_visualization(viz_data: dict) -> str:
        """Save visualization to database"""
        try:
            result = dashboard_collection.insert_one(viz_data)
            return str(result.inserted_id)
        except Exception as e:
            logger.error(f"Error saving visualization: {str(e)}")
            raise
    
    @staticmethod
    def get_visualization(viz_id: str) -> dict:
        """Get visualization by ID"""
        try:
            return dashboard_collection.find_one({"id": viz_id})
        except Exception as e:
            logger.error(f"Error getting visualization: {str(e)}")
            return None
    
    @staticmethod 
    def update_visualization(viz_id: str, update_data: dict) -> bool:
        """Update visualization"""
        try:
            result = dashboard_collection.update_one(
                {"id": viz_id},
                {"$set": update_data}
            )
            return result.modified_count > 0
        except Exception as e:
            logger.error(f"Error updating visualization: {str(e)}")
            return False
    
    @staticmethod
    def delete_visualization(viz_id: str) -> bool:
        """Delete visualization"""
        try:
            result = dashboard_collection.delete_one({"id": viz_id})
            return result.deleted_count > 0
        except Exception as e:
            logger.error(f"Error deleting visualization: {str(e)}")
            return False
    
    @staticmethod
    def get_visualizations_by_file(file_id: str, limit: int = 20) -> list:
        """Get visualizations for a specific file"""
        try:
            return list(dashboard_collection.find({"file_id": file_id})
                       .sort("created_at", -1)
                       .limit(limit))
        except Exception as e:
            logger.error(f"Error getting visualizations by file: {str(e)}")
            return []
    
    @staticmethod
    def save_query_history(query_data: dict) -> str:
        """Save query to history"""
        try:
            result = query_history_collection.insert_one(query_data)
            return str(result.inserted_id)
        except Exception as e:
            logger.error(f"Error saving query history: {str(e)}")
            raise
    
    @staticmethod
    def get_query_history(user_id: str = None, limit: int = 50) -> list:
        """Get query history"""
        try:
            query_filter = {"user_id": user_id} if user_id else {}
            return list(query_history_collection.find(query_filter)
                       .sort("created_at", -1)
                       .limit(limit))
        except Exception as e:
            logger.error(f"Error getting query history: {str(e)}")
            return []
    
    @staticmethod
    def save_insight(insight_data: dict) -> str:
        """Save AI insight"""
        try:
            result = insights_collection.insert_one(insight_data)
            return str(result.inserted_id)
        except Exception as e:
            logger.error(f"Error saving insight: {str(e)}")
            raise
    
    @staticmethod
    def get_insights(file_id: str = None, insight_type: str = None, limit: int = 20) -> list:
        """Get AI insights"""
        try:
            query_filter = {}
            if file_id:
                query_filter["file_id"] = file_id
            if insight_type:
                query_filter["type"] = insight_type
                
            return list(insights_collection.find(query_filter)
                       .sort("created_at", -1)
                       .limit(limit))
        except Exception as e:
            logger.error(f"Error getting insights: {str(e)}")
            return []
    
    @staticmethod
    def get_dashboard_stats() -> dict:
        """Get dashboard statistics"""
        try:
            total_visualizations = dashboard_collection.count_documents({})
            total_queries = query_history_collection.count_documents({})
            total_insights = insights_collection.count_documents({})
            
            # Recent activity (last 24 hours)
            yesterday = datetime.utcnow() - timedelta(days=1)
            recent_visualizations = dashboard_collection.count_documents({
                "created_at": {"$gte": yesterday}
            })
            recent_queries = query_history_collection.count_documents({
                "created_at": {"$gte": yesterday}
            })
            
            # Most popular chart types
            chart_type_pipeline = [
                {"$group": {"_id": "$chart_type", "count": {"$sum": 1}}},
                {"$sort": {"count": -1}}
            ]
            chart_type_stats = list(dashboard_collection.aggregate(chart_type_pipeline))
            
            # Query success rate
            successful_queries = query_history_collection.count_documents({"success": True})
            success_rate = (successful_queries / total_queries * 100) if total_queries > 0 else 0
            
            return {
                "total_visualizations": total_visualizations,
                "total_queries": total_queries,
                "total_insights": total_insights,
                "recent_visualizations": recent_visualizations,
                "recent_queries": recent_queries,
                "chart_type_distribution": {item["_id"]: item["count"] for item in chart_type_stats},
                "query_success_rate": success_rate,
                "last_updated": datetime.utcnow()
            }
            
        except Exception as e:
            logger.error(f"Error getting dashboard stats: {str(e)}")
            return {}
    
    @staticmethod
    def cleanup_old_data(days: int = 30):
        """Clean up old dashboard data"""
        try:
            cutoff_date = datetime.utcnow() - timedelta(days=days)
            
            # Delete old query history (keep insights and visualizations longer)
            result = query_history_collection.delete_many({
                "created_at": {"$lt": cutoff_date}
            })
            
            logger.info(f"Cleaned up {result.deleted_count} old query history records")
            
        except Exception as e:
            logger.error(f"Error cleaning up old data: {str(e)}")

# Call this function when your app starts
def initialize_dashboard_database():
    """Initialize dashboard database collections and indexes"""
    setup_dashboard_indexes()
    init_dashboard_collections()
    logger.info("Dashboard database initialized successfully")