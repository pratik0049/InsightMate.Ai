import google.generativeai as genai
import os

# Make sure your API key is set in the environment
# Example: os.environ["GOOGLE_API_KEY"] = "your_api_key_here"

genai.configure(api_key="AIzaSyDHIQKlgjG9bXj_TToGHrAOEQ8fLE3APXQ")

try:
    models = genai.list_models()
    print("Available Gemini Models:\n")
    for m in models:
        if hasattr(m, "supported_generation_methods") and "generateContent" in m.supported_generation_methods:
            print(f"✅ {m.name} — supports text generation")
        else:
            print(f"❌ {m.name} — does NOT support generateContent")
except Exception as e:
    print(f"Error listing models: {e}")
