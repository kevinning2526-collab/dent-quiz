addBank({
  id: 'sample-mandible',
  title: '下顎骨（側面觀）',
  updated: '2026-12-06',
  sample: true,
  questions: [
    { id: 'j01', cat: '下顎枝', img: 'images/sample/mandible.svg', marker: { x: 76, y: 15, from: 330 }, prompt: '箭頭所指的突起是？', answers: ['condylar process', 'condyle', 'mandibular condyle', '髁突', '關節突'] },
    { id: 'j02', cat: '下顎枝', img: 'images/sample/mandible.svg', marker: { x: 55, y: 18, from: 220 }, prompt: '箭頭所指的突起是？', answers: ['coronoid process', '喙突', '冠狀突', '肌突'] },
    { id: 'j03', cat: '下顎枝', img: 'images/sample/mandible.svg', marker: { x: 65, y: 31, from: 270 }, prompt: '箭頭所指的凹陷是？', answers: ['mandibular notch', 'sigmoid notch', '下顎切迹', '下頜切跡', '乙狀切迹'] },
    { id: 'j04', cat: '下顎枝', img: 'images/sample/mandible.svg', marker: { x: 68, y: 48, from: 0 }, prompt: '箭頭所指的部位是？', answers: ['ramus', 'ramus of mandible', '下顎枝', '下頜支'] },
    { id: 'j05', cat: '下顎體', img: 'images/sample/mandible.svg', marker: { x: 74, y: 72, from: 30 }, prompt: '箭頭所指的部位是？', answers: ['angle of mandible', 'mandibular angle', 'gonial angle', '下顎角', '下頜角'] },
    { id: 'j06', cat: '下顎體', img: 'images/sample/mandible.svg', marker: { x: 45, y: 75, from: 90 }, prompt: '箭頭所指的部位是？', answers: ['body of mandible', 'body', '下顎體', '下頜體'] },
    { id: 'j07', cat: '下顎體', img: 'images/sample/mandible.svg', marker: { x: 29, y: 69, from: 80 }, prompt: '箭頭所指的孔是？', answers: ['mental foramen', '頦孔'] },
    { id: 'j08', cat: '下顎體', img: 'images/sample/mandible.svg', marker: { x: 13.5, y: 76, from: 150 }, prompt: '箭頭所指、前方的骨性隆起是？', answers: ['mental protuberance', '頦隆凸', '頦隆起'] },
  ],
});
