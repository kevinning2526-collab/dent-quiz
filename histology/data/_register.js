// 讓每個題庫檔案用 addBank({...}) 登記自己（用 .js 而不是 .json，直接雙擊 index.html 也能開）
window.BANKS = [];
window.addBank = bank => window.BANKS.push(bank);
