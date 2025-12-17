export type PhpValue = string | number | boolean | null | PhpArray | PhpObject;
export type PhpArray = { [key: string]: PhpValue } | PhpValue[];
export interface PhpObject {
  __className: string;
  [key: string]: PhpValue;
}

class PhpUnserializeError extends Error {
  constructor(message: string, public position: number) {
    super(`${message} at position ${position}`);
    this.name = 'PhpUnserializeError';
  }
}

export function phpUnserialize(input: string): PhpValue {
  let pos = 0;

  function read(length: number): string {
    const result = input.substring(pos, pos + length);
    pos += length;
    return result;
  }

  function expect(char: string): void {
    if (input[pos] !== char) {
      throw new PhpUnserializeError(`Expected '${char}', got '${input[pos] || 'EOF'}'`, pos);
    }
    pos++;
  }

  function readUntil(char: string): string {
    const start = pos;
    while (pos < input.length && input[pos] !== char) {
      pos++;
    }
    return input.substring(start, pos);
  }

  function parseValue(): PhpValue {
    if (pos >= input.length) {
      throw new PhpUnserializeError('Unexpected end of input', pos);
    }

    const type = input[pos];
    pos++;

    switch (type) {
      case 'N': // null
        expect(';');
        return null;

      case 'b': // boolean
        expect(':');
        const boolVal = input[pos];
        pos++;
        expect(';');
        return boolVal === '1';

      case 'i': // integer
        expect(':');
        const intStr = readUntil(';');
        expect(';');
        return parseInt(intStr, 10);

      case 'd': // double/float
        expect(':');
        const floatStr = readUntil(';');
        expect(';');
        return parseFloat(floatStr);

      case 's': // string
        expect(':');
        const strLen = parseInt(readUntil(':'), 10);
        expect(':');
        expect('"');
        const strVal = read(strLen);
        expect('"');
        expect(';');
        return strVal;

      case 'a': // array
        expect(':');
        const arrLen = parseInt(readUntil(':'), 10);
        expect(':');
        expect('{');

        const arr: { [key: string]: PhpValue } = {};
        let isSequential = true;
        let expectedIndex = 0;

        for (let i = 0; i < arrLen; i++) {
          const key = parseValue();
          const value = parseValue();

          if (typeof key === 'number') {
            if (key !== expectedIndex) {
              isSequential = false;
            }
            expectedIndex++;
            arr[key.toString()] = value;
          } else if (typeof key === 'string') {
            isSequential = false;
            arr[key] = value;
          } else {
            throw new PhpUnserializeError('Invalid array key type', pos);
          }
        }

        expect('}');

        // Convert to array if sequential numeric keys starting from 0
        if (isSequential && arrLen > 0) {
          const result: PhpValue[] = [];
          for (let i = 0; i < arrLen; i++) {
            result.push(arr[i.toString()]);
          }
          return result;
        }

        return arr;

      case 'O': // object
        expect(':');
        const classNameLen = parseInt(readUntil(':'), 10);
        expect(':');
        expect('"');
        const className = read(classNameLen);
        expect('"');
        expect(':');
        const propCount = parseInt(readUntil(':'), 10);
        expect(':');
        expect('{');

        const obj: PhpObject = { __className: className };

        for (let i = 0; i < propCount; i++) {
          let propName = parseValue();
          const propValue = parseValue();

          if (typeof propName === 'string') {
            // Handle PHP's protected/private property name encoding
            // Protected: \0*\0propertyName
            // Private: \0ClassName\0propertyName
            propName = propName.replace(/^\0[^\\0]*\0/, '');
            obj[propName] = propValue;
          }
        }

        expect('}');
        return obj;

      case 'r': // reference (simplified - just parse the reference number)
      case 'R': // reference
        expect(':');
        readUntil(';');
        expect(';');
        return null; // References are complex; return null as placeholder

      default:
        throw new PhpUnserializeError(`Unknown type '${type}'`, pos - 1);
    }
  }

  const result = parseValue();

  // Check for trailing content (optional, could be whitespace)
  const remaining = input.substring(pos).trim();
  if (remaining.length > 0) {
    throw new PhpUnserializeError(`Unexpected trailing content: '${remaining.substring(0, 20)}...'`, pos);
  }

  return result;
}
