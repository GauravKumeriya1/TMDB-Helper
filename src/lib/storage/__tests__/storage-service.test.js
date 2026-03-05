const fs = require('fs');
const path = require('path');

/**
 * StorageService availability check test
 *
 * This test uses the logic from the source file to verify
 * its behavior under various conditions, including the catch block.
 *
 * IMPORTANT: Due to environment limitations where Jest cannot directly
 * import and transform TypeScript files, we extract the logic from
 * the source file for testing.
 */
describe('StorageService.checkAvailability', () => {
  let checkAvailability;
  const logger = {
    warn: jest.fn(),
    error: jest.fn(),
  };

  beforeAll(() => {
    // Extract the logic from the source file
    const sourcePath = path.join(__dirname, '../storage-service.ts');
    const sourceContent = fs.readFileSync(sourcePath, 'utf8');

    // Use regex to extract the checkAvailability method body
    const regex = /public static checkAvailability\(win\?\: any\)\: boolean \{([\s\S]*?)\n  \}/;
    const match = sourceContent.match(regex);
    if (!match) {
      throw new Error('Failed to extract checkAvailability logic from source file');
    }

    const logic = match[1].trim();

    // Create a function from the extracted logic
    checkAvailability = new Function('win', 'logger', `
      const check = () => {
        ${logic}
      };
      return check();
    `);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return true when localStorage is available and working', () => {
    const mockWin = {
      localStorage: {
        setItem: jest.fn(),
        removeItem: jest.fn(),
      },
    };

    const result = checkAvailability(mockWin, logger);

    expect(result).toBe(true);
    expect(mockWin.localStorage.setItem).toHaveBeenCalledWith('__storage_test__', 'test');
    expect(mockWin.localStorage.removeItem).toHaveBeenCalledWith('__storage_test__');
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it('should return false when win is undefined', () => {
    const result = checkAvailability(undefined, logger);
    expect(result).toBe(false);
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it('should return false when localStorage is undefined', () => {
    const mockWin = {};
    const result = checkAvailability(mockWin, logger);
    expect(result).toBe(false);
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it('should return false and log a warning when setItem throws an error', () => {
    const error = new Error('QuotaExceededError');
    const mockWin = {
      localStorage: {
        setItem: jest.fn(() => { throw error; }),
        removeItem: jest.fn(),
      },
    };

    const result = checkAvailability(mockWin, logger);

    expect(result).toBe(false);
    expect(logger.warn).toHaveBeenCalledWith('[StorageService] localStorage is not available', error);
  });

  it('should return false and log a warning when removeItem throws an error', () => {
    const error = new Error('Some error');
    const mockWin = {
      localStorage: {
        setItem: jest.fn(),
        removeItem: jest.fn(() => { throw error; }),
      },
    };

    const result = checkAvailability(mockWin, logger);

    expect(result).toBe(false);
    expect(logger.warn).toHaveBeenCalledWith('[StorageService] localStorage is not available', error);
  });
});
