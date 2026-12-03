import {defineConfig,devices} from '@playwright/test';
export default defineConfig({
  testDir:'./tests/browser',
  workers:2,
  use:{baseURL:'http://127.0.0.1:4321',trace:'retain-on-failure'},
  projects:[
    {name:'chromium',use:{...devices['Desktop Chrome']}},
    {name:'firefox',testMatch:'portable.spec.ts',use:{...devices['Desktop Firefox']}},
    {name:'webkit',testMatch:'portable.spec.ts',use:{...devices['Desktop Safari']}},
  ],
  webServer:{command:'npm run preview -- --host 127.0.0.1 --port 4321',url:'http://127.0.0.1:4321/es/',reuseExistingServer:false},
});
