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
        msg.set_content("Please find the attached photos you requested via Drishyamitra AI.")

        for p in photo_paths:
            if os.path.exists(p):
                with open(p, 'rb') as f:
                    file_data = f.read()
                    file_name = os.path.basename(p)

                # ✅ FIX: Auto-detect image subtype from file extension instead of hardcoding 'jpeg'
                ext = file_name.rsplit('.', 1)[-1].lower()
                subtype_map = {'jpg': 'jpeg', 'jpeg': 'jpeg', 'png': 'png', 'webp': 'webp'}
                subtype = subtype_map.get(ext, 'jpeg')

                msg.add_attachment(file_data, maintype='image', subtype=subtype, filename=file_name)

        with smtplib.SMTP_SSL('smtp.gmail.com', 465) as smtp:
            smtp.login(sender, password)
            smtp.send_message(msg)

        print(f"Sent {len(photo_paths)} photos to {recipient} via Email")
        return True
    except Exception as e:
        print(f"Email error: {e}")
        return False


def send_via_whatsapp(recipient, photo_paths, media_urls=None):
    """
    Send WhatsApp message with actual photo attachments.
    media_urls: list of publicly accessible URLs for each photo.
                Twilio requires public URLs to attach media — file paths don't work.
    """
    sid = os.environ.get('TWILIO_ACCOUNT_SID')
    token = os.environ.get('TWILIO_AUTH_TOKEN')
    from_whatsapp = os.environ.get('TWILIO_WHATSAPP_NUMBER')

    if not sid or not token or not from_whatsapp:
        print("Twilio credentials missing in .env")
        return False

    try:
        client = Client(sid, token)

        if media_urls and len(media_urls) > 0:
            # ✅ FIX: Send each photo as an actual media attachment via its public URL
            # Twilio supports up to 10 media items per message
            for i, url in enumerate(media_urls[:10]):
                body = f"Drishyamitra AI: Photo {i+1} of {len(media_urls)}" if len(media_urls) > 1 else "Drishyamitra AI: Here is your requested photo!"
                message = client.messages.create(
                    body=body,
                    from_=from_whatsapp,
                    to=f"whatsapp:{recipient}",
                    media_url=[url]
                )
                print(f"Sent WhatsApp photo {i+1} to {recipient} (SID: {message.sid})")
        else:
            # Fallback: text-only if no public URLs are available
            message = client.messages.create(
                body=f"Drishyamitra AI: Found {len(photo_paths)} photos matching your request! (Photo delivery via URL not available in current setup.)",
                from_=from_whatsapp,
                to=f"whatsapp:{recipient}"
            )
            print(f"Sent WhatsApp text notification to {recipient} (SID: {message.sid})")

        return True
    except Exception as e:
        print(f"WhatsApp error: {e}")
        return str(e)
