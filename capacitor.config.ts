import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.tahafirat.sonkurus',
  appName: 'Son Kuruş',
  webDir: 'dist',
  backgroundColor: '#140d11',
  ios: {
    contentInset: 'never',
    scrollEnabled: false,
    allowsLinkPreview: false,
    preferredContentMode: 'mobile',
    backgroundColor: '#140d11',
  },
}

export default config
