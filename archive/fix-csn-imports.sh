
#!/bin/bash
find packages/csn/src -type f -name "*.ts" -exec sed -i '' 's/from "\.\(.*\)\.js"/from ".\1"/g' {} +
find packages/csn/src -type f -name "*.ts" -exec sed -i '' 's/from "\.\.\(.*\)\.js"/from "..\1"/g' {} +
