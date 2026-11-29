const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

config.watchFolders = [path.resolve(workspaceRoot, 'packages')];

config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

config.resolver.extraNodeModules = {
  '@scribble-it/types': path.resolve(workspaceRoot, 'packages/types/src'),
  '@scribble-it/rbac': path.resolve(workspaceRoot, 'packages/rbac/src'),
  '@scribble-it/api-client': path.resolve(workspaceRoot, 'packages/api-client/src'),
  '@scribble-it/design-tokens': path.resolve(workspaceRoot, 'packages/design-tokens/src'),
};

module.exports = config;
