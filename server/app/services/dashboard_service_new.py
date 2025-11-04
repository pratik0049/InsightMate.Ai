from app.services.summary_service import SummaryService
from app.schemas.visualization_summary import VisualizationSummaryRequest, VisualizationSummaryResponse

class DashboardService:
    def __init__(self):
        self.summary_service = SummaryService()
        self.genai_client = genai
        if hasattr(Config, 'GOOGLE_API_KEY'):
            self.genai_client.configure(api_key=Config.GOOGLE_API_KEY)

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