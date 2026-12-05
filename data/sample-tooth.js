addBank({
  id: 'sample-tooth',            // 網址和作答紀錄用，定了就不要改
  title: '牙齒構造',
  updated: '2026-12-06',
  sample: true,                  // true＝畫面標示「範例題」。換成正式題目後刪掉這行
  questions: [
    // id：同一題庫內不重複；cat：分類（篩選按鈕）；answers：第一個是標準答案，其餘也算對
    // marker：箭頭尖端在圖上的位置（x、y 是百分比），from 是箭頭從哪個方向指過來（0＝右、90＝下、180＝左、270＝上）
    { id: 't01', cat: '牙冠', img: 'images/sample/tooth-section.svg', marker: { x: 36, y: 17, from: 200 }, prompt: '箭頭所指的組織是？', answers: ['enamel', '琺瑯質', '牙釉質'] },
    { id: 't02', cat: '牙冠', img: 'images/sample/tooth-section.svg', marker: { x: 36, y: 33, from: 185 }, prompt: '箭頭所指的組織是？', answers: ['dentin', 'dentine', '象牙質', '牙本質'] },
    { id: 't03', cat: '牙髓', img: 'images/sample/tooth-section.svg', marker: { x: 50, y: 37, from: 340 }, prompt: '箭頭所指的空腔是？', answers: ['pulp chamber', '髓腔', '牙髓腔'] },
    { id: 't04', cat: '牙髓', img: 'images/sample/tooth-section.svg', marker: { x: 43.3, y: 28, from: 250 }, prompt: '箭頭所指的突起是？', answers: ['pulp horn', '髓角'] },
    { id: 't05', cat: '牙髓', img: 'images/sample/tooth-section.svg', marker: { x: 42, y: 63, from: 0 }, prompt: '箭頭所指的管道是？', answers: ['root canal', '根管'] },
    { id: 't06', cat: '牙根', img: 'images/sample/tooth-section.svg', marker: { x: 37, y: 85.5, from: 120 }, prompt: '箭頭所指的開口是？', answers: ['apical foramen', '根尖孔'] },
    { id: 't07', cat: '牙根', img: 'images/sample/tooth-section.svg', marker: { x: 68.2, y: 63, from: 340 }, prompt: '箭頭所指、包覆牙根表面的硬組織（黃色層）是？', answers: ['cementum', '牙骨質', '白堊質'] },
    { id: 't08', cat: '牙周', img: 'images/sample/tooth-section.svg', marker: { x: 69.3, y: 70, from: 20 }, prompt: '箭頭所指、介於牙根與齒槽骨之間的組織（紫色層）是？', answers: ['periodontal ligament', 'PDL', '牙周韌帶', '牙周膜'] },
    { id: 't09', cat: '牙周', img: 'images/sample/tooth-section.svg', marker: { x: 80, y: 75, from: 45 }, prompt: '箭頭所指的骨組織是？', answers: ['alveolar bone', '齒槽骨', '牙槽骨'] },
    { id: 't10', cat: '牙周', img: 'images/sample/tooth-section.svg', marker: { x: 24, y: 52, from: 190 }, prompt: '箭頭所指的軟組織是？', answers: ['gingiva', '牙齦', '齒齦'] },
  ],
});
