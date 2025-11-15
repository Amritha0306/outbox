// Mock IMAP library for testing
const Imap = jest.fn().mockImplementation(() => {
  return {
    connect: jest.fn(),
    end: jest.fn(),
    once: jest.fn(),
    on: jest.fn(),
    openBox: jest.fn((boxName, readOnly, callback) => {
      callback(null, { uidvalidity: 12345 });
    }),
    search: jest.fn((criteria, callback) => {
      callback(null, [1, 2, 3]);
    }),
    fetch: jest.fn(() => {
      return {
        on: jest.fn((event, callback) => {
          if (event === 'message') {
            // Simulate message event
            const mockMsg = {
              on: jest.fn((event, cb) => {
                if (event === 'body') {
                  setTimeout(() => {
                    cb({
                      on: jest.fn(),
                      emit: jest.fn(),
                    });
                  }, 10);
                }
              }),
            };
            callback(mockMsg, 1);
          }
        }),
        once: jest.fn((event, callback) => {
          if (event === 'end') {
            setTimeout(callback, 50);
          }
        }),
      };
    }),
    idle: jest.fn((callback) => {
      callback(null);
    }),
  };
});

export default Imap;