const state = {
  isConnected: true,
  isInternetReachable: true,
  type: 'wifi',
};

const NetInfo = {
  fetch: jest.fn(() => Promise.resolve({...state})),
  addEventListener: jest.fn(() => () => {}),
  configure: jest.fn(),
};

module.exports = NetInfo;
module.exports.default = NetInfo;
