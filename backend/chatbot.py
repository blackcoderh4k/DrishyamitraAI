import os
import json
from groq import Groq

client = Groq(api_key=os.environ.get("GROQ_API_KEY", "default"))

def parse_user_intent(query):
    """
    Uses Llama 3.3 via Groq to parse user intent into a structured JSON format.
    Possible intents: 'search_photos', 'deliver_photos'
    """
    prompt = f"""
    You are an AI assistant for a photo management app. Parse the user's intent from the query below.
    Return ONLY a valid JSON object with the following schema:
    {{
        "intent": "search_photos" or "deliver_photos",
        "parameters": {{
            "person_name": "extracted_name" or null,
            "event_name": "event" or null,
            "date_reference": "date" or null,
            "recipient_email": "email" or null,
            "recipient_whatsapp": "number" or null,
            "delivery_type": "email" or "whatsapp" or null
        }}
    }}
    
    Query: "{query}"
    """
    try:
        completion = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            temperature=0,
            response_format={"type": "json_object"}
        )
        response_content = completion.choices[0].message.content
        return json.loads(response_content)
    except Exception as e:
        print(f"Error calling Groq API: {e}")
        return None
