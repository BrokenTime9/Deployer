import json
import os

def detect_project(project_path):
    package_file = os.path.join(project_path,"package.json")

    if not os.path.exists(package_file):
        return {
                "framework": "unknown",
                "error": "package.json not found"
            }

    with open(package_file,"r") as file:
        package = json.load(file)

    dependencies = {
            **package.get("dependencies",{}),
            **package.get("devDependencies",{}),
    }

    scripts = package.get("scripts",{})

    if "next" in dependencies:
        framework = "next"
        port = 3000

    elif "vite" in dependencies and "react" in dependencies:
        framework = "vite-react"
        port = 5173

    elif "express" in dependencies:
        framework = "express"
        port = 3000

    else:
        framework= "node"
        port = 3000

    return{
            "framework":framework,
            "package_manager":(
                "pnpm" if os.path.exists(os.path.join(project_path,"pnpm-lock.yaml"))
                else "yarn" if os.path.exists(os.path.join(project_path,"yarn.lock"))
                else "npm"
                ),
            "build_command":scripts.get("build"),
            "start_command":scripts.get("start"),
            "port": port
    }
            
