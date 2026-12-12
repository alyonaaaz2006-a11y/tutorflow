import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'./tests/e2e',fullyParallel:false,workers:1,forbidOnly:!!process.env.CI,retries:process.env.CI?1:0,
 reporter:process.env.CI?[['list'],['html',{open:'never'}]]:'list',
 use:{baseURL:process.env.DEPLOYED_URL||'http://127.0.0.1:4173',headless:true,trace:'retain-on-failure',screenshot:'only-on-failure'},
 webServer:process.env.DEPLOYED_URL?undefined:{command:'pnpm preview',url:'http://127.0.0.1:4173',reuseExistingServer:!process.env.CI},
 projects:[{name:'chromium',use:{browserName:'chromium'}}],
});
