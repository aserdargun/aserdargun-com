import {defineConfig} from '@playwright/test';
const baseURL=process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:8030';
const remote=Boolean(process.env.PLAYWRIGHT_BASE_URL);
export default defineConfig({testDir:'./tests',timeout:remote?600000:120000,expect:{timeout:remote?15000:6000},fullyParallel:true,workers:remote?2:4,reporter:'list',use:{baseURL,browserName:'chromium',headless:true},...(!remote?{webServer:{command:'node scripts/server.mjs',url:baseURL+'/__site_health',reuseExistingServer:!process.env.CI,timeout:10000}}:{})});
