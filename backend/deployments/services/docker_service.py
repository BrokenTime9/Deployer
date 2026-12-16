import os
import subprocess

def generate_dockerfile(project_path,config):
    framework = config["framework"]
    package_manager = config["package_manager"]

    if framework == "unknown":
        raise ValueError("Unsupported project type")

    if package_manager == "pnpm":
        install_command = "corepack enable && pnpm install --frozen-lockfile"
        build_command = "pnpm run build"
        start_command = "pnpm run start"

    elif package_manager == "yarn":
        install_command = "corepack enable && yarn install --frozen-lockfile"
        build_command = "yarn build"
        start_command = "yarn start"

    else:
        install_command = "npm ci" if os.path.exists(
                os.path.join(project_path,"package-lock.json"))else "npm install"
        build_command = "npm run build"
        start_command = "npm run start"

    actual_build = config.get("build_command")
    actual_start = config.get("start_command")

    if not actual_start:
        raise ValueError("Project does not have a start script")

    dockerfile = f"""

FROM node:22-alpine

WORKDIR /app

COPY package*.json ./

RUN {install_command}

COPY . .

"""

    if actual_build:
        dockerfile += f"RUN {build_command}\n\n"

    dockerfile += f"""

ENV PORT={config['port']}

EXPOSE {config['port']}

CMD {__import__('json').dumps(start_command.split())}
"""

    dokckerfile_path = os.path.join(project_path,"Dockerfile")

    with open(dokckerfile_path,"w") as file:
        file.write(dockerfile.strip() + "\n")

    return dokckerfile_path
                


def build_image(project_path,project_id):
    image_name = f"deployer-{project_id}".lower()

    try:
        result = subprocess.run(
                [
                    "docker",
                    "build",
                    "-t",
                    image_name,
                    project_path
                    ],
                capture_output=True,
                text=True,
                check=True
                )

        return {
                "success": True,
                "image_name": image_name,
                "logs": result.stdout
                }
    except subprocess.CalledProcessError as error:
        return{
                "success":False,
                "image_name": image_name,
                "logs":error.stdout,
                "error":error.stderr
                }


def run_container(image_name,container_port):
    container_name = image_name.replace("deployer-","project-")

    try:
        result = subprocess.run(
                [
                    "docker","run",
                    "-d",
                    "--name",container_name,
                    "-p",f"127.0.0.1::{container_port}",
                    image_name
                    ],
                capture_output=True,
                text=True,
                check=True
                )
        container_id = result.stdout.strip()

        port_result = subprocess.run(
                [
                    "docker","port",
                    container_id,
                    f"{container_port}/tcp"
                    ],
                capture_output=True,
                text=True,
                check=True
                )

        host_port = int(port_result.stdout.strip().split(":")[-1])
        return{
                "success":True,
                "container_id":container_id,
                "container_name":container_name,
                "host_port":host_port,
                "url":f"http://localhost:{host_port}"
                }

    except subprocess.CalledProcessError as error:
        return {
                "success": False,
                "error":error.stderr
         }

def stop_container(container_id):
    try:
        subprocess.run(
                ["docker","stop",container_id],
                capture_output=True,
                text=True,
                check=True
                )

        return {
                "success": True,
                "message": "Container stopped"
         }

    except subprocess.CalledProcessError as error:
        return {
                "success": False,
                "error":error.stderr
         }


def remove_container(container_id):
    try:
        subprocess.run(
                ["docker","rm","-f",container_id],
                capture_output=True,
                text=True,
                check=True
                )

        return{
                "success": True,
                "message": "Container removed successfully"
                }

    except subprocess.CalledProcessError as error:
        return{
                "success": False,
                "error": error.stderr.strip()
                }

def start_container(container_id):
    try:
        subprocess.run(
                ["docker","start",container_id],
                capture_output=True,
                text=True,
                check=True,
                )

        return {"success": True}


    except subprocess.CalledProcessError as error:
        return{
                "success": False,
                "error": error.stderr
                }


def is_container_running(container_id):
    try:
        result = subprocess.run(
            [
                "docker", "inspect",
                "-f", "{{.State.Running}}",
                container_id
            ],
            capture_output=True,
            text=True,
            check=True
        )

        return result.stdout.strip() == "true"

    except subprocess.CalledProcessError:
        return False


def get_container_host_port(container_id):
    try:
        result = subprocess.run(
            ["docker", "port", container_id],
            capture_output=True,
            text=True,
            check=True
        )

        mappings = result.stdout.strip().splitlines()

        if not mappings:
            raise Exception("No port mapping found")

        return int(mappings[0].rsplit(":", 1)[1])

    except subprocess.CalledProcessError as error:
        raise Exception(error.stderr)
