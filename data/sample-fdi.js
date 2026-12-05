addBank({
  id: 'sample-fdi',
  title: 'FDI 牙位代號（文字題）',
  updated: '2026-12-06',
  sample: true,
  questions: [
    // 沒有圖片的文字題：不寫 img 就好；note 是看答案時一起顯示的解說
    { id: 'f01', cat: '恆牙', prompt: '右下第一大臼齒的 FDI 代號？', answers: ['46'], note: '第一碼 4＝右下象限，第二碼 6＝第一大臼齒。' },
    { id: 'f02', cat: '恆牙', prompt: '右上第二大臼齒的 FDI 代號？', answers: ['17'] },
    { id: 'f03', cat: '恆牙', prompt: '左上正中門齒的 FDI 代號？', answers: ['21'] },
    { id: 'f04', cat: '恆牙', prompt: '左下犬齒的 FDI 代號？', answers: ['33'] },
    { id: 'f05', cat: '恆牙', prompt: 'FDI 14 是哪一顆牙？', answers: ['右上第一小臼齒', 'maxillary right first premolar', 'upper right first premolar'] },
    { id: 'f06', cat: '乳牙', prompt: '右下第二乳臼齒的 FDI 代號？', answers: ['85'], note: '乳牙象限為 5–8，右下是 8。' },
    { id: 'f07', cat: '乳牙', prompt: '左上乳犬齒的 FDI 代號？', answers: ['63'] },
    { id: 'f08', cat: '乳牙', prompt: '完整的乳牙列共有幾顆牙？', answers: ['20', '20顆', '二十'] },
  ],
});
