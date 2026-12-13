// Runtime has no npm dependencies. Browser checks use an optional Playwright install.
const path=process.env.PLAYWRIGHT_MODULE_PATH||'playwright';
try{module.exports=require(path);}catch(error){throw new Error('Browser checks require Playwright. Install playwright@1.62.1 or set PLAYWRIGHT_MODULE_PATH.',{cause:error});}
