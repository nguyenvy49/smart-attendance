"""
Smart Attendance Edge Client (M15 • Edge-Cloud Architecture)
Runs on Edge Devices (Jetson Nano, Raspberry Pi, classroom PC, or Smartphone stream via IP Webcam/RTSP).
Features:
- Stream acquisition from local USB Webcam OR Smartphone IP Camera stream (DroidCam, IP Webcam, RTSP)
- Frame-level JPEG pre-encoding and bandwidth optimization
- Multi-frame voting buffer
- Real-time HTTP synchronization to ASP.NET Core Backend
"""

import cv2
import time
import requests
import base64
import argparse
import sys
from collections import deque

DEFAULT_BACKEND = "http://localhost:5000"
DEFAULT_INTERVAL = 1.2
VOTING_WINDOW = 5

def encode_frame_to_base64(frame, quality=80):
    _, buffer = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, quality])
    return base64.b64encode(buffer).decode('utf-8')

def get_first_active_session(backend_url):
    try:
        res = requests.get(f"{backend_url}/api/sessions", timeout=3.0)
        if res.status_code == 200:
            sessions = res.json()
            if isinstance(sessions, list) and len(sessions) > 0:
                first = sessions[0]
                session_id = first.get("id") or first.get("sessionId")
                print(f"[EDGE] Auto-detected Active Session: {first.get('subjectName', 'Session')} (ID: {session_id})")
                return session_id
    except Exception as e:
        print(f"[EDGE WARNING] Could not auto-fetch sessions from {backend_url}: {e}")
    return "00000000-0000-0000-0000-000000000000"

def run_edge_agent(source=0, backend_url=DEFAULT_BACKEND, session_id=None, interval=DEFAULT_INTERVAL):
    print("=" * 65)
    print("🚀 Smart Attendance Edge-Cloud Client (Phone & Camera)")
    print(f"• Video Source       : {source}")
    print(f"• Target Cloud Server: {backend_url}")
    print(f"• Scan Interval      : {interval}s")
    print("=" * 65)

    if not session_id or session_id == "00000000-0000-0000-0000-000000000000":
        session_id = get_first_active_session(backend_url)

    # Open capture source (either numeric index or URL string)
    try:
        source_parsed = int(source)
    except (ValueError, TypeError):
        source_parsed = source

    cap = cv2.VideoCapture(source_parsed)
    if not cap.isOpened():
        print(f"[ERROR] Could not open video source: {source}")
        print("Tip: If using smartphone as IP camera, verify the IP/URL (e.g. http://192.168.2.x:8080/video).")
        return

    # Set frame dimensions if supported
    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)

    last_sent_time = 0
    display_status = "READY - Waiting for face..."
    status_color = (220, 220, 220)
    frame_count = 0
    success_count = 0
    latency_ms = 0

    endpoint = f"{backend_url.rstrip('/')}/api/attendance/frame"

    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                print("[WARNING] Frame drop or stream disconnected. Reconnecting...")
                time.sleep(1)
                continue

            current_time = time.time()
            h, w = frame.shape[:2]

            # Visual overlay box in the center of camera view
            box_x, box_y = int(w * 0.25), int(h * 0.15)
            box_w, box_h = int(w * 0.50), int(h * 0.70)
            cv2.rectangle(frame, (box_x, box_y), (box_x + box_w, box_y + box_h), (255, 180, 0), 2)
            cv2.putText(frame, "EDGE RETICLE: ALIGN FACE", (box_x + 10, box_y - 12),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.55, (255, 180, 0), 2)

            # Transmit frame if interval reached
            if current_time - last_sent_time >= interval:
                last_sent_time = current_time
                frame_count += 1
                base64_img = encode_frame_to_base64(frame)

                try:
                    payload = {
                        "sessionId": session_id,
                        "imageBase64": base64_img
                    }
                    req_start = time.time()
                    res = requests.post(endpoint, json=payload, timeout=2.5)
                    latency_ms = int((time.time() - req_start) * 1000)

                    if res.status_code == 200:
                        data = res.json()
                        decision = data.get("decision", 0)
                        full_name = data.get("fullName", "")
                        student_code = data.get("studentCode", "")
                        sim = data.get("similarityScore", 0.0)

                        if decision == "Present" or decision == 1:
                            display_status = f"PRESENT: {full_name} ({student_code}) [{sim*100:.0f}%]"
                            status_color = (0, 255, 0)
                            success_count += 1
                        elif decision == "PendingReview" or decision == 2:
                            display_status = f"PENDING REVIEW: {full_name} [{sim*100:.0f}%]"
                            status_color = (0, 165, 255)
                        else:
                            display_status = f"REJECTED: Face not matched ({latency_ms}ms)"
                            status_color = (0, 0, 255)
                    else:
                        display_status = f"HTTP Error {res.status_code}"
                        status_color = (0, 100, 255)
                except Exception as ex:
                    display_status = f"Cloud Offline ({str(ex)[:25]})"
                    status_color = (128, 128, 128)

            # Bottom Status Bar HUD
            cv2.rectangle(frame, (0, h - 55), (w, h), (15, 23, 42), -1)
            cv2.putText(frame, display_status, (15, h - 30),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.60, status_color, 2)
            telemetry_str = f"Sent: {frame_count} | Verified: {success_count} | Ping: {latency_ms}ms"
            cv2.putText(frame, telemetry_str, (15, h - 10),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.40, (180, 180, 180), 1)

            cv2.imshow("Smart Attendance Edge Monitor", frame)
            if cv2.waitKey(1) & 0xFF == ord('q'):
                break

    finally:
        cap.release()
        cv2.destroyAllWindows()
        print("\n[EDGE] Stopped gracefully.")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Smart Attendance Edge Client (Camera & Phone Stream)")
    parser.add_argument("--source", default="0", help="Camera index (0, 1) or Smartphone stream URL (http://192.168.x.x:8080/video)")
    parser.add_argument("--backend", default=DEFAULT_BACKEND, help="ASP.NET Core Cloud Server URL")
    parser.add_argument("--session", default=None, help="Target Session GUID")
    parser.add_argument("--interval", type=float, default=DEFAULT_INTERVAL, help="Transmission interval in seconds")

    args = parser.parse_args()
    run_edge_agent(source=args.source, backend_url=args.backend, session_id=args.session, interval=args.interval)
