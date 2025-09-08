#!/bin/bash

# Fix TypeScript files
echo "Fixing TypeScript route files..."
find app/api -name "route.ts" | grep -E "\[.*\]" | while read file; do
    echo "Processing: $file"
    
    # Fix the params type and await
    sed -i '' -E 's/\{ params \}: \{ params: \{/{ params }: { params: Promise<{/g' "$file"
    sed -i '' -E 's/const \{ ([^}]+) \} = params/const { \1 } = await params/g' "$file"
    sed -i '' -E 's/const ([a-zA-Z]+) = params\./const \1 = (await params)./g' "$file"
done

# Fix JavaScript files
echo "Fixing JavaScript route files..."
find app/api -name "route.js" | grep -E "\[.*\]" | while read file; do
    echo "Processing: $file"
    
    # Check if params is already being awaited
    if ! grep -q "await params" "$file"; then
        # Fix params destructuring
        sed -i '' -E 's/const \{ ([^}]+) \} = params/const { \1 } = await params/g' "$file"
        
        # Fix direct params access
        sed -i '' -E 's/= params\./= (await params)./g' "$file"
        
        # Fix cases where params is passed to the function
        sed -i '' -E 's/\{ params \}\)/{ params })/g' "$file"
    fi
done

echo "Done!"
