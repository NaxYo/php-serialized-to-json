# PHP Serialized to JSON

A VS Code extension that converts PHP serialized strings to JSON format.

## Installation

```bash
cd php-serialized-to-json
npm install
npm run compile
npx @vscode/vsce package --allow-missing-repository
code --install-extension php-serialized-to-json-1.0.0.vsix
```

## Usage

1. Select a PHP serialized string in the editor
2. Open Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`)
3. Run "Convert PHP Serialized to JSON"
4. The selection is replaced with formatted JSON

## Example

Input:
```
a:2:{s:4:"name";s:4:"John";s:3:"age";i:30;}
```

Output:
```json
{
  "name": "John",
  "age": 30
}
```

## Supported Types

- Strings (`s:length:"value"`)
- Integers (`i:value`)
- Floats/Doubles (`d:value`)
- Booleans (`b:0` or `b:1`)
- Null (`N;`)
- Arrays (`a:count:{...}`)
- Objects (`O:length:"classname":count:{...}`)
