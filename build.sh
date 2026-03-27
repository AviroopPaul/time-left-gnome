#!/bin/bash
# Build script for Time Left GNOME Shell Extension
# Packages the extension into a zip ready for installation

set -e

EXTENSION_UUID="time-left@local"
ZIP_NAME="${EXTENSION_UUID}.zip"
RELEASES_DIR="releases"

# Compile schemas
echo "Compiling schemas..."
glib-compile-schemas schemas/

# Create releases directory
mkdir -p "$RELEASES_DIR"

# Remove old zip if exists
rm -f "${RELEASES_DIR}/${ZIP_NAME}"

# Package extension
echo "Packaging extension..."
zip -r "${RELEASES_DIR}/${ZIP_NAME}" \
    metadata.json \
    extension.js \
    stylesheet.css \
    prefs.js \
    schemas/

echo ""
echo "Built: ${RELEASES_DIR}/${ZIP_NAME}"
echo ""
echo "Install with:"
echo "  gnome-extensions install ${RELEASES_DIR}/${ZIP_NAME} --force"
echo "  gnome-extensions enable ${EXTENSION_UUID}"
