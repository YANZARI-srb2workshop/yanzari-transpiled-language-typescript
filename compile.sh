mkdir -p bundles

# Binary Name
BINARY_NAME="yanzari-transpiled-language"
START='./src/Compiler/index.ts'

# Linux (x64)
bun build --compile \
  --target=bun-linux-x64 \
  "$START" \
  --outfile "./bundles/$BINARY_NAME-x64-linux"

# Linux (arm64)
bun build --compile \
  --target=bun-linux-arm64 \
  "$START" \
  --outfile "./bundles/$BINARY_NAME-arm64-linux"

# Linux (x64, musl)
bun build --compile \
  --target=bun-linux-x64-musl \
  "$START" \
  --outfile "./bundles/$BINARY_NAME-x64-linux-musl"

# Linux (arm64, musl)
bun build --compile \
  --target=bun-linux-arm64-musl \
  "$START" \
  --outfile "./bundles/$BINARY_NAME-arm64-linux-musl"

# Windows (x64)
bun build --compile \
  --target=bun-windows-x64 \
  "$START" \
  --outfile "./bundles/$BINARY_NAME-x64-windows-bun-icon.exe"

# Windows (arm64)
bun build --compile \
  --target=bun-windows-arm64 \
  "$START" \
  --outfile "./bundles/$BINARY_NAME-arm64-windows-bun-icon.exe"

# Take the old .exe file—the one with the Bun icon
# and turn it into one that has my own custom icon.
bun run ./src/Scripts/patch-icon.ts \
  ./bundles/"$BINARY_NAME"-x64-windows-bun-icon.exe \
  ./imgs/icon.ico \
  "./bundles/$BINARY_NAME-x64-windows.exe"

bun run ./src/Scripts/patch-icon.ts \
  ./bundles/"$BINARY_NAME"-arm64-windows-bun-icon.exe \
  ./imgs/icon.ico \
  "./bundles/$BINARY_NAME-arm64-windows.exe"

# Remove these .exe with the bun icon
rm ./bundles/"$BINARY_NAME"-x64-windows-bun-icon.exe
rm ./bundles/"$BINARY_NAME"-arm64-windows-bun-icon.exe

# macOS (x64)
bun build --compile \
  --target=bun-darwin-x64 \
  "$START" \
  --outfile "./bundles/$BINARY_NAME-macOS-x64"

# macOS (arm64)
bun build --compile \
  --target=bun-darwin-arm64 \
  "$START" \
  --outfile "./bundles/$BINARY_NAME-macOS-arm64"