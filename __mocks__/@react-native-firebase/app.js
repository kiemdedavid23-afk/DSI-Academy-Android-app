/** Mock Firebase App pour Jest (aucun module natif). */
module.exports = {
  getApp: jest.fn(() => ({options: {projectId: 'test-project'}})),
};
