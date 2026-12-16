import subprocess
import time
import re
from pathlib import Path
import os
import signal
import socket
import urllib.request
import urllib.error


def wait_for_public_url(url, timeout=300):

    start_time = time.time()

    while time.time() - start_time < timeout:

        try:
            socket.getaddrinfo(url.split("//")[1], 443)

            request = urllib.request.Request(
                url,
                headers={"User-Agent": "Deployer-Health-Check"}
            )

            try:
                with urllib.request.urlopen(request, timeout=5) as response:
                    if response.status < 500:
                        return True

            except urllib.error.HTTPError as error:
                if error.code not in (502, 503, 504, 520, 521, 522, 523, 524):
                    return True

        except (socket.gaierror, urllib.error.URLError, TimeoutError, OSError):
            pass

        time.sleep(3)

    return False

def start_tunnel(host_port,deployment_id,timeout=30):

    log_path = Path(f"/tmp/deployer-tunnel-{deployment_id}.log")
    log_file = open(log_path,"w")

    process = subprocess.Popen(
            [
                "cloudflared",
                "tunnel",
                "--no-autoupdate",
                "--url",
                f"http://127.0.0.1:{host_port}"
                ],
            stdout=log_file,
            stderr=subprocess.STDOUT,
            start_new_session=True
            )

    log_file.close()

    url_pattern = r"https://[a-zA-Z0-9-]+\.trycloudflare\.com"

    start_time = time.time()

    while time.time() - start_time < timeout:

        if process.poll() is not None:
            break

        if log_path.exists():
            logs = log_path.read_text(errors="replace")

            match = re.search(url_pattern,logs)

            if match:
                url = match.group(0)

                if wait_for_public_url(url, timeout=1200):
                    return{
                        "success":True,
                        "url":match.group(0),
                        "process_id":process.pid
                        }

                process.terminate()
                process.wait(timeout=5)

                return {
                        "success": False,
                        "error": "Tunnel URL was created but did not become publicly accesible",
                        "url": url
                        }

        time.sleep(1)

    if process.poll() is None:
        process.terminate()
        process.wait(timeout=5)

    logs = log_path.read_text(errors="replace") if log_path.exists() else ""

    return {
            "success": False,
            "error":"Could not establish Cloudflare tunnel",
            "logs": logs[-2000:]
            }


def stop_tunnel(process_id):
    try:
        os.killpg(process_id,signal.SIGTERM)

        return {
                "success": True,
                "message": "Cloudflare tunnel stopped"
                }

    except ProcessLookupError:
        return {
                "success": True,
                "message": "Tunnel process was already stopped"
                }

    except PermissionError:
        return{
                "success": False,
                "error": "Permission denied while stopping tunnel"
                }

