import os
import smtplib
from email.message import EmailMessage
from twilio.rest import Client

def send_via_email(recipient, photo_paths):
    sender = os.environ.get('EMAIL_SENDER')
    password = os.environ.get('EMAIL_APP_PASSWORD')
    
    if not sender or not password:
        print("Email credentials missing in .env")
        return False
        
    try:
        msg = EmailMessage()
        msg['Subject'] = 'Here are your requested photos from Drishyamitra'
        msg['From'] = sender
        msg['To'] = recipient
        msg.set_content("Please find the attached photos you requested.")
        
        for p in photo_paths:
            if os.path.exists(p):
                with open(p, 'rb') as f:
                    file_data = f.read()
                    file_name = os.path.basename(p)
                msg.add_attachment(file_data, maintype='image', subtype='jpeg', filename=file_name)
        
        with smtplib.SMTP_SSL('smtp.gmail.com', 465) as smtp:
            smtp.login(sender, password)
            smtp.send_message(msg)
            
        print(f"Sent {len(photo_paths)} photos to {recipient} via Email")
        return True
    except Exception as e:
        print(f"Email error: {e}")
        return False

def send_via_whatsapp(recipient, photo_paths):
    sid = os.environ.get('TWILIO_ACCOUNT_SID')
    token = os.environ.get('TWILIO_AUTH_TOKEN')
    from_whatsapp = os.environ.get('TWILIO_WHATSAPP_NUMBER')
    
    if not sid or not token or not from_whatsapp:
        print("Twilio credentials missing in .env")
        return False
        
    try:
        client = Client(sid, token)
        # Twilio API usually requires sending media via URLs, not raw file attachments.
        # So in a real production app, we would upload photo_paths to S3 or a public URL first.
        # For now, we simulate the text message portion.
        message = client.messages.create(
            body=f"Drishyamitra AI: We found {len(photo_paths)} photos matching your request!",
            from_=from_whatsapp,
            to=f"whatsapp:{recipient}"
        )
        print(f"Sent WhatsApp notification to {recipient} (SID: {message.sid})")
        return True
    except Exception as e:
        print(f"WhatsApp error: {e}")
        return str(e)
