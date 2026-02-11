
#!/bin/bash
find packages/agent/src -type f -name "*.ts" -exec sed -i '' 's/from "\.\(.*\)\.js"/from ".\1"/g' {} +
find packages/agent/src -type f -name "*.ts" -exec sed -i '' 's/from "\.\.\(.*\)\.js"/from "..\1"/g' {} +
