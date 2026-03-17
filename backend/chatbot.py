import os
import json
from groq import Groq

client = Groq(api_key=os.environ.get("GROQ_API_KEY", "default"))

def parse_user_intent(query):
    """
    Uses Llama 3.3 via Groq to parse user intent into a structured JSON format.
    Possible intents: 'search_photos', 'deliver_photos', 'general_chat'
    """
    prompt = f"""
    You are an AI assistant for a photo management app called Drishyamitra.
    Parse the user's intent from the query below.
    Return ONLY a valid JSON object with the following schema:
    {{
        "intent": "search_photos" or "deliver_photos" or "general_chat",
        "parameters": {{
            "person_name": "extracted_name" or null,
            "event_name": "event" or null,
            "date_reference": "date" or null,
            "recipient_email": "email" or null,
            "recipient_whatsapp": "number" or null,
            "delivery_type": "email" or "whatsapp" or null
        }}
    }}

    Rules:
    - Use "search_photos" when the user wants to find or view photos.
    - Use "deliver_photos" when the user wants to SEND photos via email or WhatsApp.
    - Use "general_chat" for greetings, questions about the app, or anything else conversational.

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
        print(f"Error calling Groq API for intent parsing: {e}")
        return None


def get_general_response(query):
    """
    Uses Groq to generate a friendly, natural-language response for general
    conversational queries that don't map to a specific photo action.
    """
    system_prompt = """You are Drishyamitra Assistant, a friendly AI helper for a smart photo management app called Drishyamitra AI.
    You help users manage their photo library using natural language.
    You can:
    - Search for photos of a specific person or event (e.g. "Show me photos of Raj")
    - Send photos via Email or WhatsApp (e.g. "Send photos of birthday to john@example.com")
    - Answer questions about the app and your capabilities
    Keep responses concise, friendly, and helpful. Do not make up photo data."""

    try:
        completion = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": query}
            ],
            temperature=0.7,
            max_tokens=200
        )
        return completion.choices[0].message.content
    except Exception as e:
        print(f"Error calling Groq API for general chat: {e}")
        return "I'm having trouble connecting right now. Please try again in a moment!"
