
#!/bin/bash
find packages/transformer/src -type f -name "*.ts" -exec sed -i '' 's/from "\.\(.*\)\.js"/from ".\1"/g' {} +
find packages/transformer/src -type f -name "*.ts" -exec sed -i '' 's/from "\.\.\(.*\)\.js"/from "..\1"/g' {} +
