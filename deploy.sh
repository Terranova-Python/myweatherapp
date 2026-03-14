#!/bin/bash
# ============================================================
#  deploy.sh — Fresh Ubuntu VPS setup for myweatherapp
#
#  Usage:
#    chmod +x deploy.sh
#    ./deploy.sh
#
#  Run this as a non-root user with sudo privileges.
# ============================================================

set -e  # Exit immediately on any error

# ── Config ───────────────────────────────────────────────────
REPO="https://github.com/Terranova-Python/myweatherapp.git"
APP_DIR="$HOME/myweatherapp"
APP_PORT=3001
DOMAIN=""  # Leave blank to skip Nginx/SSL setup

# ── Colors ───────────────────────────────────────────────────
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

step()  { echo -e "\n${GREEN}▶ $1${NC}"; }
warn()  { echo -e "${YELLOW}⚠  $1${NC}"; }
error() { echo -e "${RED}✗  $1${NC}"; exit 1; }

# ── Prompt for domain ─────────────────────────────────────────
echo ""
echo "============================================"
echo "  myweatherapp — VPS Deployment Script"
echo "============================================"
echo ""
read -rp "Enter your domain name (e.g. terranovagaming.online) or press Enter to skip: " DOMAIN
DOMAIN=$(echo "$DOMAIN" | tr '[:upper:]' '[:lower:]' | xargs)  # trim + lowercase

# ── 1. System update ─────────────────────────────────────────
step "Updating system packages"
sudo apt-get update -y && sudo apt-get upgrade -y

# ── 2. Install Node.js 20 ─────────────────────────────────────
step "Installing Node.js 20"
if command -v node &>/dev/null && [[ $(node -v) == v20* ]]; then
  echo "Node.js 20 already installed: $(node -v)"
else
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi
echo "Node: $(node -v) | npm: $(npm -v)"

# ── 3. Install PM2 ────────────────────────────────────────────
step "Installing PM2"
if ! command -v pm2 &>/dev/null; then
  sudo npm install -g pm2
else
  echo "PM2 already installed: $(pm2 -v)"
fi

# ── 4. Install Nginx ──────────────────────────────────────────
step "Installing Nginx"
if ! command -v nginx &>/dev/null; then
  sudo apt-get install -y nginx
  sudo systemctl enable nginx
  sudo systemctl start nginx
else
  echo "Nginx already installed"
fi

# ── 5. Clone or update repo ───────────────────────────────────
step "Cloning repository"
if [ -d "$APP_DIR" ]; then
  warn "Directory $APP_DIR already exists — pulling latest changes"
  cd "$APP_DIR" && git pull
else
  git clone "$REPO" "$APP_DIR"
  cd "$APP_DIR"
fi

# ── 6. Install npm dependencies ───────────────────────────────
step "Installing npm dependencies"
cd "$APP_DIR"
npm install --production

# ── 7. Create config.json ─────────────────────────────────────
step "Setting up config.json"
if [ -f "$APP_DIR/config.json" ]; then
  warn "config.json already exists — skipping"
else
  cp "$APP_DIR/config.example.json" "$APP_DIR/config.json"
  echo ""
  echo -e "${YELLOW}ACTION REQUIRED: Add your OpenAI API key to config.json${NC}"
  echo "  File location: $APP_DIR/config.json"
  echo "  Run: nano $APP_DIR/config.json"
  echo ""
fi

# ── 8. Start app with PM2 ─────────────────────────────────────
step "Starting app with PM2"
cd "$APP_DIR"

if pm2 describe weather-app &>/dev/null; then
  pm2 restart weather-app
  echo "Restarted existing PM2 process"
else
  pm2 start server.js --name weather-app
  echo "Started new PM2 process"
fi

pm2 save

# ── 9. Configure Nginx reverse proxy ─────────────────────────
if [ -n "$DOMAIN" ]; then
  step "Configuring Nginx for $DOMAIN"

  NGINX_CONF="/etc/nginx/sites-available/weather-app"

  sudo tee "$NGINX_CONF" > /dev/null <<EOF
server {
    listen 80;
    server_name $DOMAIN www.$DOMAIN;

    location / {
        proxy_pass http://localhost:$APP_PORT;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_cache_bypass \$http_upgrade;
    }
}
EOF

  # Enable site
  if [ ! -L /etc/nginx/sites-enabled/weather-app ]; then
    sudo ln -s "$NGINX_CONF" /etc/nginx/sites-enabled/weather-app
  fi

  # Remove default site to avoid conflicts
  if [ -L /etc/nginx/sites-enabled/default ]; then
    sudo rm /etc/nginx/sites-enabled/default
  fi

  sudo nginx -t && sudo systemctl reload nginx
  echo "Nginx configured for $DOMAIN"

  # ── 10. Firewall ───────────────────────────────────────────
  step "Configuring UFW firewall"
  sudo ufw allow OpenSSH
  sudo ufw allow 'Nginx Full'
  sudo ufw --force enable
  sudo ufw status

  # ── 11. HTTPS with Let's Encrypt ──────────────────────────
  step "Setting up HTTPS with Let's Encrypt"

  if ! command -v certbot &>/dev/null; then
    sudo apt-get install -y certbot python3-certbot-nginx
  fi

  echo ""
  warn "Make sure your DNS A records for $DOMAIN and www.$DOMAIN"
  warn "are already pointing to this server's IP before continuing."
  echo ""
  read -rp "Run Certbot now to enable HTTPS? (y/N): " RUN_CERTBOT

  if [[ "$RUN_CERTBOT" =~ ^[Yy]$ ]]; then
    sudo certbot --nginx -d "$DOMAIN" -d "www.$DOMAIN"
  else
    warn "Skipping Certbot. Run manually later:"
    echo "  sudo certbot --nginx -d $DOMAIN -d www.$DOMAIN"
  fi

else
  # No domain — just open port directly
  step "Configuring UFW firewall (no domain — opening app port directly)"
  sudo ufw allow OpenSSH
  sudo ufw allow "$APP_PORT/tcp"
  sudo ufw --force enable
  sudo ufw status
  echo ""
  warn "No domain provided. App accessible at http://$(curl -s ifconfig.me):$APP_PORT"
fi

# ── 12. PM2 startup on reboot ─────────────────────────────────
step "Configuring PM2 startup on reboot"
echo ""
warn "Run the following command to complete PM2 startup setup:"
echo ""
pm2 startup | tail -1
echo ""
echo "Copy the 'sudo env PATH=...' line above and run it manually."

# ── Done ──────────────────────────────────────────────────────
echo ""
echo "============================================"
echo -e "${GREEN}  Deployment complete!${NC}"
echo "============================================"
echo ""
echo "  App directory : $APP_DIR"
echo "  PM2 status    : pm2 status"
echo "  PM2 logs      : pm2 logs weather-app"
if [ -n "$DOMAIN" ]; then
  echo "  Live URL      : https://$DOMAIN"
else
  echo "  Live URL      : http://$(curl -s ifconfig.me):$APP_PORT"
fi
echo ""
echo -e "${YELLOW}Reminder: Edit $APP_DIR/config.json with your OpenAI key if you haven't already.${NC}"
echo ""
