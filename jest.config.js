module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/test/**/*.test.js'],
  setupFiles: ['<rootDir>/test/setupEnv.js'],
  clearMocks: true,
  restoreMocks: true
};
