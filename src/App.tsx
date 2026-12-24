import { Provider } from 'react-redux';
import type { AppStore } from './contracts/client.ts';
import { AppShell, VolumeReviewPage } from './features/index.ts';

interface AppProps {
  store: AppStore;
}

export default function App({ store }: AppProps) {
  return (
    <Provider store={store}>
      <AppShell>
        <VolumeReviewPage />
      </AppShell>
    </Provider>
  );
}
