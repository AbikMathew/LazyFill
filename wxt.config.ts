import { defineConfig } from 'wxt';

export default defineConfig({
  srcDir: '.',
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'LazyFill',
    description:
      'Local-first job application autofill — set up your info once, stop retyping it.',
    permissions: ['storage', 'activeTab', 'downloads'],
    host_permissions: ['<all_urls>'],
    action: {
      default_title: 'Open LazyFill',
    },
  },
});
