/**
 * @format
 */

import {AppRegistry} from 'react-native';
import App from './src/app/App';
import {name as appName} from './app.json';
import {registerBackgroundPushHandler} from './src/core/platform/pushMessages';
import {registerBackgroundEventHandler} from './src/core/platform/pushOpened';

registerBackgroundPushHandler();
registerBackgroundEventHandler();

AppRegistry.registerComponent(appName, () => App);
