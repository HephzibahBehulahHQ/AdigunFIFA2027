#!/usr/bin/env bash
# Disposable hosted runner only. Nothing here links to HQ or owner mail.
set -euo pipefail
umask 077
: "${RUNNER_TEMP:?Dedicated GitHub runner required}"
: "${GITHUB_RUN_ID:?Dedicated GitHub run required}"
FIFA_TEST_STACK_DIR=$(mktemp -d "$RUNNER_TEMP/fifa-provider.XXXXXX")
FIFA_TEST_NETWORK="fifa-provider-${GITHUB_RUN_ID}-${GITHUB_RUN_ATTEMPT:-1}"
export FIFA_TEST_STACK_DIR FIFA_TEST_NETWORK
mkdir -p "$FIFA_TEST_STACK_DIR/supabase"
cp tests/mailpit/otp.html "$FIFA_TEST_STACK_DIR/supabase/otp.html"
chmod 644 "$FIFA_TEST_STACK_DIR/supabase/otp.html"
node --input-type=module <<'JS'
import {readFile,writeFile} from 'node:fs/promises';
const config=JSON.parse(await readFile('tests/mailpit/config.json','utf8'));
config.project_id=process.env.FIFA_TEST_NETWORK;
await writeFile(process.env.FIFA_TEST_STACK_DIR+'/supabase/config.json',JSON.stringify(config,null,2));
JS
printf 'FIFA_TEST_STACK_DIR=%s\nFIFA_TEST_NETWORK=%s\n' "$FIFA_TEST_STACK_DIR" "$FIFA_TEST_NETWORK" >> "$GITHUB_ENV"
FIFA_TEST_CERT_DIR="$FIFA_TEST_STACK_DIR/certs"
mkdir -p "$FIFA_TEST_CERT_DIR"
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj '/CN=FIFA disposable test CA' -addext 'basicConstraints=critical,CA:TRUE' -keyout "$FIFA_TEST_CERT_DIR/ca.key" -out "$FIFA_TEST_CERT_DIR/ca.pem" > /dev/null 2>&1
openssl req -new -newkey rsa:2048 -nodes -subj '/CN=127.0.0.1' -keyout "$FIFA_TEST_CERT_DIR/server.key" -out "$FIFA_TEST_CERT_DIR/server.csr" > /dev/null 2>&1
printf 'subjectAltName=IP:127.0.0.1,DNS:localhost\nextendedKeyUsage=serverAuth\nbasicConstraints=critical,CA:FALSE\n' > "$FIFA_TEST_CERT_DIR/server.ext"
openssl x509 -req -in "$FIFA_TEST_CERT_DIR/server.csr" -CA "$FIFA_TEST_CERT_DIR/ca.pem" -CAkey "$FIFA_TEST_CERT_DIR/ca.key" -CAcreateserial -days 1 -extfile "$FIFA_TEST_CERT_DIR/server.ext" -out "$FIFA_TEST_CERT_DIR/server.pem" > /dev/null 2>&1
mkdir -p "$HOME/.pki/nssdb"
certutil -d "sql:$HOME/.pki/nssdb" -N --empty-password > /dev/null 2>&1
certutil -d "sql:$HOME/.pki/nssdb" -A -t 'C,,' -n 'FIFA disposable provider CA' -i "$FIFA_TEST_CERT_DIR/ca.pem" > /dev/null 2>&1
printf 'FIFA_TEST_CERT_DIR=%s\nNODE_EXTRA_CA_CERTS=%s\n' "$FIFA_TEST_CERT_DIR" "$FIFA_TEST_CERT_DIR/ca.pem" >> "$GITHUB_ENV"
# The private network makes any default published binding loopback-only.
docker network create --driver bridge --opt com.docker.network.bridge.host_binding_ipv4=127.0.0.1 "$FIFA_TEST_NETWORK" > /dev/null
cd "$FIFA_TEST_STACK_DIR"
npx --yes supabase@3.7.0 --help > cli-help.txt 2>&1
npx --yes supabase@3.7.0 start --help > start-help.txt 2>&1
npx --yes supabase@3.7.0 start --network-id "$FIFA_TEST_NETWORK" --exclude realtime,imgproxy,postgres-meta,studio,edge-runtime,logflare,vector,supavisor > bootstrap-private.log 2>&1
# Verify the mounted templates, then start Auth's mail-template cache after Kong.
# This is a fixed setup step, never a retry of an account test or fallback code.
for template in confirmation magic_link recovery; do
  docker exec "supabase_kong_$FIFA_TEST_NETWORK" cat "/home/kong/templates/email/$template.html" | cmp - supabase/otp.html
done
docker restart "supabase_auth_$FIFA_TEST_NETWORK" > /dev/null
for attempt in $(seq 1 30); do
  if [[ "$(docker inspect --format '{{.State.Health.Status}}' "supabase_auth_$FIFA_TEST_NETWORK")" == healthy ]]; then break; fi
  sleep 1
done
test "$(docker inspect --format '{{.State.Health.Status}}' "supabase_auth_$FIFA_TEST_NETWORK")" = healthy
npx --yes supabase@3.7.0 status -o env > status-private.env 2> status-private.log
# Never print CLI status or bootstrap logs: they contain test-only credentials.
node --input-type=module <<'JS'
import {execFileSync} from 'node:child_process';
const ids=execFileSync('docker',['ps','--format','{{.ID}}'],{encoding:'utf8'}).trim().split(/\s+/).filter(Boolean);
if(!ids.length)throw Error('Disposable provider containers did not start');
for(const info of JSON.parse(execFileSync('docker',['inspect',...ids],{encoding:'utf8'}))){
 if(!info.Name.includes(process.env.FIFA_TEST_NETWORK))continue;
 for(const ports of Object.values(info.NetworkSettings.Ports||{}))for(const binding of ports||[])if(!['127.0.0.1','::1'].includes(binding.HostIp))throw Error('Disposable provider published a non-loopback listener');
}
JS
