import { registerRootComponent } from 'expo';

import App from './App';
import { checkFights } from './src/alerts';
import { listen } from './src/lib/alerts';

// Android can start this code by itself to look for new fights, without showing anything.
listen(checkFights);

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
