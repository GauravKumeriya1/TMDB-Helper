const fs = require('fs');
const path = require('path');

// Extract the logic from the source file to ensure we are testing the actual logic
const sourcePath = path.join(__dirname, '../src/lib/storage/storage-service.ts');
const sourceContent = fs.readFileSync(sourcePath, 'utf8');

// Use regex to extract the checkAvailability method body
// Looking for the content inside: private checkAvailability(): boolean { ... }
const regex = /private checkAvailability\(\): boolean \{([\s\S]*?)  \}/;
const match = sourceContent.match(regex);
if (!match) {
  console.error('Failed to extract checkAvailability logic');
  process.exit(1);
}

let logic = match[1].trim();
console.log('Extracted logic:\n', logic);

// Create a function from the extracted logic
// We need to provide 'logger' and 'window' in the scope
const testFunction = new Function('window', 'logger', `
  const check = () => {
    ${logic}
  };
  return check();
`);

// Minimal mock for logger
const logger = {
  warn: (msg, err) => console.log('[WARN]', msg, err ? err.message : ''),
  error: (msg, err) => console.log('[ERROR]', msg, err ? err.message : ''),
};

// Test cases
console.log('\nRunning StorageService.checkAvailability tests...');

let pass = true;

// Case 1: localStorage is working
const winOk = {
  localStorage: {
    setItem: () => {},
    removeItem: () => {}
  }
};
console.log('Test 1: Working localStorage');
const result1 = testFunction(winOk, logger);
console.log('Result:', result1 === true ? 'PASS' : 'FAIL');
if (result1 !== true) pass = false;

// Case 2: window is undefined
console.log('\nTest 2: Undefined window');
const result2 = testFunction(undefined, logger);
console.log('Result:', result2 === false ? 'PASS' : 'FAIL');
if (result2 !== false) pass = false;

// Case 3: setItem throws error (Simulating private mode / full storage)
const winError = {
  localStorage: {
    setItem: () => { throw new Error('QuotaExceededError'); },
    removeItem: () => {}
  }
};
console.log('\nTest 3: setItem throws error (Private Mode / Full Storage)');
const result3 = testFunction(winError, logger);
console.log('Result:', result3 === false ? 'PASS' : 'FAIL');
if (result3 !== false) pass = false;

if (pass) {
  console.log('\n✅ All tests passed!');
} else {
  console.log('\n❌ Some tests failed!');
  process.exit(1);
}
