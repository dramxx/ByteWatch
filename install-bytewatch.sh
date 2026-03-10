#!/bin/bash

set -e

EXTENSION_DIR="$HOME/.local/share/gnome-shell/extensions/net-monitor@local"

# Required extension files
REQUIRED_FILES=("metadata.json" "extension.js" "stylesheet.css")

echo "Installing ByteWatch - data consumption monitor extension..."

# Get script directory
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

# Check if all required files exist
for file in "${REQUIRED_FILES[@]}"; do
    if [[ ! -f "$SCRIPT_DIR/$file" ]]; then
        echo "Error: Required file '$file' not found in $SCRIPT_DIR"
        exit 1
    fi
done

echo "All required files found."

# Create extension directory
mkdir -p "$EXTENSION_DIR"

# Copy extension files
echo "Copying extension files..."
for file in "${REQUIRED_FILES[@]}"; do
    cp "$SCRIPT_DIR/$file" "$EXTENSION_DIR/"
    echo "  ✓ $file"
done

echo "Extension files copied to $EXTENSION_DIR"

# Enable the extension
echo "Enabling extension..."
if ! gnome-extensions enable net-monitor@local; then
    echo "Error: Failed to enable extension"
    exit 1
fi

echo "Extension enabled successfully!"
echo ""
echo "To activate the extension, press Alt+F2, type 'r', and press Enter"
echo "Or log out and log back in."
