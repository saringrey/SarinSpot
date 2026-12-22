#!/bin/sh
# Installs the SarinSpot theme into Spicetify and applies it.
#   sh install.sh            install + apply
#   sh install.sh --revert   switch back to the Marketplace theme
set -e
cd "$(dirname "$0")"
CFG_DIR="$(dirname "$(spicetify -c | sed 's/\x1b\[[0-9;]*m//g' | tail -n 1)")"
if [ "$1" = "--revert" ]; then
  spicetify config current_theme marketplace color_scheme ""
  spicetify apply
  exit 0
fi
mkdir -p "$CFG_DIR/Themes"
rm -rf "$CFG_DIR/Themes/SarinSpot"
cp -R SarinSpot "$CFG_DIR/Themes/SarinSpot"
spicetify config current_theme SarinSpot color_scheme Base inject_css 1 replace_colors 1 inject_theme_js 1
[ "$1" = "--no-apply" ] || spicetify apply
echo "SarinSpot installed. Settings: the sliders button right of the search bar."
