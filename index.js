/**
 * @format
 */

import {AppRegistry} from 'react-native';
import App from './src/app/App';
import {name as appName} from './app.json';
import {registerBackgroundPushHandler} from './src/core/platform/pushMessages';

registerBackgroundPushHandler();

AppRegistry.registerComponent(appName, () => App);
