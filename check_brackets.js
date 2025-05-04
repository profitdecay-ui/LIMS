const fs = require('fs');

const content = fs.readFileSync('./client/src/pages/product-page.old.tsx', 'utf8');
const lines = content.split('\n');

const stack = [];
let bracketExpectedToMatch = null;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  
  for (let j = 0; j < line.length; j++) {
    const char = line[j];
    
    if (char === '{') {
      stack.push({ char, line: i + 1, col: j + 1 });
    } else if (char === '}') {
      if (stack.length === 0 || stack[stack.length - 1].char !== '{') {
        console.log(`Unmatched '}' at line ${i + 1}, column ${j + 1}`);
      } else {
        stack.pop();
      }
    }
  }
}

if (stack.length > 0) {
  for (const bracket of stack) {
    console.log(`Unmatched '${bracket.char}' at line ${bracket.line}, column ${bracket.col}`);
  }
}
