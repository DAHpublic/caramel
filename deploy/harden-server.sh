#!/bin/sh
# Grundabsicherung eines frischen Debian-13-VPS (als root ausführen).
# Voraussetzung: der eigene SSH-Schlüssel liegt in /root/.ssh/authorized_keys.
# Danach geht SSH nur noch als "admin" mit Schlüssel.
set -eu
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq && apt-get -y -qq full-upgrade
apt-get -y -qq install sudo ufw unattended-upgrades curl ca-certificates openssl docker.io docker-compose

id admin >/dev/null 2>&1 || adduser --disabled-password --gecos "" admin
usermod -aG sudo admin
echo "admin ALL=(ALL) NOPASSWD:ALL" > /etc/sudoers.d/90-admin && chmod 440 /etc/sudoers.d/90-admin
install -d -m 700 -o admin -g admin /home/admin/.ssh
install -m 600 -o admin -g admin /root/.ssh/authorized_keys /home/admin/.ssh/authorized_keys
timedatectl set-timezone "${TIMEZONE:-Europe/Berlin}"

cat > /etc/ssh/sshd_config.d/00-hardening.conf <<CONF
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
AllowUsers admin
X11Forwarding no
MaxAuthTries 3
CONF
sshd -t && systemctl reload ssh

ufw default deny incoming; ufw default allow outgoing
ufw allow 22/tcp comment ssh
ufw allow 80/tcp comment http
ufw allow 443/tcp comment https
ufw allow 7881/tcp comment livekit-tcp
ufw allow 50000:60000/udp comment livekit-media
ufw allow 3478/udp comment livekit-turn
ufw allow 30000:40000/udp comment livekit-turn-relay
ufw --force enable

cat > /etc/apt/apt.conf.d/20auto-upgrades <<CONF
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT::Periodic::AutocleanInterval "7";
CONF
cat > /etc/apt/apt.conf.d/52unattended-local <<CONF
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "04:30";
Unattended-Upgrade::Remove-Unused-Dependencies "true";
CONF
systemctl enable --now unattended-upgrades

echo '{"log-driver":"local","log-opts":{"max-size":"20m","max-file":"3"},"live-restore":true}' > /etc/docker/daemon.json
systemctl enable docker && systemctl restart docker

if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  echo "/swapfile none swap sw 0 0" >> /etc/fstab
fi
echo "Fertig. Vor dem Abmelden in einem zweiten Fenster 'ssh admin@<server>' testen!"
