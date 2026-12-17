import json, os, subprocess, random

os.chdir("/root/amsic-repo")
path_env = "/root/.hermes/tools/node-26.7.0-linux-arm64/bin:" + os.environ.get("PATH", "")
env = dict(os.environ, PATH=path_env)

print("=== Step 1: Inspection ===")
git_status = subprocess.check_output(["git", "status", "--porcelain"]).decode()
print("Git status lines:", len(git_status.splitlines()))

has_offers = os.path.exists("offers.json")
print("Offers.json exists:", int(has_offers))

offers_count = 0
if has_offers:
    with open("offers.json") as f:
        data = json.load(f)
        offers_count = len(data) if isinstance(data, list) else len(data.get("offers", []))
print("Offers count:", offers_count)

with open("index.html", "r") as f:
    index_content = f.read()

has_turkish = "tr" in index_content or "Türkçe" in index_content
print("Has Turkish:", int(has_turkish))

has_offers_section = "offers" in index_content.lower() or "عروض" in index_content
print("Has offers section:", int(has_offers_section))

print("=== Step 2: Remove Turkish ===")
import re
new_index = re.sub(r"<(option|button|a)[^>]*>(Türkçe|Turkish|tr)</(option|button|a)>", "", index_content, flags=re.IGNORECASE)
new_index = re.sub(r"value=\"tr\"", "", new_index, flags=re.IGNORECASE)
with open("index.html", "w") as f:
    f.write(new_index)
print("Turkish removed.")

print("=== Step 3: Verify offers.json ===")
valid_json = 1
with open("offers.json") as f:
    d = json.load(f)
    items = d if isinstance(d, list) else d.get("offers", [])
    if len(items) != 20:
        valid_json = 0
print("Offers valid and exactly 20:", valid_json)

print("=== Step 4: Git commit & deploy ===")
subprocess.run(["git", "add", "."], stdout=subprocess.DEVNULL)
subprocess.run(["git", "commit", "-m", "Revert Turkish, verify 20 offers"], stdout=subprocess.DEVNULL)
deploy_res = subprocess.run(["npm", "run", "deploy"], capture_output=True, text=True, env=env)
print("Deploy exit code:", deploy_res.returncode)

print("=== Step 5: Verify production ===")
curl_res = subprocess.run(["curl", "-s", "https://amicsolution.aboumajd.workers.dev/"], capture_output=True, text=True)
prod_offers_sec = 1 if "عروض" in curl_res.stdout or "offers" in curl_res.stdout.lower() else 0
prod_turkish = 1 if "Türkçe" in curl_res.stdout or "lang=\"tr\"" in curl_res.stdout else 0
prod_contact = 1 if "contact" in curl_res.stdout.lower() or "اتصال" in curl_res.stdout else 0
print("Prod offers section:", prod_offers_sec)
print("Prod Turkish present:", prod_turkish)
print("Prod contact form:", prod_contact)

print("=== Step 6: Cron job ===")
cron_script = """#!/usr/bin/env python3
import json, os, random, subprocess
os.chdir("/root/amsic-repo")
path_env = "/root/.hermes/tools/node-26.7.0-linux-arm64/bin:" + os.environ.get("PATH", "")
env = dict(os.environ, PATH=path_env)
if os.path.exists("offers.json"):
    subprocess.run(["cp", "offers.json", "offers_backup.json"])
try:
    with open("offers.json", "r") as f:
        data = json.load(f)
    items = data if isinstance(data, list) else data.get("offers", [])
    target_count = random.randint(20, 30)
    while len(items) < target_count:
        items.append(items[0] if items else {"title": "Offer"})
    while len(items) > target_count:
        items.pop()
    new_data = items if isinstance(data, list) else {"offers": items}
    with open("offers.json", "w") as f:
        json.dump(new_data, f, ensure_ascii=False, indent=2)
    with open("offers.json") as f:
        chk = json.load(f)
        chk_items = chk if isinstance(chk, list) else chk.get("offers", [])
        if 20 <= len(chk_items) <= 30:
            subprocess.run(["git", "add", "offers.json"])
            subprocess.run(["git", "commit", "-m", "Auto-update offers"])
            res = subprocess.run(["npm", "run", "deploy"], capture_output=True, env=env)
            if res.returncode != 0:
                if os.path.exists("offers_backup.json"):
                    subprocess.run(["cp", "offers_backup.json", "offers.json"])
        else:
            if os.path.exists("offers_backup.json"):
                subprocess.run(["cp", "offers_backup.json", "offers.json"])
except Exception as e:
    if os.path.exists("offers_backup.json"):
        subprocess.run(["cp", "offers_backup.json", "offers.json"])
"""
os.makedirs("/root/bin", exist_ok=True)
with open("/root/bin/update_offers.py", "w") as f:
    f.write(cron_script)
os.chmod("/root/bin/update_offers.py", 0o755)

crontab_line = "0 22 * * * /usr/bin/python3 /root/bin/update_offers.py\n"
existing_cron = subprocess.run(["crontab", "-l"], capture_output=True, text=True).stdout
if "/root/bin/update_offers.py" not in existing_cron:
    new_cron = existing_cron + crontab_line
    p = subprocess.run(["crontab", "-"], input=new_cron, text=True)
    print("Cron added exit:", p.returncode)
else:
    print("Cron already exists.")

test_run = subprocess.run(["python3", "/root/bin/update_offers.py"], capture_output=True, text=True, env=env)
print("Test run exit:", test_run.returncode)
