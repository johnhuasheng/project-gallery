(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TypingEngine = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const fingers = {
    lp: { name: '左手小指', home: 'a', keys: 'qaz', color: 'pink', hand: 'left' },
    lr: { name: '左手无名指', home: 's', keys: 'wsx', color: 'green', hand: 'left' },
    lm: { name: '左手中指', home: 'd', keys: 'edc', color: 'peach', hand: 'left' },
    li: { name: '左手食指', home: 'f', keys: 'rtfgvb', color: 'blue', hand: 'left' },
    ri: { name: '右手食指', home: 'j', keys: 'yuhjnm', color: 'blue', hand: 'right' },
    rm: { name: '右手中指', home: 'k', keys: 'ik,', color: 'peach', hand: 'right' },
    rr: { name: '右手无名指', home: 'l', keys: 'ol.', color: 'green', hand: 'right' },
    rp: { name: '右手小指', home: ';', keys: 'p;/', color: 'pink', hand: 'right' },
    thumb: { name: '拇指', home: ' ', keys: ' ', color: 'neutral', hand: 'both' }
  };
  const lessons = [
    { id: 'index', title: '找到两根食指', group: '基准键', newKeys: 'fj', keys: 'fj', description: '摸到 F、J 的小凸点，左右食指轻轻搭好。', text: 'fff jjj fff jjj fjf jfj fjfj jfjf' },
    { id: 'middle', title: '让中指加入', group: '基准键', newKeys: 'dk', keys: 'fdjk', description: '左中指放 D，右中指放 K；食指仍然负责 F、J。', text: 'ddd kkk dfd jkj fdjk kjdf dfdf jkjk' },
    { id: 'ring', title: '唤醒无名指', group: '基准键', newKeys: 'sl', keys: 'sdfjkl', description: '左无名指放 S，右无名指放 L，慢慢练独立按键。', text: 'sss lll sds lkl sdf jkl sdfs jklj' },
    { id: 'pinky', title: '小指也有位置', group: '基准键', newKeys: 'a;', keys: 'asdfjkl;', description: '左小指放 A，右小指放分号；八根手指都有自己的位置。', text: 'aaa ;;; asa l;l asdf jkl; asdf jkl;' },
    { id: 'reach', title: '食指向内伸', group: '向外扩展', newKeys: 'gh', keys: 'fgjh', description: 'G 用左食指，H 用右食指；按完回到 F、J。', text: 'fgf jhj fgfg jhjh fghj jhgf gfg hjh' },
    { id: 'upper-index', title: '食指去上排', group: '向外扩展', newKeys: 'rtyu', keys: 'frtjyug h'.replace(/ /g, ''), description: '左食指负责 R、T，右食指负责 Y、U。', text: 'frf ftf jyj juj rtr yuy try fury hurt' },
    { id: 'upper-middle', title: '中指去上排', group: '向外扩展', newKeys: 'ei', keys: 'dekifj', description: 'E 用左中指，I 用右中指；以 D、K 为起点。', text: 'ded kik deki iked fee die kid did' },
    { id: 'upper-outer', title: '外侧手指去上排', group: '向外扩展', newKeys: 'woqp', keys: 'swloaq;p', description: 'W、O 用无名指，Q、P 用小指，按完回基准键。', text: 'sws lol aqa ;p; swlo aqp law wow pop' },
    { id: 'lower-index', title: '食指去下排', group: '向外扩展', newKeys: 'vbnm', keys: 'fvbjmn', description: 'V、B 用左食指；N、M 用右食指。', text: 'fvf fbf jnj jmj vbv nmn ban man van' },
    { id: 'lower-outer', title: '下排与标点', group: '向外扩展', newKeys: 'zxc,./', keys: 'azsxdc k,l.;/'.replace(/ /g, ''), description: 'Z、X、C 分别用左小指、无名指、中指；右手练逗号、句号和斜杠。', text: 'aza sxs dcd k,k l.l ;/; zxc ,./ zxc' },
    { id: 'words', title: '把字母连成单词', group: '连贯输入', newKeys: '', keys: 'abcdefghijklmnopqrstuvwxyz', description: '每个字母仍然用对应的手指，让动作逐渐连贯。', text: 'a calm mind makes a good day. take your time and keep your hands light.' },
    { id: 'sentences', title: '完成一小段文字', group: '连贯输入', newKeys: '', keys: 'abcdefghijklmnopqrstuvwxyz,.;/', description: '看着屏幕慢慢输入。先减少错键，再逐步提速。', text: 'slow is smooth, and smooth is fast. find f and j; let each finger do its part.' }
  ];
  const extraExamples = {
    index: [
      'fj fj fj fj jf jf jf jf',
      'ff jj ff jj fj jf ff jj',
      'fff fff jjj jjj fjf jfj',
      'f j f j ff jj fj jf',
      'fjfj fjfj jfjf jfjf',
      'ffj jjf fjj jff fff jjj',
      'jfj fjf jff fjj ffjj jjff'
    ],
    middle: [
      'df df df kj kj kj fd jk',
      'dd ff jj kk dfjk kjfd',
      'dfd fdf kjk jkj df kj',
      'fd fd jk jk dfd kjk',
      'dfjk dfjk kjdf kjdf',
      'ddk kkf ffj jjd dk fj',
      'dk dk fj fj fdjk jkdf'
    ],
    ring: [
      'sds sfs lkl ljl sds lkl',
      'sd sd kl kl sf sf jl jl',
      'sdf sdf jkl jkl fds lkj',
      'ss dd ff jj kk ll sdf jkl',
      'sdfj jklf fdsj lkjs',
      'sl sl dk dk fj fj sdf jkl',
      'sdf sdf fds fds jkl lkj'
    ],
    pinky: [
      'asa a a l;l ; ; asdf jkl;',
      'aa ss dd ff jj kk ll ;;',
      'asdf asdf jkl; jkl;',
      'a; a; sl sl dk dk fj fj',
      'asdf ;lkj fdsa jkl;',
      'dad sad ask fall salad',
      'flask salad falls dads asdf'
    ],
    reach: [
      'fgf fggf jhj jhhj fg jh',
      'gfg ghg hjh hgh fghj',
      'fg hj fg hj gf jh gf jh',
      'fggh jhhj fghj jhgf',
      'gag gag hah hah gas ash',
      'flag hall glad half glass',
      'glad lads flag halls gala'
    ],
    'upper-index': [
      'frf ftf frtf jyj juj jyuj',
      'rt rt tr tr yu yu uy uy',
      'frt frt jyu jyu rtf uyj',
      'ftrf juyj rtfg yuhj',
      'try dry stay hard staff',
      'rush lush hurt fury truth',
      'study trust guard a dry day'
    ],
    'upper-middle': [
      'ded dee dede kik kii kiki',
      'de ki de ki ed ik ed ik',
      'ede iki def jik fed kij',
      'edfr ikjy deki iked',
      'fire like idea hide side',
      'ride desk life safe take',
      'easy true light tired'
    ],
    'upper-outer': [
      'sws aqa lol ;p; sws lol',
      'ws aq ol p; sw qa lo ;p',
      'qwer tyui op qwer tyui op',
      'aqa sws ded frf jyj kik lol ;p;',
      'work play quiet quote power',
      'water today type yellow people',
      'paper world follow your way'
    ],
    'lower-index': [
      'fvf fbf fvbf jnj jmj jnmj',
      'vb bv nm mn vb nm bv mn',
      'fbv fvb jmn jnm bfv nmj',
      'ban man van name move',
      'bring home learn small brave',
      'never mind many blue words',
      'number novel warm give new'
    ],
    'lower-outer': [
      'aza sxs dcd k,k l.l ;/;',
      'az sx dc k, l. ;/ za xs cd',
      'zxc zxc cxz cxz ,./ /.,',
      'mix box zip cozy extra',
      'a calm fox, a cozy box.',
      'left/right; up/down; back/front.',
      'zero, six, mix; next, extra, quick.'
    ],
    words: [
      'home work study learn type write read rest',
      'sun moon star sky cloud wind rain snow',
      'book pen paper desk chair screen mouse key',
      'apple bread milk water rice tea soup fruit',
      'small steps make progress. slow down and try again.',
      'keep a steady rhythm. give every finger its own key.',
      'a quiet room, a clear mind, and a little time to learn.'
    ],
    sentences: [
      'place your left hand on asdf and your right hand on jkl;. start slowly and watch the screen.',
      'a few minutes of careful practice can help you learn the keys. take a short break when you need one.',
      'the morning is quiet, and the light is soft. open a book, read a page, and write a little.',
      'use the correct finger for each key. return to the home row and let your hands feel relaxed.',
      'today i will practice one small skill. i will stay patient, check my mistakes, and try again.',
      'a quick fox jumps over a lazy dog. this little line gives every letter a chance to appear.',
      'keep your eyes on the next word; take your time. accuracy comes first, and speed can follow.'
    ]
  };
  const examples = Object.fromEntries(lessons.map(lesson => [lesson.id, [lesson.text, ...extraExamples[lesson.id]]]));
  function normalizeExampleIndex(lessonId, index) {
    const size = examples[lessonId] ? examples[lessonId].length : 1;
    const value = Number.isFinite(index) ? Math.trunc(index) : 0;
    return ((value % size) + size) % size;
  }
  function exampleText(lessonId, index) {
    const bank = examples[lessonId] || examples.index;
    return bank[normalizeExampleIndex(lessonId in examples ? lessonId : 'index', index)];
  }
  function fingerFor(key) {
    if (typeof key !== 'string' || key.length !== 1) return null;
    return Object.keys(fingers).find(id => fingers[id].keys.includes(key.toLowerCase())) || null;
  }
  function createSession(text, lessonId) {
    return { text, lessonId, position: 0, attempts: 0, errors: 0, errorsByKey: {}, phase: 'ready', accumulatedMs: 0, startedAt: null };
  }
  function start(session, now) {
    if (session.phase === 'ready' || session.phase === 'paused') {
      session.startedAt = now;
      session.phase = 'running';
    }
  }
  function elapsed(session, now) {
    return session.accumulatedMs + (session.phase === 'running' ? Math.max(0, now - session.startedAt) : 0);
  }
  function pause(session, now) {
    if (session.phase !== 'running') return;
    session.accumulatedMs = elapsed(session, now);
    session.startedAt = null;
    session.phase = 'paused';
  }
  function input(session, key, now) {
    if (session.phase !== 'running') return { accepted: false };
    const expected = session.text[session.position];
    session.attempts++;
    if (key.toLowerCase() !== expected) {
      session.errors++;
      session.errorsByKey[expected] = (session.errorsByKey[expected] || 0) + 1;
      return { accepted: true, correct: false, expected };
    }
    session.position++;
    if (session.position === session.text.length) {
      session.accumulatedMs = elapsed(session, now);
      session.startedAt = null;
      session.phase = 'completed';
    }
    return { accepted: true, correct: true, expected, completed: session.phase === 'completed' };
  }
  function stats(session, now) {
    const ms = elapsed(session, now);
    return { accuracy: session.attempts ? session.position / session.attempts * 100 : 100,
      elapsedMs: ms, cpm: ms >= 1000 ? Math.round(session.position * 60000 / ms) : 0,
      correct: session.position, errors: session.errors,
      percent: session.text.length ? session.position / session.text.length * 100 : 0 };
  }
  function reviewText(keys) {
    const unique = [...new Set(keys)].filter(k => k !== ' ' && fingerFor(k));
    if (!unique.length) return lessons[0].text;
    const groups = [];
    for (let round = 0; round < 4; round++) {
      unique.slice(0, 5).forEach(key => {
        const home = fingers[fingerFor(key)].home;
        groups.push(home === key ? key.repeat(3) : home + key + home);
      });
    }
    return groups.join(' ');
  }
  return { fingers, lessons, examples, normalizeExampleIndex, exampleText, fingerFor, createSession, start, pause, input, stats, elapsed, reviewText };
});