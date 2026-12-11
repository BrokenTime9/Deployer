import subprocess
import time
import re
from pathlib import Path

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
                return{
                        "success":True,
                        "url":match.group(0),
                        "process_id":process.pid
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


