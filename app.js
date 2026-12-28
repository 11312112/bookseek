// ==================== 0. 16:00~05:00 自動夜覽模式控制 ====================
let isNightMode = false;
let lastAutoNightState = checkIsNightTime();

function checkIsNightTime() {
  const hour = new Date().getHours();
  return hour >= 16 || hour < 5;
}

function applyNightModeUI() {
  document.documentElement.classList.toggle('night-mode', isNightMode);
  document.body.classList.toggle('night-mode', isNightMode);
  const iconEl = document.getElementById('night-mode-icon');
  const labelEl = document.getElementById('night-mode-label');
  if (iconEl && labelEl) {
    iconEl.textContent = isNightMode ? '🌙' : '☀️';
    labelEl.textContent = isNightMode ? '夜覽模式' : '日間模式';
  }
  updateNavButtonsStyle();
}

function syncNightModeWithTime() {
  const currentAutoNightState = checkIsNightTime();
  if (currentAutoNightState !== lastAutoNightState) {
    lastAutoNightState = currentAutoNightState;
    isNightMode = currentAutoNightState;
    sessionStorage.removeItem('bookseek_manual_night');
    applyNightModeUI();
    showToast(isNightMode ? '已自動進入夜覽模式' : '已自動切換回日間模式', isNightMode ? '🌙' : '☀️');
  }
}

function initAutoNightMode() {
  lastAutoNightState = checkIsNightTime();
  const savedManual = sessionStorage.getItem('bookseek_manual_night');
  if (savedManual !== null) {
    isNightMode = savedManual === 'true';
  } else {
    isNightMode = lastAutoNightState;
  }
  applyNightModeUI();

  setInterval(syncNightModeWithTime, 1000);
  window.addEventListener('focus', syncNightModeWithTime);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) syncNightModeWithTime();
  });
}

function toggleNightModeManual() {
  isNightMode = !isNightMode;
  sessionStorage.setItem('bookseek_manual_night', String(isNightMode));
  applyNightModeUI();
  showToast(isNightMode ? '已切換為黑底夜覽模式' : '已切換為日間模式', isNightMode ? '🌙' : '☀️');
}

// ==================== 1. 書籍與通路資料庫（共 60 本） ====================
const STORE_META = {
  books: { name: '博客來', badgeClass: 'store-btn-books text-white' },
  eslite: { name: '誠品線上', badgeClass: 'store-btn-eslite text-white' },
  kingstone: { name: '金石堂', badgeClass: 'store-btn-kingstone text-white' },
  readmoo: { name: 'Readmoo 讀墨電子書', badgeClass: 'store-btn-readmoo text-white' },
};

const CATEGORIES = ['商業理財', '心理勵志', '文學小說', '科技趨勢'];
const GRADIENTS = [
  'linear-gradient(135deg, #065f46, #042f2e)',
  'linear-gradient(135deg, #fbbf24, #ca8a04)',
  'linear-gradient(135deg, #1e293b, #09090b)',
  'linear-gradient(135deg, #1e3a8a, #1e1b4b)',
  'linear-gradient(135deg, #b45309, #1c1917)',
  'linear-gradient(135deg, #115e59, #022c22)',
  'linear-gradient(135deg, #ea580c, #991b1b)',
  'linear-gradient(135deg, #7f1d1d, #0a0a0a)',
  'linear-gradient(135deg, #1e1b4b, #0f172a)',
  'linear-gradient(135deg, #155e75, #172554)',
];

const EXTRA_BOOKS_SEED = [
  { title: '高效能人士的七個習慣', author: '史蒂芬．柯維 (Stephen R. Covey)', publisher: '天下文化', accent: '7 HABITS', desc: '從品格與原則出發，建立主動積極、以終為始、要事第一與雙贏思維的經典自我領導指南。' },
  { title: '情緒勒索：遇到情緒勒索者該怎麼辦？', author: '蘇珊．佛沃 (Susan Forward)', publisher: '究竟', accent: 'EMOTIONAL BLACKMAIL', desc: '剖析勒索者的操控手法與受勒索者的恐懼、義務與罪惡感，提供設立界線與自我保護的實用步驟。' },
  { title: '雪國', author: '川端康成', publisher: '木馬文化', accent: 'SNOW COUNTRY', desc: '描寫東京舞蹈藝術研究者島村與雪國藝伎駒子之間淒美而克制的情感，展現日本美學中的虛無與純粹。' },
  { title: '深度工作力：專注在高效產出的世界', author: '卡爾．紐波特 (Cal Newport)', publisher: '時報出版', accent: 'DEEP WORK', desc: '在充滿干擾的社群與即時通訊時代，培養無干擾深度專注的能力，創造稀缺且高價值的成果。' },
  { title: '金字塔原理：思考、寫作、解決問題的邏輯方法', author: '芭芭拉．明托 (Barbara Minto)', publisher: '經濟新潮社', accent: 'PYRAMID PRINCIPLE', desc: '先講結論、再分層論證的結構化思維法則，廣泛應用於商業簡報、企劃書撰寫與問題拆解。' },
  { title: '與成功有約：高效能人士的習慣', author: '史蒂芬．柯維', publisher: '天下文化', accent: 'EFFECTIVE PEOPLE', desc: '透過公眾成功與個人成功的循序漸進，幫助讀者從依賴走向獨立，再邁向互賴的合作境界。' },
  { title: '挪威的森林', author: '村上春樹', publisher: '時報出版', accent: 'NORWEGIAN WOOD', desc: '以1960年代末期東京大學生活為背景，刻畫青春期的孤獨、失落、愛與成長，是跨越世代的文學代表作。' },
  { title: '敏捷思維：打造高適應力團隊的實戰指南', author: '瑞絲米．古里亞 (Rashmi Gurung)', publisher: '商業周刊', accent: 'AGILE MINDSET', desc: '將軟體開發的迭代、回饋與快速驗證精神導入日常專案與職涯規劃，降低不確定性帶來的風險。' },
  { title: '富爸爸，窮爸爸', author: '羅伯特．清崎 (Robert T. Kiyosaki)', publisher: '高寶', accent: 'RICH DAD POOR DAD', desc: '區分資產與負債的思維差異，強調財務知識、被動收入與現金流管理對財富累積的重要性。' },
  { title: '被討厭的勇氣（二部曲）：幸福的勇氣', author: '岸見一郎、古賀史健', publisher: '究竟', accent: 'COURAGE TO BE HAPPY', desc: '進一步探討教育、工作與愛的人生課題，說明如何以「貢獻感」取代自我中心，走向真正的自立與幸福。' },
  { title: '百年孤寂', author: '馬奎斯 (Gabriel García Márquez)', publisher: '皇冠文化', accent: 'ONE HUNDRED YEARS', desc: '魔幻寫實主義經典，描寫布恩迪亞家族七代人在馬康多小鎮的興衰、宿命與時間循環。' },
  { title: '設計的心理學：日常用品如何影響我們', author: '唐．諾曼 (Don Norman)', publisher: '遠流', accent: 'DESIGN OF EVERYDAY', desc: '從可用性、回饋與心智模型出發，解析好設計如何讓使用者直覺操作、減少挫折與人為失誤。' },
  { title: '精實創業：用最小可行性產品快速驗證市場', author: '艾瑞克．萊斯 (Eric Ries)', publisher: '商周出版', accent: 'LEAN STARTUP', desc: '透過「建構—衡量—學習」循環與 MVP（最小可行性產品），在資源有限下快速找到產品市場契合度。' },
  { title: '薩提爾的對話練習', author: '李崇建', publisher: '親子天下', accent: 'SATIR CONVERSATION', desc: '運用冰山隱喻與一致性的溝通練習，協助在家庭與人際衝突中聽見情緒底下的渴望與價值。' },
  { title: '白鯨記', author: '赫爾曼．梅爾維爾 (Herman Melville)', publisher: '麥田', accent: 'MOBY-DICK', desc: '亞哈船長對白鯨莫比迪克的執著追逐，交織航海冒險、人性偏執與自然力量的壯闊敘事。' },
  { title: '雲端架構設計模式', author: '比爾．懷爾德 (Bill Wilder)', publisher: '碁峰資訊', accent: 'CLOUD PATTERNS', desc: '系統化整理高可用性、彈性擴充與容錯設計模式，協助資訊系統規劃穩健的服務架構。' },
  { title: '有錢人想的和你不一樣', author: '哈維．艾克 (T. Harv Eker)', publisher: '海闊天空', accent: 'MILLIONAIRE MIND', desc: '探討內在「財富藍圖」如何影響消費、儲蓄與投資習慣，提供重新設定金錢信念的練習方向。' },
  { title: '好好說話：新鮮人與職場老鳥都該懂的溝通課', author: '馬薇薇 等', publisher: '方智出版社', accent: 'SPEAK WELL', desc: '涵蓋傾聽、提問、拒絕與情緒安撫等日常情境，提升表達清晰度與人際合作效率。' },
  { title: '小王子', author: '安托萬．聖修伯里', publisher: '知音', accent: 'LITTLE PRINCE', desc: '透過小王子星球旅行的寓言，提醒大人別遺忘童心、責任與「真正重要的東西用眼睛是看不見的」。' },
  { title: '資料密集型應用程式設計', author: '馬丁．克萊普曼 (Martin Kleppmann)', publisher: '歐萊禮', accent: 'DATA INTENSIVE', desc: '深入探討分散式儲存、複寫、分區、交易與串流處理的權衡取捨，是後端與資料工程經典。' },
  { title: '投資最重要的事', author: '霍華．馬克斯 (Howard Marks)', publisher: '商業周刊', accent: 'MOST IMPORTANT THING', desc: '強調第二層思考、風險控制、市場週期與安全邊際，幫助投資人在樂觀與恐慌中保持清醒。' },
  { title: '內向者的優勢', author: '希薇亞．洛肯', publisher: '商周出版', accent: 'INTROVERT ADVANTAGE', desc: '從大腦神經傳導路徑解析內向者的深度思考與觀察力，打造符合自身節奏的生活與工作方式。' },
  { title: '老人與海', author: '海明威 (Ernest Hemingway)', publisher: '商周出版', accent: 'OLD MAN AND SEA', desc: '老漁夫聖地牙哥在灣流中獨自與大馬林魚搏鬥數日，展現「人可以被毀滅，但不能被打敗」的尊嚴。' },
  { title: '網站可靠性工程 (SRE)', author: 'Betsy Beyer 等', publisher: '歐萊禮', accent: 'SITE RELIABILITY', desc: '以工程化方法管理線上服務穩定性、錯誤預算與自動化維運，兼顧開發速度與系統可靠度。' },
  { title: '漫步華爾街', author: '墨基爾 (Burton G. Malkiel)', publisher: '天下文化', accent: 'RANDOM WALK', desc: '檢視投資歷史泡沫與市場行為，闡述分散投資、低成本指數化與長期紀律的實務價值。' },
  { title: '非暴力溝通：愛的語言', author: '馬歇爾．盧森堡', publisher: '光啓文化', accent: 'NONVIOLENT COMM', desc: '透過「觀察、感受、需要、請求」四步驟，減少指責與防禦，建立真誠同理的對話關係。' },
  { title: '傲慢與偏見', author: '珍．奧斯汀 (Jane Austen)', publisher: '聯經出版', accent: 'PRIDE & PREJUDICE', desc: '以機智幽默的筆觸描寫十九世紀鄉紳家庭的婚姻、階級與偏見，展現角色在誤解中的自我成長。' },
  { title: '使用者故事對照', author: 'Jeff Patton', publisher: '博碩文化', accent: 'USER STORY MAP', desc: '以視覺化故事地圖梳理使用者旅程與需求優先順序，讓產品團隊聚焦真實價值而非功能堆疊。' },
  { title: '財務自由的世界：提早過自己想要的生活', author: 'Grant Sabatier', publisher: '天下雜誌', accent: 'FINANCIAL FREEDOM', desc: '結合提高收入、控制支出與投資複利，提出多元化的資產累積策略與生活自主規劃。' },
  { title: '正念減壓的奇蹟', author: '一行禪師', publisher: '橡樹林', accent: 'MIRACLE OF MINDFULNESS', desc: '從呼吸、行走與洗碗等日常小事練習覺察當下，在忙碌生活中找回平靜與清明。' },
  { title: '1984', author: '喬治．歐威爾 (George Orwell)', publisher: '左岸文化', accent: 'NINETEEN EIGHTY-FOUR', desc: '反烏托邦經典小說，描寫極權監控、語言操控與思想審查對個人自由與真相的衝擊。' },
  { title: '系統設計面試指南', author: 'Alex Xu', publisher: '深智數位', accent: 'SYSTEM DESIGN', desc: '以清晰架構圖拆解快取、負載平衡、分散式 ID 與推播系統設計，培養大型系統思維。' },
  { title: '窮查理的普通常識', author: '查理．蒙格 (Charlie Munger)', publisher: '商業周刊', accent: 'POOR CHARLIE', desc: '提倡建立跨學科「普世智慧」與多元思維模型，避開常見心理偏誤，做出更理性的決策。' },
  { title: '斷捨離', author: '山下英子', publisher: '平安文化', accent: 'DANSHARI', desc: '透過整理物品重新檢視自己與物品的關係，把焦點拉回當下「最適合自己」的選擇與空間。' },
  { title: '大亨小傳', author: 'F．史考特．費茲傑羅', publisher: '麥田', accent: 'GREAT GATSBY', desc: '透過爵士年代的繁華派對與蓋茨比的夢想追逐，映照美國夢的璀璨與幻滅。' },
  { title: '重構：改善既有程式的設計', author: 'Martin Fowler', publisher: '博碩文化', accent: 'REFACTORING', desc: '在不改變外部行為的前提下改善程式結構與可讀性，降低長期維護成本並提升團隊協作效率。' },
  { title: '原則：生活與工作', author: '瑞利歐 (Ray Dalio)', publisher: '商業周刊', accent: 'PRINCIPLES', desc: '分享橋水基金創辦人將決策、錯誤分析與文化管理系統化為可檢視原則的實踐經驗。' },
  { title: '高敏感是種天賦', author: '伊萊恩．艾融 (Elaine N. Aron)', publisher: '遠流', accent: 'HIGHLY SENSITIVE', desc: '說明高敏感特質並非缺陷，而是細膩察覺環境與情緒的能力，並提供調適能量耗竭的方法。' },
  { title: '追風箏的孩子', author: '卡勒德．胡賽尼', publisher: '木馬文化', accent: 'KITE RUNNER', desc: '跨越阿富汗動盪時代的友誼、背叛與救贖故事，動人描寫親情與良知的力量。' },
  { title: '商業模式圖產生器', author: 'Alexander Osterwalder', publisher: '早安財經', accent: 'BUSINESS MODEL', desc: '以九大構面視覺化呈現價值主張、通路、營收與成本結構，是企劃與商業分析必備工具。' },
];

// ==================== 60 本書封面圖片對應表（對應「書封面」資料夾） ====================
const COVER_IMAGES = {
  b1: '書封面/原子習慣 細微改變帶來巨大成就的實證法則.jpg',
  b2: '書封面/黃色臉孔 (Yellowface).jpg',
  b3: '書封面/張忠謀自傳 下冊（1964－2018）.jpg',
  b4: '書封面/晶片戰爭 矽時代的新賽局，解析地緣政治下全球最關鍵科技的創新、商業模式與台灣的未來.jpg',
  b5: '書封面/解憂雜貨店（十週年紀念版）.jpg',
  b6: '書封面/致富心態：關於財富、貪婪與幸福的20堂理財課 — 摩根．豪瑟 (Morgan Housel)（商業理財）.jpg',
  b7: '書封面/逆思維：華頓商學院最具影響力的教授，突破人生盲點的全局思考 — 亞當．格蘭特 (Adam Grant)（心理勵志）.jpg',
  b8: '書封面/底層邏輯：看清這個世界的底牌 — 劉潤（商業理財）.jpg',
  b9: '書封面/三體 — 劉慈欣（文學小說）.jpg',
  b10: '書封面/AI 2041：預見10個未來新世界 — 李開復、陳楸帆（科技趨勢）.jpg',
  b11: '書封面/被討厭的勇氣：自我啟發之父「阿德勒」的教導 — 岸見一郎、古賀史健（心理勵志）.jpg',
  b12: '書封面/持續買進：資料科學家的投資終極解答，存錢及致富的實證方法 — 尼克．馬朱利 (Nick Maggiulli)（商業理財）.jpg',
  b13: '書封面/嫌疑犯X的獻身 — 東野圭吾（文學小說）.jpg',
  b14: '書封面/人類大歷史：從野獸到扮演上帝 — 哈拉瑞 (Yuval Noah Harari)（科技趨勢）.jpg',
  b15: '書封面/蛤蟆先生去看心理師 — 羅伯特．狄保德 (Robert de Board)（心理勵志）.jpg',
  b16: '書封面/從0到1：打開世界運作的未知秘密，在意想不到之處發現價值 — 彼得．提爾 (Peter Thiel)（商業理財）.jpg',
  b17: '書封面/沙丘 (Dune) — 法蘭克．赫伯特 (Frank Herbert)（文學小說）.jpg',
  b18: '書封面/共創時代：與AI協作的未來工作術 — 伊森．莫利克 (Ethan Mollick)（科技趨勢）.jpg',
  b19: '書封面/刻意練習：原創者全面解析，比天賦更關鍵的學習法 — 安德斯．艾瑞克森 (Anders Ericsson)（心理勵志）.jpg',
  b20: '書封面/納瓦爾寶典：從白手起家到財務自由，矽谷傳奇創投家的投資哲學與人生智慧 — 艾瑞克．喬根森 (Eric Jorgenson)（商業理財）.jpg',
  b21: '書封面/高效能人士的七個習慣.jpg',
  b22: '書封面/情緒勒索 遇到利用恐懼、責任與罪惡感控制你的人, 該怎麼辦.jpg',
  b23: '書封面/雪國.jpg',
  b24: '書封面/深度工作力  專注在高效產出的世界.jpg',
  b25: '書封面/金字塔原理 思考、寫作、解決問題的邏輯方法.jpg',
  b26: '書封面/與成功有約：高效能人士的習慣.jpg',
  b27: '書封面/挪威的森林.jpg',
  b28: '書封面/敏捷思維 打造高適應力團隊的實戰指南.jpg',
  b29: '書封面/富爸爸，窮爸爸.jpg',
  b30: '書封面/被討厭的勇氣（二部曲） 幸福的勇氣.jpg',
  b31: '書封面/百年孤寂.jpg',
  b32: '書封面/設計的心理學 日常用品如何影響我們.jpg',
  b33: '書封面/精實創業 用最小可行性產品快速驗證市場.jpg',
  b34: '書封面/薩提爾的對話練習.jpg',
  b35: '書封面/白鯨記.jpg',
  b36: '書封面/雲端架構設計模式.jpg',
  b37: '書封面/有錢人想的和你不一樣.jpg',
  b38: '書封面/好好說話 新鮮人與職場老鳥都該懂的溝通課.jpg',
  b39: '書封面/小王子.jpg',
  b40: '書封面/資料密集型應用程式設計.jpg',
  b41: '書封面/投資最重要的事.jpg',
  b42: '書封面/內向者的優勢.jpg',
  b43: '書封面/老人與海 大溏.jpg',
  b44: '書封面/網站可靠性工程 (SRE).jpg',
  b45: '書封面/漫步華爾街.jpg',
  b46: '書封面/非暴力溝通：愛的語言.jpg',
  b47: '書封面/傲慢與偏見 野人.jpg',
  b48: '書封面/使用者故事對照.jpg',
  b49: '書封面/財務自由的世界：提早過自己想要的生活.jpg',
  b50: '書封面/正念的奇蹟.jpg',
  b51: '書封面/1980.jpg',
  b52: '書封面/內行人才知道的系統設計面試指南.jpg',
  b53: '書封面/窮查理的普通常識.jpg',
  b54: '書封面/斷捨離.jpg',
  b55: '書封面/大亨小傳.jpg',
  b56: '書封面/重構：改善既有程式的設計.jpg',
  b57: '書封面/原則：生活與工作.jpg',
  b58: '書封面/高敏感是種天賦.jpg',
  b59: '書封面/追風箏的孩子.jpg',
  b60: '書封面/獲利世代- 自己動手, 畫出你的商業模式.jpg',
};

const INITIAL_BOOKS = [
  {
    id: 'b1',
    title: '原子習慣：細微改變帶來巨大成就的實證法則',
    author: '詹姆斯．克利爾 (James Clear)',
    publisher: '方智出版社',
    category: '心理勵志',
    featured: true,
    coverGradient: 'linear-gradient(135deg, #065f46, #042f2e)',
    coverAccent: 'ATOMIC HABITS',
    description:
      '每天都進步1%，一年後你會進步37倍！本書系統化拆解習慣養成的「提示、渴望、回應、獎賞」四步驟，提供立即可執行的行為設計框架，適合想建立長期閱讀、運動或理財習慣的讀者。',
    stores: [
      { key: 'books', url: 'https://search.books.com.tw/search/query/key/%E5%8E%9F%E5%AD%90%E7%BF%92%E6%85%A3/cat/all' },
      { key: 'eslite', url: 'https://www.eslite.com/Search?keyword=%E5%8E%9F%E5%AD%90%E7%BF%92%E6%85%A3' },
      { key: 'kingstone', url: 'https://www.kingstone.com.tw/search/key/%E5%8E%9F%E5%AD%90%E7%BF%92%E6%85%A3' },
      { key: 'readmoo', url: 'https://readmoo.com/search/keyword?q=%E5%8E%9F%E5%AD%90%E7%BF%92%E6%85%A3' },
    ],
    reviews: [
      {
        id: 'r101',
        author: '通勤閱讀客',
        rating: 5,
        date: '2026-10-14',
        isSpoiler: false,
        content: '非常適合搭捷運時分段閱讀！每個章節末尾都有重點摘要表，其中「兩分鐘法則」與「習慣堆疊」我實測兩週就成功戒掉睡前滑手機的壞習慣。',
      },
      {
        id: 'r102',
        author: '資管系大三生',
        rating: 5,
        date: '2026-11-02',
        isSpoiler: false,
        content: '這不是空泛的心靈雞湯，而是有心理學與行為科學依據的操作手冊。推薦給常常買了書卻讀不完的人，先從每天只讀兩頁開始建立身分認同！',
      },
      {
        id: 'r103',
        author: '習慣實驗家',
        rating: 4,
        date: '2026-11-12',
        isSpoiler: false,
        content: '書中關於「環境設計」的觀點非常實用，把手機放在另一個房間充電後，專注力明顯提升。建議搭配紙筆做習慣追蹤表效果更好。',
      },
    ],
  },
  {
    id: 'b2',
    title: '黃色臉孔 (Yellowface)',
    author: '匡靈秀 (R. F. Kuang)',
    publisher: '臉譜出版',
    category: '文學小說',
    featured: true,
    coverGradient: 'linear-gradient(135deg, #fbbf24, #ca8a04)',
    coverAccent: 'YELLOWFACE',
    description:
      '一部節奏明快、辛辣諷刺出版業與社群媒體生態的心理驚悚小說。當一位平庸作家竊取了已故天才好友的未完成手稿，謊言如雪球般越滾越大，她該如何守住偷來的桂冠？',
    stores: [
      { key: 'books', url: 'https://search.books.com.tw/search/query/key/%E9%BB%83%E8%89%B2%E8%87%89%E5%AD%94/cat/all' },
      { key: 'eslite', url: 'https://www.eslite.com/Search?keyword=%E9%BB%83%E8%89%B2%E8%87%89%E5%AD%94' },
      { key: 'readmoo', url: 'https://readmoo.com/search/keyword?q=%E9%BB%83%E8%89%B2%E8%87%89%E5%AD%94' },
    ],
    reviews: [
      {
        id: 'r201',
        author: '週末推理迷',
        rating: 5,
        date: '2026-10-28',
        isSpoiler: false,
        content: '第一人稱視角寫得極具代入感，主角自我合理化的心理獨白讓人一邊翻白眼卻又停不下來，一口氣在週末就看完了！',
      },
      {
        id: 'r202',
        author: '夜貓子書蟲',
        rating: 4,
        date: '2026-11-10',
        isSpoiler: true,
        content: '【關鍵劇情雷】結局在雅典娜墓園的對質戲張力十足！原來一直私訊威脅主角、甚至假扮雅典娜幽靈帳號的人竟然是坎蒂絲，她利用主角的多疑心理一步步逼她自爆抄襲真相，最後反轉非常諷刺！',
      },
      {
        id: 'r203',
        author: '文青咖啡館',
        rating: 5,
        date: '2026-11-18',
        isSpoiler: false,
        content: '對當代網路 Cancel Culture（取消文化）與出版行銷操作的描寫精準到令人發毛，讀完會重新思考社群輿論的真偽。',
      },
    ],
  },
  {
    id: 'b3',
    title: '張忠謀自傳：下冊（1964－2018）',
    author: '張忠謀',
    publisher: '天下文化',
    category: '商業理財',
    featured: true,
    coverGradient: 'linear-gradient(135deg, #1e293b, #09090b)',
    coverAccent: 'MORRIS CHANG',
    description:
      '親筆撰寫歷經德州儀器高階主管、工研院院長到創辦台積電的波瀾壯闊歷程。深入剖析晶圓代工商業模式誕生、與全球科技巨頭談判內幕，以及企業治理的關鍵決策思維。',
    stores: [
      { key: 'books', url: 'https://search.books.com.tw/search/query/key/%E5%BC%B5%E5%BF%A0%E8%AC%80%E8%87%AA%E5%82%B3/cat/all' },
      { key: 'eslite', url: 'https://www.eslite.com/Search?keyword=%E5%BC%B5%E5%BF%A0%E8%AC%80%E8%87%AA%E5%82%B3' },
      { key: 'kingstone', url: 'https://www.kingstone.com.tw/search/key/%E5%BC%B5%E5%BF%A0%E8%AC%80%E8%87%AA%E5%82%B3' },
    ],
    reviews: [
      {
        id: 'r301',
        author: '半導體觀察員',
        rating: 5,
        date: '2026-11-05',
        isSpoiler: false,
        content: '含金量極高！特別是創辦台積電初期如何說服飛利浦投資、以及定價策略與客戶信任建立的章節，對商業模式分析很有啟發。',
      },
      {
        id: 'r302',
        author: '財經書櫃',
        rating: 5,
        date: '2026-11-18',
        isSpoiler: false,
        content: '文字冷靜克制卻充滿力量，即使非理工背景也能看懂產業競爭的核心邏輯，非常值得收藏紙本精裝版。',
      },
    ],
  },
  {
    id: 'b4',
    title: '晶片戰爭：矽時代的新賽局，解析地緣政治下全球最關鍵科技的創新、商業模式與台灣的未來',
    author: '克里斯．米勒 (Chris Miller)',
    publisher: '天下雜誌',
    category: '科技趨勢',
    featured: false,
    coverGradient: 'linear-gradient(135deg, #1e3a8a, #1e1b4b)',
    coverAccent: 'CHIP WAR',
    description:
      '從二戰後的電晶體發明一路講到當代極紫外光微影機（EUV）與AI算力競賽，用說故事的筆法解析半導體供應鏈如何成為現代經濟與國際政治的核心命脈。',
    stores: [
      { key: 'books', url: 'https://search.books.com.tw/search/query/key/%E6%99%B6%E7%89%87%E6%88%B0%E7%88%AD/cat/all' },
      { key: 'readmoo', url: 'https://readmoo.com/search/keyword?q=%E6%99%B6%E7%89%87%E6%88%B0%E7%88%AD' },
    ],
    reviews: [
      {
        id: 'r401',
        author: '科技新聞控',
        rating: 5,
        date: '2026-09-20',
        isSpoiler: false,
        content: '把艱澀的製程演進寫得像諜報小說一樣精彩，強烈建議搭配張忠謀自傳一起對照閱讀，視野會非常立體！',
      },
      {
        id: 'r402',
        author: '投資入門新手',
        rating: 4,
        date: '2026-10-11',
        isSpoiler: false,
        content: '幫助我快速搞懂上游EDA軟體、設備商ASML到晶圓代工的產業分工位置，看財經新聞時不再一知半解。',
      },
    ],
  },
  {
    id: 'b5',
    title: '解憂雜貨店（十週年紀念版）',
    author: '東野圭吾',
    publisher: '皇冠文化',
    category: '文學小說',
    featured: false,
    coverGradient: 'linear-gradient(135deg, #b45309, #1c1917)',
    coverAccent: 'NAMIYA',
    description:
      '僻靜街道旁的一家雜貨店，只要寫下煩惱投進捲門投信口，隔天就會在店後的牛奶箱裡得到回答。跨越三十年的時空信件，串起五段看似無關卻緊密相連的人生。',
    stores: [
      { key: 'books', url: 'https://search.books.com.tw/search/query/key/%E8%A7%A3%E6%86%82%E9%9B%9C%E8%B2%A8%E5%BA%97/cat/all' },
      { key: 'eslite', url: 'https://www.eslite.com/Search?keyword=%E8%A7%A3%E6%86%82%E9%9B%9C%E8%B2%A8%E5%BA%97' },
      { key: 'kingstone', url: 'https://www.kingstone.com.tw/search/key/%E8%A7%A3%E6%86%82%E9%9B%9C%E8%B2%A8%E5%BA%97' },
    ],
    reviews: [
      {
        id: 'r501',
        author: '暖心故事集',
        rating: 5,
        date: '2026-10-03',
        isSpoiler: false,
        content: '東野圭吾最溫柔的作品，沒有血腥兇案卻保有嚴密的伏筆回收，每次重讀都會被最後一章感動到眼眶泛淚。',
      },
      {
        id: 'r502',
        author: '伏筆收集狂',
        rating: 5,
        date: '2026-11-15',
        isSpoiler: true,
        content: '【關鍵劇情雷】原來三個小偷誤闖的雜貨店，所有寄信人（魚店音樂人、迷途汪汪等）竟然都與「丸光園孤兒院」有關！最後浪矢爺爺回覆給空白信紙的那段話簡直神來一筆，把整本書的主題昇華到最高點。',
      },
    ],
  },
  {
    id: 'b6',
    title: '致富心態：關於財富、貪婪與幸福的20堂理財課',
    author: '摩根．豪瑟 (Morgan Housel)',
    publisher: '天下文化',
    category: '商業理財',
    featured: false,
    coverGradient: 'linear-gradient(135deg, #115e59, #022c22)',
    coverAccent: 'PSYCHOLOGY OF MONEY',
    description:
      '理財成功與否，不在於你有多聰明，而在於你的行為與心態。透過20個短篇故事，探討複利效應、長尾風險、知足常樂與財務自由的真正意義。',
    stores: [
      { key: 'books', url: 'https://search.books.com.tw/search/query/key/%E8%87%B4%E5%AF%8C%E5%BF%83%E6%85%8B/cat/all' },
      { key: 'eslite', url: 'https://www.eslite.com/Search?keyword=%E8%87%B4%E5%AF%8C%E5%BF%83%E6%85%8B' },
      { key: 'readmoo', url: 'https://readmoo.com/search/keyword?q=%E8%87%B4%E5%AF%8C%E5%BF%83%E6%85%8B' },
    ],
    reviews: [
      {
        id: 'r601',
        author: 'ETF長期投資人',
        rating: 5,
        date: '2026-11-01',
        isSpoiler: false,
        content: '沒有艱深的財務公式，卻點破了多數人在市場波動中追高殺低的人性盲點。章節短小精悍，非常適合手機通勤族閱讀。',
      },
      {
        id: 'r602',
        author: '存股小資族',
        rating: 5,
        date: '2026-11-14',
        isSpoiler: false,
        content: '「財富是你看不見的那些資產」這章直接打醒我，減少無謂的消費攀比後，每個月能投入定期定額的資金變多了。',
      },
    ],
  },
  {
    id: 'b7',
    title: '逆思維：華頓商學院最具影響力的教授，突破人生盲點的全局思考',
    author: '亞當．格蘭特 (Adam Grant)',
    publisher: '平安文化',
    category: '心理勵志',
    featured: false,
    coverGradient: 'linear-gradient(135deg, #ea580c, #991b1b)',
    coverAccent: 'THINK AGAIN',
    description:
      '我們總習慣為自己的舊觀點辯護，卻忘了重新檢視假設。本書教你如何像科學家一樣思考，擁抱「不知道」的喜悅，在快速變動的世界中保持認知彈性。',
    stores: [
      { key: 'books', url: 'https://search.books.com.tw/search/query/key/%E9%80%86%E6%80%9D%E7%B6%AD/cat/all' },
      { key: 'eslite', url: 'https://www.eslite.com/Search?keyword=%E9%80%86%E6%80%9D%E7%B6%AD' },
      { key: 'readmoo', url: 'https://readmoo.com/search/keyword?q=%E9%80%86%E6%80%9D%E7%B6%AD' },
    ],
    reviews: [
      {
        id: 'r701',
        author: '職場溝通師',
        rating: 5,
        date: '2026-10-18',
        isSpoiler: false,
        content: '開會討論專案遇到意見分歧時特別受用！書中提到用「好奇心提問」取代「直接反駁」，讓團隊討論氛圍好很多。',
      },
    ],
  },
  {
    id: 'b8',
    title: '底層邏輯：看清這個世界的底牌',
    author: '劉潤',
    publisher: '時報出版',
    category: '商業理財',
    featured: false,
    coverGradient: 'linear-gradient(135deg, #7f1d1d, #0a0a0a)',
    coverAccent: 'UNDERLYING LOGIC',
    description:
      '只有不同之中的相同之處、變化背後的不變之處，才是底層邏輯。從是非對錯、思考問題、個體進化到理解他人，建立一套看透商業與人際本質的思維模型。',
    stores: [
      { key: 'books', url: 'https://search.books.com.tw/search/query/key/%E5%BA%95%E5%B1%A4%E9%82%8F%E8%BC%AF/cat/all' },
      { key: 'eslite', url: 'https://www.eslite.com/Search?keyword=%E5%BA%95%E5%B1%A4%E9%82%8F%E8%BC%AF' },
      { key: 'kingstone', url: 'https://www.kingstone.com.tw/search/key/%E5%BA%95%E5%B1%A4%E9%82%8F%E8%BC%AF' },
    ],
    reviews: [
      {
        id: 'r801',
        author: '商業分析筆記',
        rating: 5,
        date: '2026-11-04',
        isSpoiler: false,
        content: '章節架構非常清晰，特別喜歡「法學家、經濟學家、商人」看同一個問題的三種視角切入，非常適合做商業個案分析時參考。',
      },
    ],
  },
  {
    id: 'b9',
    title: '三體',
    author: '劉慈欣',
    publisher: '貓頭鷹',
    category: '文學小說',
    featured: false,
    coverGradient: 'linear-gradient(135deg, #1e1b4b, #0f172a)',
    coverAccent: 'THREE-BODY',
    description:
      '文化大革命期間的一次秘密天文發射，意外向四光年外的三體文明暴露了地球座標。面對科技鎖死與外星艦隊入侵危機，人類文明展開跨越數個世紀的生存博弈。',
    stores: [
      { key: 'books', url: 'https://search.books.com.tw/search/query/key/%E4%B8%89%E9%AB%94/cat/all' },
      { key: 'eslite', url: 'https://www.eslite.com/Search?keyword=%E4%B8%89%E9%AB%94' },
      { key: 'readmoo', url: 'https://readmoo.com/search/keyword?q=%E4%B8%89%E9%AB%94' },
    ],
    reviews: [
      {
        id: 'r901',
        author: '硬科幻迷',
        rating: 5,
        date: '2026-09-29',
        isSpoiler: false,
        content: '想像力宏大到令人震撼！「智子」封鎖基礎物理的設定非常絕妙，一旦進入三體遊戲的世界觀就完全停不下來。',
      },
      {
        id: 'r902',
        author: '星際觀察者',
        rating: 5,
        date: '2026-11-19',
        isSpoiler: true,
        content: '【關鍵劇情雷】原來葉文潔在紅岸基地收到三體監聽員「不要回答！」的警告後，因為對人性徹底失望而再次按下發射鍵，親手引來了三體艦隊，這個動機鋪陳得既悲涼又震撼！',
      },
    ],
  },
  {
    id: 'b10',
    title: 'AI 2041：預見10個未來新世界',
    author: '李開復、陳楸帆',
    publisher: '天下文化',
    category: '科技趨勢',
    featured: false,
    coverGradient: 'linear-gradient(135deg, #155e75, #172554)',
    coverAccent: 'AI 2041',
    description:
      '結合AI科學家的技術解析與科幻小說家的想像力，透過十個發生在世界各地的近未來故事，探討深度學習、生成式AI、自動駕駛與隱私演算法對人類生活的深遠影響。',
    stores: [
      { key: 'books', url: 'https://search.books.com.tw/search/query/key/AI+2041/cat/all' },
      { key: 'eslite', url: 'https://www.eslite.com/Search?keyword=AI%202041' },
      { key: 'readmoo', url: 'https://readmoo.com/search/keyword?q=AI%202041' },
    ],
    reviews: [
      {
        id: 'r1001',
        author: '資管專題組長',
        rating: 4,
        date: '2026-10-22',
        isSpoiler: false,
        content: '「一篇故事＋一篇科技解說」的編排超好讀！既能享受小說情節，又能順便搞懂深度偽造（Deepfake）與推薦演算法的背後原理。',
      },
    ],
  },
  {
    id: 'b11',
    title: '被討厭的勇氣：自我啟發之父「阿德勒」的教導',
    author: '岸見一郎、古賀史健',
    publisher: '究竟',
    category: '心理勵志',
    featured: false,
    coverGradient: 'linear-gradient(135deg, #0369a1, #312e81)',
    coverAccent: 'COURAGE TO BE DISLIKED',
    description:
      '透過哲學家與年輕人的一夜對話，深入淺出闡述阿德勒心理學的核心：「課題分離」與「一切煩惱都來自於人際關係」，帶你擺脫他人期待、活出當下的自由。',
    stores: [
      { key: 'books', url: 'https://search.books.com.tw/search/query/key/%E8%A2%AB%E8%A8%8E%E5%8E%AD%E7%9A%84%E5%8B%87%E6%B0%A3/cat/all' },
      { key: 'eslite', url: 'https://www.eslite.com/Search?keyword=%E8%A2%AB%E8%A8%8E%E5%8E%AD%E7%9A%84%E5%8B%87%E6%B0%A3' },
      { key: 'kingstone', url: 'https://www.kingstone.com.tw/search/key/%E8%A2%AB%E8%A8%8E%E5%8E%AD%E7%9A%84%E5%8B%87%E6%B0%A3' },
    ],
    reviews: [
      {
        id: 'r1101',
        author: '深夜哲學家',
        rating: 5,
        date: '2026-10-08',
        isSpoiler: false,
        content: '「課題分離」是這輩子最受用的心理工具！分清楚什麼是自己的課題、什麼是別人的課題後，焦慮感瞬間少了一大半。',
      },
    ],
  },
  {
    id: 'b12',
    title: '持續買進：資料科學家的投資終極解答，存錢及致富的實證方法',
    author: '尼克．馬朱利 (Nick Maggiulli)',
    publisher: '商業周刊',
    category: '商業理財',
    featured: false,
    coverGradient: 'linear-gradient(135deg, #047857, #052e16)',
    coverAccent: 'JUST KEEP BUYING',
    description:
      '用超過百年的歷史股市數據回答投資人最糾結的問題：該定期定額還是單筆投入？逢低買進真的比較賺嗎？用客觀統計證據建立穩健的資產累積策略。',
    stores: [
      { key: 'books', url: 'https://search.books.com.tw/search/query/key/%E6%8C%81%E7%BA%8C%E8%B2%B7%E9%80%B2/cat/all' },
      { key: 'eslite', url: 'https://www.eslite.com/Search?keyword=%E6%8C%81%E7%BA%8C%E8%B2%B7%E9%80%B2' },
      { key: 'readmoo', url: 'https://readmoo.com/search/keyword?q=%E6%8C%81%E7%BA%8C%E8%B2%B7%E9%80%B2' },
    ],
    reviews: [
      {
        id: 'r1201',
        author: '量化回測練習生',
        rating: 5,
        date: '2026-11-16',
        isSpoiler: false,
        content: '直接用歷史回測數據打臉「等大跌再抄底」的迷思！對於剛開始存 ETF 的新手來說是一本定心丸。',
      },
    ],
  },
  {
    id: 'b13',
    title: '嫌疑犯X的獻身',
    author: '東野圭吾',
    publisher: '獨步文化',
    category: '文學小說',
    featured: false,
    coverGradient: 'linear-gradient(135deg, #27272a, #0c0a09)',
    coverAccent: 'DEVOTION OF SUSPECT X',
    description:
      '百年一遇的數學天才石神，為了替心愛的鄰居母女掩蓋失手殺人的罪行，設下了一個連物理學家湯川學都幾乎無法破解的完美不在場證明盲點。',
    stores: [
      { key: 'books', url: 'https://search.books.com.tw/search/query/key/%E5%AB%8C%E7%96%91%E7%8A%AFX%E7%9A%84%E7%8D%BB%E8%BA%AB/cat/all' },
      { key: 'eslite', url: 'https://www.eslite.com/Search?keyword=%E5%AB%8C%E7%96%91%E7%8A%AFX%E7%9A%84%E7%8D%BB%E8%BA%AB' },
      { key: 'kingstone', url: 'https://www.kingstone.com.tw/search/key/%E5%AB%8C%E7%96%91%E7%8A%AFX%E7%9A%84%E7%8D%BB%E8%BA%AB' },
    ],
    reviews: [
      {
        id: 'r1301',
        author: '推理小說控',
        rating: 5,
        date: '2026-10-25',
        isSpoiler: false,
        content: '東野圭吾巔峰之作！明明開頭就告訴你兇手是誰，但邏輯盲點的設計精妙絕倫，看到最後一頁真的會起雞皮疙瘩。',
      },
      {
        id: 'r1302',
        author: '愛哭的讀者',
        rating: 5,
        date: '2026-11-20',
        isSpoiler: true,
        content: '【關鍵劇情雷】石神竟然用殺害另一名遊民來製造錯誤的死亡時間推論，甚至不惜自己頂罪讓靖子獲得徹底自由，最後靖子自首時石神崩潰嘶吼那幕太讓人心碎了！',
      },
    ],
  },
  {
    id: 'b14',
    title: '人類大歷史：從野獸到扮演上帝',
    author: '哈拉瑞 (Yuval Noah Harari)',
    publisher: '天下文化',
    category: '科技趨勢',
    featured: false,
    coverGradient: 'linear-gradient(135deg, #92400e, #450a0a)',
    coverAccent: 'SAPIENS',
    description:
      '從十萬年前地球上至少有六種人類物種講起，剖析「認知革命、農業革命、科學革命」如何讓智人憑藉虛構故事與大規模合作能力統治世界。',
    stores: [
      { key: 'books', url: 'https://search.books.com.tw/search/query/key/%E4%BA%BA%E9%A1%9E%E5%A4%A7%E6%AD%B7%E5%8F%B2/cat/all' },
      { key: 'eslite', url: 'https://www.eslite.com/Search?keyword=%E4%BA%BA%E9%A1%9E%E5%A4%A7%E6%AD%B7%E5%8F%B2' },
      { key: 'readmoo', url: 'https://readmoo.com/search/keyword?q=%E4%BA%BA%E9%A1%9E%E5%A4%A7%E6%AD%B7%E5%8F%B2' },
    ],
    reviews: [
      {
        id: 'r1401',
        author: '跨領域閱讀者',
        rating: 5,
        date: '2026-09-15',
        isSpoiler: false,
        content: '徹底顛覆對貨幣、公司、國家的看法，原來這些都是人類集體想像出來的「互為主體」故事，視角非常宏觀。',
      },
    ],
  },
  {
    id: 'b15',
    title: '蛤蟆先生去看心理師',
    author: '羅伯特．狄保德 (Robert de Board)',
    publisher: '三采文化',
    category: '心理勵志',
    featured: false,
    coverGradient: 'linear-gradient(135deg, #4d7c0f, #064e3b)',
    coverAccent: 'COUNSELLING FOR TOADS',
    description:
      '借用《柳林風聲》的經典動物角色，透過蛤蟆先生十次心理諮商的對話過程，生動呈現「兒童自我狀態、父母自我狀態、成人自我狀態」與情緒覺察的療癒旅程。',
    stores: [
      { key: 'books', url: 'https://search.books.com.tw/search/query/key/%E8%9B%A4%E8%9F%86%E5%85%88%E7%94%9F%E5%8E%BB%E7%9C%8B%E5%BF%83%E7%90%86%E5%B8%AB/cat/all' },
      { key: 'eslite', url: 'https://www.eslite.com/Search?keyword=%E8%9B%A4%E8%9F%86%E5%85%88%E7%94%9F%E5%8E%BB%E7%9C%8B%E5%BF%83%E7%90%86%E5%B8%AB' },
      { key: 'kingstone', url: 'https://www.kingstone.com.tw/search/key/%E8%9B%A4%E8%9F%86%E5%85%88%E7%94%9F%E5%8E%BB%E7%9C%8B%E5%BF%83%E7%90%86%E5%B8%AB' },
    ],
    reviews: [
      {
        id: 'r1501',
        author: '週末療癒時光',
        rating: 5,
        date: '2026-11-08',
        isSpoiler: false,
        content: '像讀童話故事一樣輕鬆，卻在不知不覺中看懂自己平時的情緒反應模式，非常適合壓力大時花一個下午靜靜讀完。',
      },
    ],
  },
  {
    id: 'b16',
    title: '從0到1：打開世界運作的未知秘密，在意想不到之處發現價值',
    author: '彼得．提爾 (Peter Thiel)',
    publisher: '天下雜誌',
    category: '商業理財',
    featured: false,
    coverGradient: 'linear-gradient(135deg, #1e40af, #020617)',
    coverAccent: 'ZERO TO ONE',
    description:
      'PayPal 共同創辦人親授創業與創新哲學：複製現有模式只是從 1 到 n 的水平擴張，真正的創新是創造獨一無二的價值，實現從 0 到 1 的垂直突破。',
    stores: [
      { key: 'books', url: 'https://search.books.com.tw/search/query/key/%E5%BE%9E0%E5%88%B01/cat/all' },
      { key: 'eslite', url: 'https://www.eslite.com/Search?keyword=%E5%BE%9E0%E5%88%B01' },
      { key: 'readmoo', url: 'https://readmoo.com/search/keyword?q=%E5%BE%9E0%E5%88%B01' },
    ],
    reviews: [
      {
        id: 'r1601',
        author: '創新創業社',
        rating: 4,
        date: '2026-10-30',
        isSpoiler: false,
        content: '做創業企劃書或比賽簡報前必讀！「有什麼重要事實是很少人同意你的？」這個問題很值得反覆思考。',
      },
    ],
  },
  {
    id: 'b17',
    title: '沙丘 (Dune)',
    author: '法蘭克．赫伯特 (Frank Herbert)',
    publisher: '大家出版',
    category: '文學小說',
    featured: false,
    coverGradient: 'linear-gradient(135deg, #a16207, #451a03)',
    coverAccent: 'DUNE',
    description:
      '在宇宙最珍貴資源「香料」的唯一產地厄拉科斯沙漠行星上，少年保羅．亞崔迪經歷家族背叛、沙漠求生與預知覺醒，踏上改變全宇宙命運的史詩征途。',
    stores: [
      { key: 'books', url: 'https://search.books.com.tw/search/query/key/%E6%B2%99%E4%B8%98/cat/all' },
      { key: 'eslite', url: 'https://www.eslite.com/Search?keyword=%E6%B2%99%E4%B8%98' },
      { key: 'readmoo', url: 'https://readmoo.com/search/keyword?q=%E6%B2%99%E4%B8%98' },
    ],
    reviews: [
      {
        id: 'r1701',
        author: '史詩科幻迷',
        rating: 5,
        date: '2026-11-11',
        isSpoiler: false,
        content: '生態學、宗教、政治權謀建構得無比細膩，看完電影再回頭補原著小說，更能體會角色內心的掙扎與伏筆。',
      },
    ],
  },
  {
    id: 'b18',
    title: '共創時代：與AI協作的未來工作術',
    author: '伊森．莫利克 (Ethan Mollick)',
    publisher: '天下文化',
    category: '科技趨勢',
    featured: false,
    coverGradient: 'linear-gradient(135deg, #5b21b6, #1e1b4b)',
    coverAccent: 'CO-INTELLIGENCE',
    description:
      '華頓商學院教授親身實測生成式 AI 在教學、寫作、程式開發與商業決策中的應用，提出「永遠邀請 AI 上桌」等四大原則，教你把 AI 變成最強工作副駕。',
    stores: [
      { key: 'books', url: 'https://search.books.com.tw/search/query/key/%E5%85%B1%E5%89%B5%E6%99%82%E4%BB%A3/cat/all' },
      { key: 'eslite', url: 'https://www.eslite.com/Search?keyword=%E5%85%B1%E5%89%B5%E6%99%82%E4%BB%A3' },
      { key: 'readmoo', url: 'https://readmoo.com/search/keyword?q=%E5%85%B1%E5%89%B5%E6%99%82%E4%BB%A3' },
    ],
    reviews: [
      {
        id: 'r1801',
        author: 'AI工具玩家',
        rating: 5,
        date: '2026-11-25',
        isSpoiler: false,
        content: '沒有艱深演算法數學，全是立即可用的提示詞心法與人機協作案例，非常貼近這兩年的工作與學習現場。',
      },
    ],
  },
  {
    id: 'b19',
    title: '刻意練習：原創者全面解析，比天賦更關鍵的學習法',
    author: '安德斯．艾瑞克森 (Anders Ericsson)',
    publisher: '方智出版社',
    category: '心理勵志',
    featured: false,
    coverGradient: 'linear-gradient(135deg, #0f766e, #083344)',
    coverAccent: 'PEAK',
    description:
      '打破「一萬小時定律」迷思，揭示頂尖小提琴家、棋士與運動員真正進步的秘密：明確目標、高度專注、即時回饋，以及不斷跨出舒適圈建立心智表徵。',
    stores: [
      { key: 'books', url: 'https://search.books.com.tw/search/query/key/%E5%88%BB%E6%84%8F%E7%B7%B4%E7%BF%92/cat/all' },
      { key: 'eslite', url: 'https://www.eslite.com/Search?keyword=%E5%88%BB%E6%84%8F%E7%B7%B4%E7%BF%92' },
      { key: 'kingstone', url: 'https://www.kingstone.com.tw/search/key/%E5%88%BB%E6%84%8F%E7%B7%B4%E7%BF%92' },
    ],
    reviews: [
      {
        id: 'r1901',
        author: '自學衝刺中',
        rating: 5,
        date: '2026-10-12',
        isSpoiler: false,
        content: '讀完才發現以前只是「重複做已經會的事」，難怪沒進步。把拆解子目標與找回饋的方法用在練英文和寫程式非常有效！',
      },
    ],
  },
  {
    id: 'b20',
    title: '納瓦爾寶典：從白手起家到財務自由，矽谷傳奇創投家的投資哲學與人生智慧',
    author: '艾瑞克．喬根森 (Eric Jorgenson)',
    publisher: '天下文化',
    category: '商業理財',
    featured: false,
    coverGradient: 'linear-gradient(135deg, #292524, #0a0a0a)',
    coverAccent: 'ALMANACK OF NAVAL',
    description:
      '彙整矽谷天使投資人納瓦爾十年來的深度訪談與推文精華，探討如何利用「程式碼與媒體」等無邊際成本槓桿累積財富，以及如何透過內在平靜獲得真正的幸福。',
    stores: [
      { key: 'books', url: 'https://search.books.com.tw/search/query/key/%E7%B4%8D%E7%93%A6%E7%88%BE%E5%AF%B6%E5%85%B8/cat/all' },
      { key: 'eslite', url: 'https://www.eslite.com/Search?keyword=%E7%B4%8D%E7%93%A6%E7%88%BE%E5%AF%B6%E5%85%B8' },
      { key: 'readmoo', url: 'https://readmoo.com/search/keyword?q=%E7%B4%8D%E7%93%A6%E7%88%BE%E5%AF%B6%E5%85%B8' },
    ],
    reviews: [
      {
        id: 'r2001',
        author: '數位槓桿思考者',
        rating: 5,
        date: '2026-11-28',
        isSpoiler: false,
        content: '金句密度超高的一本書！「追求財富，而不是金錢或地位」這段對年輕人職涯選擇很有啟發，值得放在床頭反覆翻閱。',
      },
    ],
  },
  ...EXTRA_BOOKS_SEED.map((item, idx) => {
    const num = idx + 21;
    const cat = CATEGORIES[idx % CATEGORIES.length];
    const encodedKw = encodeURIComponent(item.title.split('：')[0]);
    return {
      id: `b${num}`,
      title: item.title,
      author: item.author,
      publisher: item.publisher,
      category: cat,
      featured: false,
      coverGradient: GRADIENTS[idx % GRADIENTS.length],
      coverAccent: item.accent,
      description: item.desc,
      stores: [
        { key: 'books', url: `https://search.books.com.tw/search/query/key/${encodedKw}/cat/all` },
        { key: 'eslite', url: `https://www.eslite.com/Search?keyword=${encodedKw}` },
        { key: 'kingstone', url: `https://www.kingstone.com.tw/search/key/${encodedKw}` },
        { key: 'readmoo', url: `https://readmoo.com/search/keyword?q=${encodedKw}` },
      ],
      reviews: [
        {
          id: `r${num}01`,
          author: `書友#${num}`,
          rating: num % 5 === 0 ? 4 : 5,
          date: '2026-12-01',
          isSpoiler: false,
          content: `《${item.title.split('：')[0]}》架構清楚、重點鮮明，很適合作為${cat}領域的延伸閱讀與筆記整理。`,
        },
      ],
    };
  }),
];

// ==================== 2. 狀態管理 (LocalStorage 持久化) ====================
const BOOKS_PER_PAGE = 10;

function loadUserFromStorage() {
  try {
    const saved = localStorage.getItem('bookseek_user_v1');
    return saved ? JSON.parse(saved) : null;
  } catch (e) {
    return null;
  }
}

let currentUser = loadUserFromStorage();
let booksData = loadBooksFromStorage();
let wishlistIds = loadWishlistFromStorage();
let currentView = 'home';
let previousView = 'search';
let activeBookId = 'b1';
let selectedCategory = '全部';
let currentPageNum = 1;
let flippedReviewIds = new Set();
let pendingWishlistBookId = null; // 記錄未登入時點擊收藏的書籍 ID，登入後自動補收藏

function loadBooksFromStorage() {
  let list = null;
  try {
    const saved = localStorage.getItem('bookseek_books_v6');
    if (saved) list = JSON.parse(saved);
  } catch (e) {}
  if (!list) list = JSON.parse(JSON.stringify(INITIAL_BOOKS));

  // 自動為每本書補上對應的封面圖片路徑
  list.forEach((book) => {
    if (!book.coverImage && COVER_IMAGES[book.id]) {
      book.coverImage = COVER_IMAGES[book.id];
    }
  });
  return list;
}

function saveBooksToStorage() {
  try {
    localStorage.setItem('bookseek_books_v6', JSON.stringify(booksData));
  } catch (e) {}
}

function getWishlistStorageKey() {
  if (!currentUser || !currentUser.email) return null;
  return `bookseek_wishlist_v6_${currentUser.email.toLowerCase()}`;
}

function loadWishlistFromStorage() {
  const key = getWishlistStorageKey();
  if (!key) return [];
  try {
    const saved = localStorage.getItem(key);
    if (saved) return JSON.parse(saved);
  } catch (e) {}
  return [];
}

function saveWishlistToStorage() {
  const key = getWishlistStorageKey();
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify(wishlistIds));
  } catch (e) {}
}

// ==================== 3. 工具函式 ====================
function getStoreSearchUrl(storeKey, bookTitle) {
  const cleanTitle = (bookTitle || '').split('：')[0].split('(')[0].trim();
  const encoded = encodeURIComponent(cleanTitle);
  switch (storeKey) {
    case 'books':
      return `https://search.books.com.tw/search/query/key/${encoded}/cat/all`;
    case 'eslite':
      return `https://www.eslite.com/Search?keyword=${encoded}`;
    case 'kingstone':
      return `https://www.kingstone.com.tw/search/key/${encoded}`;
    case 'readmoo':
      return `https://readmoo.com/search/keyword?q=${encoded}`;
    default:
      return '#';
  }
}

// 同時支援 'grad-emerald-teal' 類別與 'linear-gradient(...)' 行內樣式
function getCoverStyleAndClass(coverGradient) {
  if (coverGradient && coverGradient.startsWith('linear-gradient')) {
    return { cls: '', style: `background: ${coverGradient};` };
  }
  return { cls: coverGradient || 'grad-emerald-teal', style: '' };
}

// 統一產生書籍封面（有圖片時直接呈現乾淨立體書封；無圖片或載入失敗才顯示漸層文字封面）
function renderBookCoverHTML(book, sizeType = 'card') {
  const cover = getCoverStyleAndClass(book.coverGradient);
  const imgSrc = book.coverImage || COVER_IMAGES[book.id] || '';
  const encodedSrc = imgSrc ? encodeURI(imgSrc) : '';

  const boxClassMap = {
    card: 'book-card-cover-sm',
    detail: 'book-detail-cover mx-auto mx-md-0',
    wishlist: 'book-wishlist-cover',
  };
  const extraClass = boxClassMap[sizeType] || 'book-card-cover-sm';

  let fallbackInner = '';
  if (sizeType === 'detail') {
    fallbackInner = `
      <span class="font-mono-code font-monospace text-uppercase opacity-75" style="font-size: 10px; letter-spacing: 0.1em;">${escapeHTML(book.coverAccent)}</span>
      <div>
        <h2 class="font-serif-tc fw-bold fs-6 lh-sm mb-0">${escapeHTML(book.title.split('：')[0])}</h2>
        <p class="opacity-75 mt-1 mb-0" style="font-size: 11px;">${escapeHTML(book.author.split(' (')[0])}</p>
      </div>
    `;
  } else if (sizeType === 'wishlist') {
    fallbackInner = `
      <span class="font-mono-code font-monospace opacity-75 text-truncate" style="font-size: 8px;">${escapeHTML(book.coverAccent)}</span>
      <span class="font-serif-tc fw-bold lh-sm line-clamp-2" style="font-size: 11px;">${escapeHTML(book.title.split('：')[0])}</span>
    `;
  } else {
    fallbackInner = `
      <span class="font-mono-code font-monospace text-uppercase opacity-75 lh-sm" style="font-size: 9px; letter-spacing: 0.08em;">${escapeHTML(book.coverAccent)}</span>
      <span class="font-serif-tc fw-bold small lh-sm line-clamp-3">${escapeHTML(book.title.split('：')[0])}</span>
    `;
  }

  if (encodedSrc) {
    return `
      <div class="${extraClass} book-cover-img-wrap d-flex align-items-center justify-content-center flex-shrink-0 position-relative p-0">
        <img
          src="${encodedSrc}"
          alt="${escapeHTML(book.title)}"
          loading="lazy"
          onerror="this.classList.add('d-none'); this.nextElementSibling.classList.remove('d-none');"
          class="book-cover-3d-img"
        />
        <div class="d-none w-100 h-100 ${cover.cls} text-white book-cover-shadow rounded-3 d-flex flex-column justify-content-between ${sizeType === 'detail' ? 'p-3' : 'p-2'}" style="${cover.style}">
          ${fallbackInner}
        </div>
      </div>
    `;
  }

  return `
    <div class="${extraClass} ${cover.cls} text-white d-flex flex-column justify-content-between flex-shrink-0 book-cover-shadow" style="${cover.style}">
      ${fallbackInner}
    </div>
  `;
}

function getAverageRating(book) {
  if (!book.reviews || book.reviews.length === 0) return '0.0';
  const sum = book.reviews.reduce((acc, r) => acc + Number(r.rating), 0);
  return (sum / book.reviews.length).toFixed(1);
}

function renderStarsHTML(ratingNum) {
  const rounded = Math.round(Number(ratingNum));
  let html = '';
  for (let i = 1; i <= 5; i++) {
    html += `<span class="${i <= rounded ? 'text-amber-400 text-warning' : 'text-secondary opacity-50'}">★</span>`;
  }
  return html;
}

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(message, icon = '✓') {
  const toast = document.getElementById('toast');
  const inner = document.getElementById('toast-inner');
  if (!toast || !inner) return;
  inner.innerHTML = `<span class="text-emerald-400 fw-bold">${icon}</span><span>${escapeHTML(message)}</span>`;
  toast.classList.remove('opacity-0');
  toast.classList.add('opacity-100');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => {
    toast.classList.remove('opacity-100');
    toast.classList.add('opacity-0');
  }, 2400);
}

function updateWishlistBadges() {
  const deskBadge = document.getElementById('desktop-wishlist-badge');
  const mobBadge = document.getElementById('mobile-wishlist-badge');
  const totalStat = document.getElementById('wishlist-total-count');

  if (!currentUser) {
    if (deskBadge) deskBadge.textContent = '0';
    if (totalStat) totalStat.textContent = '0';
    if (mobBadge) {
      mobBadge.textContent = '0';
      mobBadge.classList.add('d-none');
    }
    return;
  }

  const count = wishlistIds.length;
  if (deskBadge) deskBadge.textContent = count;
  if (totalStat) totalStat.textContent = count;
  if (mobBadge) {
    mobBadge.textContent = count;
    mobBadge.classList.toggle('d-none', count === 0);
  }
}

// ==================== 4. 頁面導覽路由 (相容單頁 SPA 與多頁 MPA) ====================
function updateNavButtonsStyle() {
  const activePage = document.body.dataset.page || currentView || 'home';
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    const isActive = btn.dataset.nav === activePage || (activePage === 'detail' && btn.dataset.nav === 'search');
    btn.classList.toggle('active-nav', isActive);
  });

  document.querySelectorAll('.mob-nav-btn').forEach((btn) => {
    const isActive = btn.dataset.mobNav === activePage || (activePage === 'detail' && btn.dataset.mobNav === 'search');
    btn.classList.toggle('text-forest', isActive && !isNightMode);
    btn.classList.toggle('text-emerald-400', isActive && isNightMode);
    btn.classList.toggle('fw-bold', isActive);
    btn.classList.toggle('text-muted-custom', !isActive);
  });
}

const MPA_PAGE_MAP = {
  home: 'index.html',
  search: 'search.html',
  map: 'map.html',
  detail: 'detail.html',
  review: 'review.html',
  wishlist: 'wishlist.html',
};

function navigateTo(viewName, focusSearch = false) {
  const targetSection = document.getElementById(`view-${viewName}`);
  if (!targetSection && MPA_PAGE_MAP[viewName]) {
    if (viewName === 'search') {
      const params = new URLSearchParams();
      if (focusSearch) params.set('focus', '1');
      const kw = document.getElementById('hero-search-input')?.value?.trim();
      if (kw) params.set('q', kw);
      const qStr = params.toString();
      window.location.href = qStr ? `${MPA_PAGE_MAP[viewName]}?${qStr}` : MPA_PAGE_MAP[viewName];
      return;
    }
    window.location.href = MPA_PAGE_MAP[viewName];
    return;
  }

  if (viewName !== 'detail') {
    previousView = viewName;
  }
  currentView = viewName;

  document.querySelectorAll('.view-section').forEach((sec) => {
    sec.classList.add('d-none');
  });
  if (targetSection) {
    targetSection.classList.remove('d-none');
  }

  updateNavButtonsStyle();

  if (viewName === 'home') renderHome();
  if (viewName === 'search') {
    renderCatalog(true);
    if (focusSearch) {
      setTimeout(() => document.getElementById('catalog-search-input')?.focus(), 80);
    }
  }
  if (viewName === 'detail') renderDetail(activeBookId);
  if (viewName === 'review') initReviewPage();
  if (viewName === 'wishlist') renderWishlist();
  if (viewName === 'map') initBookstoreMap();

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openBookDetail(bookId) {
  activeBookId = bookId;
  if (document.getElementById('view-detail')) {
    navigateTo('detail');
  } else {
    window.location.href = `detail.html?id=${encodeURIComponent(bookId)}`;
  }
}

function goBackFromDetail() {
  if (document.getElementById(`view-${previousView || 'search'}`)) {
    navigateTo(previousView || 'search');
  } else {
    window.location.href = 'search.html';
  }
}

// ==================== 5. 書籍卡片元件渲染 ====================
function createBookCardHTML(book) {
  const avg = getAverageRating(book);
  const inWishlist = Boolean(currentUser) && wishlistIds.includes(book.id);

  return `
    <div class="col">
      <article class="book-card-item book-card-hover h-100 shadow-sm d-flex flex-column justify-content-between">
        <div onclick="openBookDetail('${book.id}')" class="p-4 d-flex gap-3 flex-grow-1" style="cursor: pointer;">
          ${renderBookCoverHTML(book, 'card')}

          <div class="flex-grow-1 min-w-0 d-flex flex-column justify-content-between">
            <div>
              <div class="d-flex align-items-center gap-1 flex-wrap mb-1">
                <span class="fw-semibold px-2 py-1 rounded bg-paper border border-line text-muted-custom" style="font-size: 11px;">${escapeHTML(book.category)}</span>
              </div>
              <h3 class="book-card-title font-serif-tc fw-bold fs-6 text-ink lh-sm line-clamp-2 mb-0">
                ${escapeHTML(book.title)}
              </h3>
              <p class="small text-muted-custom mt-1 mb-0 text-truncate" style="font-size: 12px;">${escapeHTML(book.author)}</p>
            </div>

            <div class="pt-2 d-flex align-items-center gap-1">
              <span class="text-amber-400 text-warning small">★</span>
              <span class="fw-bold small text-ink">${avg}</span>
              <span class="small text-muted-custom" style="font-size: 12px;">(${book.reviews.length} 則書評)</span>
            </div>
          </div>
        </div>

        <div class="card-footer-seek card-footer px-4 py-3 bg-paper-60 border-top border-line d-flex align-items-center justify-content-between gap-2">
          <button
            type="button"
            onclick="toggleWishlist('${book.id}')"
            class="wishlist-btn btn btn-sm fw-semibold px-3 py-1 rounded-3 border d-flex align-items-center gap-1 ${
              inWishlist
                ? 'is-saved bg-forest-pale border-forest-30 text-forest'
                : 'bg-card border-line text-ink'
            }"
            style="font-size: 12px;"
          >
            <span>${inWishlist ? '✓ 已在待買書單' : '＋ 待買書單'}</span>
          </button>

          <button
            type="button"
            onclick="openBookDetail('${book.id}')"
            class="accent-link btn btn-sm border-0 fw-semibold text-forest px-2 py-1 rounded-3"
            style="font-size: 12px;"
          >
            翻頁看心得與通路 →
          </button>
        </div>
      </article>
    </div>
  `;
}

// ==================== 6. 首頁渲染 ====================
function renderHome() {
  const featGrid = document.getElementById('home-featured-grid');
  const topGrid = document.getElementById('home-toprated-grid');
  if (!featGrid || !topGrid) return;

  const featured = booksData.filter((b) => b.featured);
  const topRated = [...booksData]
    .sort((a, b) => Number(getAverageRating(b)) - Number(getAverageRating(a)))
    .slice(0, 3);

  featGrid.innerHTML = featured.map(createBookCardHTML).join('');
  topGrid.innerHTML = topRated.map(createBookCardHTML).join('');
}

function handleHeroSearch(e) {
  e.preventDefault();
  const kw = document.getElementById('hero-search-input')?.value.trim() || '';
  selectedCategory = '全部';
  currentPageNum = 1;
  if (document.getElementById('view-search')) {
    updateCategoryPills();
    navigateTo('search');
    const catalogInput = document.getElementById('catalog-search-input');
    if (catalogInput) catalogInput.value = kw;
    renderCatalog(true);
  } else {
    window.location.href = kw ? `search.html?q=${encodeURIComponent(kw)}` : 'search.html';
  }
}

function quickKeyword(kw) {
  selectedCategory = '全部';
  currentPageNum = 1;
  if (document.getElementById('view-search')) {
    updateCategoryPills();
    navigateTo('search');
    const catalogInput = document.getElementById('catalog-search-input');
    if (catalogInput) catalogInput.value = kw;
    renderCatalog(true);
  } else {
    window.location.href = `search.html?q=${encodeURIComponent(kw)}`;
  }
}

// ==================== 7. 書籍查詢、分類篩選與每 10 本分頁渲染 ====================
function setCategory(cat) {
  selectedCategory = cat;
  currentPageNum = 1;
  updateCategoryPills();
  renderCatalog(true);
}

function updateCategoryPills() {
  document.querySelectorAll('.cat-pill').forEach((btn) => {
    const isAct = btn.dataset.cat === selectedCategory;
    btn.className = isAct
      ? 'cat-pill active btn btn-sm px-3 py-2 rounded-3 fw-semibold text-nowrap bg-forest text-white border-0'
      : 'cat-pill btn btn-sm px-3 py-2 rounded-3 fw-semibold text-nowrap bg-paper border border-line text-ink';
  });
}

function clearSearchInput() {
  const input = document.getElementById('catalog-search-input');
  if (input) input.value = '';
  currentPageNum = 1;
  renderCatalog(true);
}

function resetCatalogFilters() {
  selectedCategory = '全部';
  currentPageNum = 1;
  updateCategoryPills();
  clearSearchInput();
}

function goToCatalogPage(page) {
  currentPageNum = page;
  renderCatalog(false);
  document.getElementById('catalog-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderPaginationControls(totalItems, totalPages) {
  let navEl = document.getElementById('catalog-pagination');
  const grid = document.getElementById('catalog-grid');
  if (!grid) return;

  if (!navEl) {
    navEl = document.createElement('nav');
    navEl.id = 'catalog-pagination';
    navEl.setAttribute('aria-label', '書籍分頁導覽');
    navEl.className = 'mt-4 d-flex flex-column flex-sm-row align-items-center justify-content-between gap-3';
    grid.insertAdjacentElement('afterend', navEl);
  }

  if (totalItems === 0 || totalPages <= 1) {
    navEl.innerHTML = '';
    navEl.classList.add('d-none');
    return;
  }

  navEl.classList.remove('d-none');
  const startIdx = (currentPageNum - 1) * BOOKS_PER_PAGE + 1;
  const endIdx = Math.min(currentPageNum * BOOKS_PER_PAGE, totalItems);

  let pageButtons = '';
  for (let p = 1; p <= totalPages; p++) {
    const activeClass = p === currentPageNum
      ? 'btn-forest fw-bold'
      : 'bg-card border border-line text-ink';
    pageButtons += `
      <button
        type="button"
        onclick="goToCatalogPage(${p})"
        class="btn btn-sm ${activeClass} rounded-3 px-3 py-1"
      >${p}</button>
    `;
  }

  navEl.innerHTML = `
    <div class="small text-muted-custom">
      顯示第 <strong>${startIdx}</strong> – <strong>${endIdx}</strong> 本，共 <strong>${totalItems}</strong> 本（每頁 ${BOOKS_PER_PAGE} 本）
    </div>
    <div class="d-flex align-items-center gap-1 flex-wrap">
      <button
        type="button"
        onclick="goToCatalogPage(${currentPageNum - 1})"
        class="btn btn-sm bg-card border border-line text-ink rounded-3 px-2 py-1"
        ${currentPageNum <= 1 ? 'disabled' : ''}
      >← 上一頁</button>
      ${pageButtons}
      <button
        type="button"
        onclick="goToCatalogPage(${currentPageNum + 1})"
        class="btn btn-sm bg-card border border-line text-ink rounded-3 px-2 py-1"
        ${currentPageNum >= totalPages ? 'disabled' : ''}
      >下一頁 →</button>
    </div>
  `;
}

function renderCatalog(resetPage = false) {
  if (resetPage) currentPageNum = 1;
  const grid = document.getElementById('catalog-grid');
  const empty = document.getElementById('catalog-empty');
  const countBadge = document.getElementById('search-result-count');
  if (!grid) return;

  const input = document.getElementById('catalog-search-input');
  const kw = (input?.value || '').trim().toLowerCase();
  const clearBtn = document.getElementById('clear-search-btn');
  if (clearBtn) clearBtn.classList.toggle('d-none', kw.length === 0);

  const filtered = booksData.filter((book) => {
    const matchCat = selectedCategory === '全部' || book.category === selectedCategory;
    const matchKw =
      !kw ||
      book.title.toLowerCase().includes(kw) ||
      book.author.toLowerCase().includes(kw) ||
      book.category.toLowerCase().includes(kw) ||
      book.publisher.toLowerCase().includes(kw);
    return matchCat && matchKw;
  });

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / BOOKS_PER_PAGE));
  if (currentPageNum > totalPages) currentPageNum = totalPages;

  const startOffset = (currentPageNum - 1) * BOOKS_PER_PAGE;
  const pageBooks = filtered.slice(startOffset, startOffset + BOOKS_PER_PAGE);

  if (countBadge) {
    countBadge.textContent = `共 ${totalItems} 本書籍`;
  }

  if (totalItems === 0) {
    grid.innerHTML = '';
    if (empty) empty.classList.remove('d-none');
    renderPaginationControls(0, 1);
  } else {
    if (empty) empty.classList.add('d-none');
    grid.innerHTML = pageBooks.map(createBookCardHTML).join('');
    renderPaginationControls(totalItems, totalPages);
  }
}

// ==================== 8. 書籍詳情與【正面星等 / 點擊翻開背面評論】渲染 ====================
function renderDetail(bookId) {
  const headerBox = document.getElementById('detail-book-header');
  if (!headerBox) return;

  const params = new URLSearchParams(window.location.search);
  const reqId = bookId || params.get('id') || activeBookId;
  const book = booksData.find((b) => b.id === reqId) || booksData[0];
  if (!book) return;
  activeBookId = book.id;

  const writeLink = document.getElementById('write-review-link');
  if (writeLink) writeLink.href = `review.html?bookId=${encodeURIComponent(book.id)}`;

  const avg = getAverageRating(book);
  const inWishlist = Boolean(currentUser) && wishlistIds.includes(book.id);

  const storeButtonsHTML = book.stores
    .map((st) => {
      const meta = STORE_META[st.key];
      if (!meta) return '';
      const targetUrl = st.url && !st.url.endsWith('.com.tw/') && !st.url.endsWith('.com/')
        ? st.url
        : getStoreSearchUrl(st.key, book.title);
      return `
        <a
          href="${escapeHTML(targetUrl)}"
          target="_blank"
          rel="noopener noreferrer"
          onclick="showToast('正在前往「${meta.name}」查看最新商品資訊', '↗')"
          class="btn btn-sm ${meta.badgeClass} px-3 py-2 rounded-3 small fw-semibold d-inline-flex align-items-center gap-2 shadow-sm text-decoration-none"
        >
          <span>前往 ${meta.name} 購書</span>
          <span>↗</span>
        </a>
      `;
    })
    .join('');

  headerBox.innerHTML = `
    <div class="d-flex flex-column flex-md-row gap-4">
      ${renderBookCoverHTML(book, 'detail')}

      <div class="flex-grow-1 d-flex flex-column gap-3">
        <div>
          <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
            <span class="badge-pill small fw-semibold px-2 py-1 rounded bg-forest-pale text-forest">${escapeHTML(book.category)}</span>
            <span class="small text-muted-custom">出版社：${escapeHTML(book.publisher)}</span>
          </div>
          <h1 class="font-serif-tc fs-3 fw-bold text-ink lh-sm mb-1">
            ${escapeHTML(book.title)}
          </h1>
          <p class="small text-muted-custom mb-0">作者：${escapeHTML(book.author)}</p>
        </div>

        <div class="d-flex flex-wrap align-items-center gap-3 py-2 border-top border-bottom border-line">
          <div class="d-flex align-items-center gap-2">
            <span class="fs-4 fw-bold font-serif-tc text-ink">${avg}</span>
            <div class="fs-6 lh-1">${renderStarsHTML(avg)}</div>
          </div>
          <span class="small text-muted-custom">（累積 ${book.reviews.length} 位讀者評分）</span>

          <button
            type="button"
            onclick="toggleWishlist('${book.id}')"
            class="wishlist-btn btn btn-sm ms-auto fw-semibold px-3 py-2 rounded-3 border ${
              inWishlist
                ? 'is-saved bg-forest-pale border-forest-30 text-forest'
                : 'bg-paper border-line text-ink'
            }"
          >
            ${inWishlist ? '✓ 已收藏於待買書單' : '＋ 加入待買書單'}
          </button>
        </div>

        <div>
          <h3 class="small fw-bold text-uppercase text-muted-custom mb-1" style="letter-spacing: 0.05em;">書籍內容簡介</h3>
          <p class="small text-ink-90 lh-base mb-0">${escapeHTML(book.description)}</p>
        </div>

        <div class="bg-paper rounded-3 p-3 border border-line d-flex flex-column gap-2">
          <div class="d-flex align-items-center justify-content-between flex-wrap gap-1">
            <span class="accent-link small fw-bold text-forest d-flex align-items-center gap-1">
              <span>🛒</span>
              <span>實際上架通路快速跳轉</span>
            </span>
            <span class="text-muted-custom" style="font-size: 11px;">※ 不顯示浮動促銷價差，點擊直接查看通路最新資訊</span>
          </div>
          <div class="d-flex flex-wrap gap-2">
            ${storeButtonsHTML}
          </div>
        </div>
      </div>
    </div>
  `;

  const revCountEl = document.getElementById('detail-review-count');
  if (revCountEl) revCountEl.textContent = `${book.reviews.length} 則書評卡`;
  renderFlipReviewCards(book);
}

function renderFlipReviewCards(book) {
  const container = document.getElementById('detail-reviews-grid');
  if (!container) return;

  if (!book.reviews || book.reviews.length === 0) {
    container.innerHTML = `
      <div class="col-12">
        <div class="bg-card border border-line rounded-4 p-5 text-center">
          <p class="small text-muted-custom mb-0">目前還沒有讀者評論，成為第一位分享心得的人吧！</p>
        </div>
      </div>
    `;
    return;
  }

  container.innerHTML = book.reviews
    .map((rev, idx) => {
      const isFlipped = flippedReviewIds.has(rev.id);

      return `
        <div class="col">
          <div class="review-flip-scene">
            <div
              id="flip-card-${rev.id}"
              onclick="toggleReviewFlip('${rev.id}')"
              class="review-flip-card ${isFlipped ? 'is-flipped' : ''}"
              style="cursor: pointer;"
              title="點擊翻轉書頁"
            >
              <!-- 正面 (FRONT) -->
              <div class="review-flip-face review-face-front book-page-texture border ${
                rev.isSpoiler ? 'border-amberwarm-border-70 border-warning' : 'border-line'
              } p-4 d-flex flex-column justify-content-between">
                <div class="page-divider d-flex align-items-center justify-content-between small border-bottom pb-2" style="border-color: #E6DCCB;">
                  <div class="d-flex align-items-center gap-2 min-w-0">
                    <div class="badge-pill rounded-circle bg-forest-pale text-forest fw-bold small d-flex align-items-center justify-content-center flex-shrink-0" style="width: 1.75rem; height: 1.75rem;">
                      ${escapeHTML(rev.author.charAt(0))}
                    </div>
                    <div class="min-w-0">
                      <span class="fw-bold text-ink d-block text-truncate">${escapeHTML(rev.author)}</span>
                      <span class="text-muted-custom d-block" style="font-size: 11px;">${escapeHTML(rev.date)}</span>
                    </div>
                  </div>
                  <span class="font-serif-tc text-muted-custom flex-shrink-0" style="font-size: 11px;">P.${idx + 1}</span>
                </div>

                <div class="my-auto text-center py-2">
                  <div class="d-inline-flex align-items-baseline gap-1 mb-2">
                    <span class="font-serif-tc fs-2 fw-bold text-ink">${Number(rev.rating).toFixed(1)}</span>
                    <span class="small text-muted-custom">/ 5.0</span>
                  </div>

                  <div class="fs-4 lh-1 mb-2" style="letter-spacing: 0.15em;">
                    ${renderStarsHTML(rev.rating)}
                  </div>

                  <div class="pt-1">
                    ${
                      rev.isSpoiler
                        ? `<span class="spoiler-badge d-inline-flex align-items-center gap-1 small fw-bold px-3 py-1 rounded-pill bg-amberwarm-light-60 text-amber-900 border border-amberwarm-border-60">
                             ⚠️ 含劇透內容（翻開後可見）
                           </span>`
                        : `<span class="badge-pill d-inline-flex align-items-center gap-1 small fw-semibold px-3 py-1 rounded-pill bg-forest-pale text-forest">
                             ✓ 無雷推薦評價
                           </span>`
                    }
                  </div>
                </div>

                <div class="page-divider pt-2 border-top d-flex align-items-center justify-content-between" style="border-color: #E6DCCB;">
                  <span class="text-muted-custom" style="font-size: 11px;">
                    ${rev.isSpoiler ? '已隱藏劇透內文' : '點擊翻開閱讀心得'}
                  </span>
                  <span class="d-inline-flex align-items-center gap-1 small fw-semibold px-3 py-1 rounded-3 ${
                    rev.isSpoiler
                      ? 'btn-amberwarm text-white'
                      : 'btn-forest text-white'
                  }" style="font-size: 12px;">
                    <span>翻頁看評論</span>
                    <span>↻</span>
                  </span>
                </div>
              </div>

              <!-- 背面 (BACK) -->
              <div class="review-flip-face review-face-back book-page-texture border border-forest-40 p-4 d-flex flex-column justify-content-between">
                <div class="page-divider d-flex align-items-center justify-content-between gap-2 border-bottom pb-2" style="border-color: #E6DCCB;">
                  <div class="d-flex align-items-center gap-2 min-w-0">
                    <span class="fw-bold small text-ink text-truncate">${escapeHTML(rev.author)}</span>
                    <span class="small text-amber-400 text-warning flex-shrink-0">${'★'.repeat(Math.round(rev.rating))}</span>
                  </div>
                  ${
                    rev.isSpoiler
                      ? `<span class="spoiler-badge fw-bold px-2 py-1 rounded bg-amberwarm-light-60 text-amber-900 flex-shrink-0" style="font-size: 10px;">⚠️ 含劇透</span>`
                      : `<span class="badge-pill fw-semibold px-2 py-1 rounded bg-forest-pale text-forest flex-shrink-0" style="font-size: 10px;">無雷</span>`
                  }
                </div>

                <div class="flex-grow-1 overflow-auto my-3 pe-1">
                  <p class="font-serif-tc small text-ink-95 mb-0" style="line-height: 1.8; white-space: pre-line;">
                    「${escapeHTML(rev.content)}」
                  </p>
                </div>

                <div class="page-divider pt-2 border-top d-flex align-items-center justify-content-between small" style="border-color: #E6DCCB;">
                  <span class="text-muted-custom" style="font-size: 11px;">${escapeHTML(rev.date)}</span>
                  <span class="badge-pill d-inline-flex align-items-center gap-1 fw-semibold text-forest px-2 py-1 rounded-3 bg-forest-pale-70" style="font-size: 12px;">
                    <span>↺</span>
                    <span>翻回正面星等</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    })
    .join('');
}

function toggleReviewFlip(reviewId) {
  const cardEl = document.getElementById(`flip-card-${reviewId}`);
  if (flippedReviewIds.has(reviewId)) {
    flippedReviewIds.delete(reviewId);
    if (cardEl) cardEl.classList.remove('is-flipped');
  } else {
    flippedReviewIds.add(reviewId);
    if (cardEl) cardEl.classList.add('is-flipped');
  }
}

function toggleAllReviewFlips() {
  const book = booksData.find((b) => b.id === activeBookId);
  if (!book || !book.reviews.length) return;

  const allFlipped = book.reviews.every((r) => flippedReviewIds.has(r.id));
  if (allFlipped) {
    book.reviews.forEach((r) => flippedReviewIds.delete(r.id));
    showToast('已將所有書評翻回正面星等', '↺');
  } else {
    book.reviews.forEach((r) => flippedReviewIds.add(r.id));
    showToast('已翻開所有書評背面內文', '📖');
  }
  renderFlipReviewCards(book);
}

function openReviewForCurrentBook() {
  if (!currentUser) {
    openAuthModal('login');
    showToast('請先登入會員才能發表心得', '👤');
    return;
  }
  if (document.getElementById('view-review')) {
    navigateTo('review');
    initReviewPage();
  } else {
    window.location.href = `review.html?bookId=${encodeURIComponent(activeBookId)}`;
  }
}

// ==================== 9. 發表評分與心得表單（會員鎖定 ＋ 過去評論紀錄 刪除/修改） ====================
const RATING_TEXTS = {
  1: '1.0 分（不太推薦）',
  2: '2.0 分（普通偏弱）',
  3: '3.0 分（中規中矩）',
  4: '4.0 分（值得一讀）',
  5: '5.0 分（極力推薦）',
};

function populateReviewBookSelect() {
  const select = document.getElementById('review-book-select');
  if (!select) return;
  select.innerHTML = booksData
    .map((b) => `<option value="${b.id}">${escapeHTML(b.title)} — ${escapeHTML(b.author.split(' (')[0])}</option>`)
    .join('');
  if (activeBookId) {
    select.value = activeBookId;
  }
}

function initReviewPage() {
  const lockedBox = document.getElementById('review-locked');
  const unlockedBox = document.getElementById('review-unlocked-content');

  // 檢查會員是否已登入（未登入時鎖定發表心得）
  if (!currentUser) {
    if (lockedBox) lockedBox.classList.remove('d-none');
    if (unlockedBox) unlockedBox.classList.add('d-none');
    return;
  }

  if (lockedBox) lockedBox.classList.add('d-none');
  if (unlockedBox) unlockedBox.classList.remove('d-none');

  const params = new URLSearchParams(window.location.search);
  const preBookId = params.get('bookId');
  if (preBookId) activeBookId = preBookId;

  populateReviewBookSelect();

  const searchInput = document.getElementById('review-book-search');
  const hiddenIdInput = document.getElementById('review-book-id');
  const dropdown = document.getElementById('review-book-dropdown');

  // 若網址有帶特定 bookId 才自動帶入書名
  if (searchInput && preBookId) {
    const found = booksData.find((b) => b.id === preBookId);
    if (found) {
      searchInput.value = found.title;
      if (hiddenIdInput) hiddenIdInput.value = found.id;
    }
  }

  const authorInput = document.getElementById('review-author-input');
  if (authorInput && currentUser && !authorInput.value) {
    authorInput.value = currentUser.name;
  }

  if (searchInput && dropdown && !searchInput.dataset.boundOutsideClick) {
    searchInput.dataset.boundOutsideClick = '1';
    document.addEventListener('click', (e) => {
      if (!searchInput.contains(e.target) && !dropdown.contains(e.target)) {
        dropdown.classList.add('d-none');
      }
    });
  }

  // 渲染當前會員的過去評論紀錄
  renderMyReviewHistory();
}

function filterReviewBookOptions() {
  const inputEl = document.getElementById('review-book-search');
  const hiddenIdEl = document.getElementById('review-book-id');
  const dropdown = document.getElementById('review-book-dropdown');
  if (!inputEl || !dropdown) return;

  const q = inputEl.value.trim().toLowerCase();

  const exactMatch = booksData.find(
    (b) =>
      b.title.toLowerCase() === q ||
      b.title.split(/[：:]/)[0].trim().toLowerCase() === q
  );

  if (exactMatch && hiddenIdEl) {
    hiddenIdEl.value = exactMatch.id;
  } else if (hiddenIdEl) {
    hiddenIdEl.value = '';
  }

  const matched = booksData.filter(
    (b) =>
      !q ||
      b.title.toLowerCase().includes(q) ||
      b.author.toLowerCase().includes(q)
  );

  if (matched.length === 0) {
    dropdown.innerHTML = `
      <div class="list-group-item text-center py-3 text-danger small fw-bold">
        書庫中沒有這本書，請重新輸入或從現有書目中選擇
      </div>`;
    dropdown.classList.remove('d-none');
    return;
  }

  dropdown.innerHTML = matched
    .slice(0, 12)
    .map(
      (b) => `
    <button type="button"
      class="list-group-item list-group-item-action d-flex justify-content-between align-items-center py-2 px-3"
      onclick="selectReviewBook('${b.id}')">
      <div class="text-start">
        <div class="fw-bold small text-dark">${escapeHTML(b.title)}</div>
        <div class="text-muted" style="font-size: 0.78rem;">${escapeHTML(b.author)} · ${escapeHTML(b.category)}</div>
      </div>
      <span class="badge bg-light text-secondary border">${getAverageRating(b)} ★</span>
    </button>
  `
    )
    .join('');

  dropdown.classList.remove('d-none');
}

function selectReviewBook(bookId) {
  const book = booksData.find((b) => b.id === bookId);
  const searchInput = document.getElementById('review-book-search');
  const hiddenIdInput = document.getElementById('review-book-id');
  const dropdown = document.getElementById('review-book-dropdown');
  if (!book || !searchInput) return;

  searchInput.value = book.title;
  if (hiddenIdInput) hiddenIdInput.value = book.id;
  if (dropdown) dropdown.classList.add('d-none');
}

function selectRating(num) {
  const valInput = document.getElementById('review-rating-value');
  const labelText = document.getElementById('rating-label-text');
  if (valInput) valInput.value = num;
  if (labelText) labelText.textContent = RATING_TEXTS[num] || '';

  document.querySelectorAll('.star-btn').forEach((btn) => {
    const starVal = Number(btn.dataset.star);
    btn.classList.toggle('text-amber-400', starVal <= num);
    btn.classList.toggle('text-warning', starVal <= num);
    btn.classList.toggle('text-secondary', starVal > num);
    btn.classList.toggle('opacity-50', starVal > num);
  });
}

function submitReviewForm(event) {
  event.preventDefault();
  if (!currentUser) {
    openAuthModal('login');
    showToast('請先登入會員才能發表心得', '👤');
    return;
  }

  const editingReviewId = document.getElementById('editing-review-id')?.value.trim() || '';
  const editingOriginalBookId = document.getElementById('editing-original-book-id')?.value.trim() || '';
  const typedTitle = document.getElementById('review-book-search')?.value.trim() || '';
  const selectedId = document.getElementById('review-book-id')?.value.trim() || '';
  const author = document.getElementById('review-author-input')?.value.trim() || currentUser.name || '匿名讀者';
  const rating = parseInt(document.getElementById('review-rating-value')?.value, 10) || 5;
  const isSpoiler = Boolean(document.getElementById('review-spoiler-checkbox')?.checked);
  const content = document.getElementById('review-content-input')?.value.trim() || '';

  if (!typedTitle) {
    showToast('請輸入或選擇書籍名稱！', '⚠️');
    document.getElementById('review-book-search')?.focus();
    return;
  }

  if (!content) {
    showToast('請填寫讀後心得內容！', '⚠️');
    document.getElementById('review-content-input')?.focus();
    return;
  }

  let targetBook = selectedId ? booksData.find((b) => b.id === selectedId) : null;
  if (!targetBook) {
    targetBook = booksData.find(
      (b) =>
        b.title.toLowerCase() === typedTitle.toLowerCase() ||
        b.title.split(/[：:]/)[0].trim().toLowerCase() === typedTitle.toLowerCase()
    );
  }

  if (!targetBook) {
    showToast(`書庫中沒有《${typedTitle}》，請從下拉選單選擇現有書籍`, '⚠️');
    document.getElementById('review-book-search')?.focus();
    return;
  }

  const today = new Date().toISOString().split('T')[0];

  // 模式 A：修改既有的評論
  if (editingReviewId) {
    const oldBook = booksData.find((b) => b.id === editingOriginalBookId);
    let existingReview = null;

    if (oldBook && oldBook.reviews) {
      const idx = oldBook.reviews.findIndex((r) => r.id === editingReviewId);
      if (idx > -1) {
        existingReview = oldBook.reviews[idx];
        if (oldBook.id !== targetBook.id) {
          oldBook.reviews.splice(idx, 1);
          if (!targetBook.reviews) targetBook.reviews = [];
          targetBook.reviews.unshift({
            ...existingReview,
            userEmail: currentUser.email.toLowerCase(),
            author,
            rating,
            date: today,
            isSpoiler,
            content,
          });
        } else {
          oldBook.reviews[idx] = {
            ...existingReview,
            userEmail: currentUser.email.toLowerCase(),
            author,
            rating,
            date: today,
            isSpoiler,
            content,
          };
        }
      }
    }

    saveBooksToStorage();
    cancelEditReview(false);
    renderMyReviewHistory();
    showToast('已成功修改你的書評內容！', '✓');
    return;
  }

  // 模式 B：新增評論（寫入 userEmail 以綁定會員過去評論紀錄）
  if (!targetBook.reviews) targetBook.reviews = [];
  targetBook.reviews.unshift({
    id: 'r' + Date.now(),
    userEmail: currentUser.email.toLowerCase(),
    author,
    rating,
    date: today,
    isSpoiler,
    content,
  });

  saveBooksToStorage();
  showToast('書評發佈成功！正在前往書籍頁面...', '✓');

  setTimeout(() => {
    openBookDetail(targetBook.id);
  }, 800);
}

// 渲染「我的過去評論紀錄」
function renderMyReviewHistory() {
  const listEl = document.getElementById('my-reviews-list');
  const countEl = document.getElementById('my-reviews-count');
  if (!listEl || !currentUser) return;

  const userEmail = currentUser.email.toLowerCase();
  const userName = currentUser.name;
  const myReviews = [];

  booksData.forEach((book) => {
    (book.reviews || []).forEach((rev) => {
      const isMine =
        (rev.userEmail && rev.userEmail.toLowerCase() === userEmail) ||
        (!rev.userEmail && rev.author === userName);
      if (isMine) {
        myReviews.push({ book, rev });
      }
    });
  });

  if (countEl) countEl.textContent = `共 ${myReviews.length} 則`;

  if (myReviews.length === 0) {
    listEl.innerHTML = `
      <div class="bg-paper border border-line rounded-4 p-4 text-center">
        <p class="small text-muted-custom mb-0">你目前還沒有發表過任何書評，快在上方寫下第一篇讀後心得吧！</p>
      </div>
    `;
    return;
  }

  listEl.innerHTML = myReviews
    .map(
      ({ book, rev }) => `
      <div class="bg-paper border border-line rounded-4 p-3 p-sm-4 d-flex flex-column gap-2">
        <div class="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2">
          <div>
            <span class="badge bg-forest-pale text-forest border border-forest-30 me-1" style="font-size: 11px;">${escapeHTML(book.category)}</span>
            <a href="detail.html?id=${encodeURIComponent(book.id)}" class="font-serif-tc fw-bold text-ink text-decoration-none">
              《${escapeHTML(book.title.split('：')[0])}》
            </a>
          </div>
          <div class="d-flex align-items-center gap-2 flex-shrink-0">
            <span class="small text-amber-400 text-warning">${'★'.repeat(Math.round(rev.rating))}</span>
            <span class="text-muted-custom" style="font-size: 11px;">${escapeHTML(rev.date)}</span>
          </div>
        </div>

        <div class="d-flex align-items-center gap-2">
          <span class="small text-muted-custom">顯示暱稱：<strong>${escapeHTML(rev.author)}</strong></span>
          ${
            rev.isSpoiler
              ? `<span class="spoiler-badge fw-bold px-2 py-0 rounded" style="font-size: 11px;">⚠️ 含劇透</span>`
              : `<span class="badge-pill fw-semibold px-2 py-0 rounded bg-forest-pale text-forest" style="font-size: 11px;">無雷</span>`
          }
        </div>

        <p class="small text-ink-90 mb-2 lh-base" style="white-space: pre-line;">${escapeHTML(rev.content)}</p>

        <div class="d-flex justify-content-end gap-2 pt-2 border-top border-line">
          <button
            type="button"
            onclick="startEditReview('${book.id}', '${rev.id}')"
            class="btn btn-sm bg-card border border-line text-forest fw-semibold px-3 py-1 rounded-3"
            style="font-size: 12px;"
          >
            ✏️ 修改評論
          </button>
          <button
            type="button"
            onclick="deleteMyReview('${book.id}', '${rev.id}')"
            class="btn btn-sm bg-card border border-line text-danger fw-semibold px-3 py-1 rounded-3"
            style="font-size: 12px;"
          >
            🗑️ 刪除
          </button>
        </div>
      </div>
    `
    )
    .join('');
}

// 點擊「修改評論」：將該則資料帶回上方表單
function startEditReview(bookId, reviewId) {
  const book = booksData.find((b) => b.id === bookId);
  if (!book) return;
  const rev = (book.reviews || []).find((r) => r.id === reviewId);
  if (!rev) return;

  document.getElementById('editing-review-id').value = rev.id;
  document.getElementById('editing-original-book-id').value = book.id;
  document.getElementById('review-book-search').value = book.title;
  document.getElementById('review-book-id').value = book.id;
  document.getElementById('review-author-input').value = rev.author;
  selectRating(rev.rating);
  document.getElementById('review-spoiler-checkbox').checked = Boolean(rev.isSpoiler);
  document.getElementById('review-content-input').value = rev.content;

  document.getElementById('review-form-title').textContent = '修改讀後心得';
  document.getElementById('review-editing-badge')?.classList.remove('d-none');
  document.getElementById('review-submit-btn').textContent = '儲存修改內容';
  document.getElementById('review-cancel-edit-btn')?.classList.remove('d-none');

  document.getElementById('view-review')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  showToast('已載入評論內容，修改後請點擊「儲存修改內容」', '✏️');
}

// 取消編輯並重置表單
function cancelEditReview(showMsg = true) {
  document.getElementById('editing-review-id').value = '';
  document.getElementById('editing-original-book-id').value = '';
  document.getElementById('review-book-search').value = '';
  document.getElementById('review-book-id').value = '';
  document.getElementById('review-author-input').value = currentUser ? currentUser.name : '';
  selectRating(5);
  document.getElementById('review-spoiler-checkbox').checked = false;
  document.getElementById('review-content-input').value = '';

  document.getElementById('review-form-title').textContent = '發表評分與讀後心得';
  document.getElementById('review-editing-badge')?.classList.add('d-none');
  document.getElementById('review-submit-btn').textContent = '發佈評分與心得';
  document.getElementById('review-cancel-edit-btn')?.classList.add('d-none');

  if (showMsg) showToast('已取消編輯模式', '↺');
}

// 點擊「刪除」：移除該則評論
function deleteMyReview(bookId, reviewId) {
  if (!confirm('確定要刪除這則讀後心得嗎？刪除後將無法復原。')) return;

  const book = booksData.find((b) => b.id === bookId);
  if (!book || !book.reviews) return;

  const idx = book.reviews.findIndex((r) => r.id === reviewId);
  if (idx > -1) {
    book.reviews.splice(idx, 1);
    saveBooksToStorage();

    if (document.getElementById('editing-review-id')?.value === reviewId) {
      cancelEditReview(false);
    }

    renderMyReviewHistory();
    showToast('已刪除該則評論', '🗑️');
  }
}

// ==================== 10. 我的待買書單 / 收藏書櫃（會員登入解鎖制） ====================
function refreshCurrentViewAfterAuthChange() {
  updateWishlistBadges();
  const activePage = document.body.dataset.page || currentView;
  if (activePage === 'home') renderHome();
  if (activePage === 'search') renderCatalog(false);
  if (activePage === 'detail') renderDetail(activeBookId);
  if (activePage === 'wishlist') renderWishlist();
  if (activePage === 'review') initReviewPage();
}

function toggleWishlist(bookId, forceAddOnly = false) {
  if (!currentUser) {
    pendingWishlistBookId = bookId;
    openAuthModal('login');
    showToast('請先登入會員，即可將書籍加入待買書單', '👤');
    return;
  }

  const idx = wishlistIds.indexOf(bookId);
  const book = booksData.find((b) => b.id === bookId);
  const shortTitle = book ? book.title.split('：')[0] : '書籍';

  if (idx > -1) {
    if (forceAddOnly) return;
    wishlistIds.splice(idx, 1);
    showToast(`已將《${shortTitle}》移出待買書單`, '−');
  } else {
    wishlistIds.unshift(bookId);
    showToast(`已將《${shortTitle}》加入待買書單`, '✓');
  }

  saveWishlistToStorage();
  refreshCurrentViewAfterAuthChange();
}

function renderWishlist() {
  updateWishlistBadges();
  const lockedBox = document.getElementById('wishlist-locked');
  const unlockedBox = document.getElementById('wishlist-unlocked-content');
  const container = document.getElementById('wishlist-items-container');
  const emptyBox = document.getElementById('wishlist-empty');
  if (!container) return;

  if (!currentUser && lockedBox) {
    lockedBox.classList.remove('d-none');
    if (unlockedBox) unlockedBox.classList.add('d-none');
    return;
  }

  if (lockedBox) lockedBox.classList.add('d-none');
  if (unlockedBox) unlockedBox.classList.remove('d-none');

  const savedBooks = wishlistIds
    .map((id) => booksData.find((b) => b.id === id))
    .filter(Boolean);

  if (savedBooks.length === 0) {
    container.innerHTML = '';
    if (emptyBox) emptyBox.classList.remove('d-none');
    return;
  }

  if (emptyBox) emptyBox.classList.add('d-none');
  container.innerHTML = savedBooks
    .map((book) => {
      const avg = getAverageRating(book);
      const storeLinks = book.stores
        .map((st) => {
          const meta = STORE_META[st.key];
          if (!meta) return '';
          const targetUrl = st.url && !st.url.endsWith('.com.tw/') && !st.url.endsWith('.com/')
            ? st.url
            : getStoreSearchUrl(st.key, book.title);
          return `
            <a
              href="${escapeHTML(targetUrl)}"
              target="_blank"
              rel="noopener noreferrer"
              onclick="showToast('正在前往「${meta.name}」購書頁面', '↗')"
              class="btn btn-sm ${meta.badgeClass} px-3 py-1 rounded-3 fw-semibold d-inline-flex align-items-center gap-1 text-decoration-none"
              style="font-size: 12px;"
            >
              <span>${meta.name}</span>
              <span>↗</span>
            </a>
          `;
        })
        .join('');

      return `
        <div class="bg-card border border-line rounded-4 p-4 shadow-sm d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
          <div onclick="openBookDetail('${book.id}')" class="d-flex align-items-start gap-3 flex-grow-1 min-w-0" style="cursor: pointer;">
            ${renderBookCoverHTML(book, 'wishlist')}

            <div class="min-w-0">
              <span class="fw-semibold px-2 py-1 rounded bg-paper border border-line text-muted-custom d-inline-block mb-1" style="font-size: 11px;">${escapeHTML(book.category)}</span>
              <h3 class="font-serif-tc fw-bold fs-6 text-ink text-truncate mb-1">
                ${escapeHTML(book.title)}
              </h3>
              <p class="small text-muted-custom mb-1">${escapeHTML(book.author)} ・ ${escapeHTML(book.publisher)}</p>
              <div class="d-flex align-items-center gap-1 small">
                <span class="text-amber-400 text-warning">★</span>
                <span class="fw-bold text-ink">${avg}</span>
                <span class="text-muted-custom">(${book.reviews.length} 則書評)</span>
              </div>
            </div>
          </div>

          <div class="d-flex flex-column flex-sm-row flex-md-column align-items-stretch align-items-sm-center align-items-md-end justify-content-between gap-2 pt-3 pt-md-0 border-top border-md-0 border-line flex-shrink-0">
            <div class="d-flex flex-wrap gap-1">
              ${storeLinks}
            </div>
            <div class="d-flex align-items-center gap-2 align-self-end">
              <button type="button" onclick="openBookDetail('${book.id}')" class="accent-link btn btn-sm border-0 fw-semibold text-forest px-2 py-1" style="font-size: 12px;">
                翻頁看心得
              </button>
              <button type="button" onclick="toggleWishlist('${book.id}')" class="btn btn-sm border-0 fw-medium text-danger px-2 py-1 rounded-3" style="font-size: 12px;">
                移除收藏
              </button>
            </div>
          </div>
        </div>
      `;
    })
    .join('');
}

// ==================== 11. 會員登入系統 (LocalStorage 持久化) ====================
function saveUserToStorage(user) {
  currentUser = user;
  try {
    if (user) {
      localStorage.setItem('bookseek_user_v1', JSON.stringify(user));
    } else {
      localStorage.removeItem('bookseek_user_v1');
    }
  } catch (e) {}
  renderAuthHeader();
}

function renderAuthHeader() {
  const area = document.getElementById('auth-header-area');
  if (!area) return;

  if (currentUser) {
    area.innerHTML = `
      <div class="d-flex align-items-center gap-1 bg-forest-pale-80 bg-forest-pale border border-forest-25 border-forest px-2 py-1 rounded-pill">
        <span class="rounded-circle bg-forest text-white fw-bold d-flex align-items-center justify-content-center" style="width: 1.25rem; height: 1.25rem; font-size: 11px;">
          ${escapeHTML(currentUser.name.charAt(0))}
        </span>
        <span class="fw-bold text-forest text-truncate" style="font-size: 12px; max-width: 72px;">${escapeHTML(currentUser.name)}</span>
        <button type="button" onclick="logoutUser()" class="btn btn-link p-0 text-decoration-none text-muted-custom ms-1 fw-medium" style="font-size: 11px;" title="登出帳號">登出</button>
      </div>
    `;
  } 
  else {
    area.innerHTML = `
      <button
        type="button"
        onclick="openAuthModal('login')"
        class="auth-btn btn btn-sm btn-forest px-3 py-1 rounded-pill fw-semibold d-flex align-items-center gap-1 shadow-sm"
        style="font-size: 12px;"
      >
        <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
        <span>登入</span>
      </button>
    `;
  }
}

function openAuthModal(tab = 'login') {
  const modal = document.getElementById('auth-modal');
  if (modal) {
    modal.classList.remove('d-none');
    switchAuthTab(tab);
  }
}

function closeAuthModal() {
  const modal = document.getElementById('auth-modal');
  if (modal) modal.classList.add('d-none');
}

function switchAuthTab(tab) {
  const isLogin = tab === 'login';
  const tabsWrap = document.getElementById('auth-tabs');
  const loginForm = document.getElementById('login-form');
  const regForm = document.getElementById('register-form');
  const tabLogin = document.getElementById('tab-login');
  const tabReg = document.getElementById('tab-register');

  if (loginForm) loginForm.classList.toggle('d-none', !isLogin);
  if (regForm) regForm.classList.toggle('d-none', isLogin);

  if (tabsWrap) tabsWrap.classList.toggle('is-register', !isLogin);
  if (tabLogin) tabLogin.classList.toggle('active', isLogin);
  if (tabReg) tabReg.classList.toggle('active', !isLogin);
}

// ==================== 註冊會員資料庫 (LocalStorage 持久化) ====================
function loadRegisteredUsers() {
  try {
    const saved = localStorage.getItem('bookseek_registered_users_v1');
    return saved ? JSON.parse(saved) : [];
  } catch (e) {
    return [];
  }
}

function saveRegisteredUsers(users) {
  try {
    localStorage.setItem('bookseek_registered_users_v1', JSON.stringify(users));
  } catch (e) {}
}

function handleLoginSubmit(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim().toLowerCase();
  const password = document.getElementById('login-password').value;

  const users = loadRegisteredUsers();
  // 檢查是否有註冊過此信箱
  const foundUser = users.find((u) => u.email.toLowerCase() === email);

  if (!foundUser) {
    showToast('此信箱尚未註冊，請先點上方「免費註冊」', '⚠️');
    return;
  }

  // 檢查密碼是否相符
  if (foundUser.password !== password) {
    showToast('密碼錯誤，請重新輸入', '⚠️');
    return;
  }

  // 登入成功
  saveUserToStorage({ name: foundUser.name, email: foundUser.email });
  wishlistIds = loadWishlistFromStorage();
  closeAuthModal();

  // 清空密碼欄位以策安全
  document.getElementById('login-password').value = '';

  if (pendingWishlistBookId) {
    const bookToAdd = pendingWishlistBookId;
    pendingWishlistBookId = null;
    toggleWishlist(bookToAdd, true);
  } else {
    showToast(`歡迎回來，${foundUser.name}！待買書櫃已解鎖`, '🔓');
    refreshCurrentViewAfterAuthChange();
  }
}

function handleRegisterSubmit(e) {
  e.preventDefault();
  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim().toLowerCase();
  const password = document.getElementById('reg-password').value;
  if (!name || !email || !password) return;

  const users = loadRegisteredUsers();
  // 防止重複註冊同一個信箱
  if (users.some((u) => u.email.toLowerCase() === email)) {
    showToast('此電子信箱已經註冊過，請直接登入', '⚠️');
    switchAuthTab('login');
    document.getElementById('login-email').value = email;
    return;
  }

  // 寫入已註冊名單
  const newUser = { name, email, password };
  users.push(newUser);
  saveRegisteredUsers(users);

  // 註冊完直接登入
  saveUserToStorage({ name, email });
  wishlistIds = loadWishlistFromStorage();
  closeAuthModal();

  // 清空註冊表單
  document.getElementById('reg-name').value = '';
  document.getElementById('reg-email').value = '';
  document.getElementById('reg-password').value = '';

  if (pendingWishlistBookId) {
    const bookToAdd = pendingWishlistBookId;
    pendingWishlistBookId = null;
    toggleWishlist(bookToAdd, true);
  } else {
    showToast(`註冊成功！歡迎加入覓書，${name}`, '🎉');
    refreshCurrentViewAfterAuthChange();
  }
}

function logoutUser() {
  pendingWishlistBookId = null;
  saveUserToStorage(null);
  refreshCurrentViewAfterAuthChange();
  showToast('已登出會員帳號', '👋');
}

// ==================== 12. 實體書店互動地圖 (Leaflet) ====================
const BOOKSTORES_DATA = [
  // ==================== 北部（北北基、桃竹宜） ====================
  { id: 'es-n1', brand: '誠品書店', name: '誠品生活松菸（24小時書店）', area: 'north', areaLabel: '北部', region: '台北市信義區', address: '台北市信義區菸廠路88號3F', hours: '24 小時營業', lat: 25.0445, lng: 121.5615, desc: '全天候不打烊閱讀地標，涵蓋中外文藏書、黑膠音樂館與深夜閱讀咖啡。' },
  { id: 'es-n2', brand: '誠品書店', name: '誠品生活南西', area: 'north', areaLabel: '北部', region: '台北市中山區', address: '台北市中山區南京西路14號5F', hours: '週日~週四 11:00–22:00 / 週五~週六 11:00–24:00', lat: 25.0526, lng: 121.5205, desc: '跨文化生活聚落，週末深夜營業至凌晨，鄰近中山站藝文街區。' },
  { id: 'es-n3', brand: '誠品書店', name: '誠品 R79（中山地下書街）', area: 'north', areaLabel: '北部', region: '台北市大同區', address: '台北市大同區南京西路16號B1', hours: '10:00 – 21:30', lat: 25.0545, lng: 121.5204, desc: '全台最長地下書街，結合出版糧行、人文選書與藝文展演空間。' },
  { id: 'es-n4', brand: '誠品書店', name: '誠品台大店', area: 'north', areaLabel: '北部', region: '台北市大安區', address: '台北市大安區新生南路三段98號B1~3F', hours: '11:00 – 22:00', lat: 25.0168, lng: 121.5336, desc: '公館學區經典人文地標，匯集豐富學術、外文與獨立出版書籍。' },
  { id: 'es-n5', brand: '誠品書店', name: '誠品生活西門', area: 'north', areaLabel: '北部', region: '台北市萬華區', address: '台北市萬華區峨眉街52號3F', hours: '11:30 – 22:00', lat: 25.0441, lng: 121.5065, desc: '融合西門町流行文化與次文化藝術設計選書的閱讀基地。' },
  { id: 'es-n6', brand: '誠品書店', name: '誠品美麗華店', area: 'north', areaLabel: '北部', region: '台北市中山區', address: '台北市中山區敬業三路20號3F', hours: '11:00 – 22:00', lat: 25.0833, lng: 121.5572, desc: '大直生活圈親子與生活風格選書空間。' },
  { id: 'es-n7', brand: '誠品書店', name: '誠品生活站前店', area: 'north', areaLabel: '北部', region: '台北市中正區', address: '台北市中正區忠孝西路一段36號B1', hours: '週日~週四 11:00–21:30 / 週五~週六 11:00–22:00', lat: 25.0462, lng: 121.5162, desc: '台北車站交通樞紐旁，方便通勤族快速瀏覽暢銷與商業新書。' },
  { id: 'es-n8', brand: '誠品書店', name: '誠品台北車站捷運店', area: 'north', areaLabel: '北部', region: '台北市中正區', address: '台北市中正區忠孝西路一段49號B1', hours: '10:30 – 22:00', lat: 25.0471, lng: 121.5173, desc: '位於台北捷運車站地下街，提供精選隨身讀物與文具禮品。' },
  { id: 'es-n9', brand: '誠品書店', name: '誠品生活捷運敦化店', area: 'north', areaLabel: '北部', region: '台北市大安區', address: '台北市大安區大安路一段77號', hours: '11:00 – 21:30', lat: 25.0416, lng: 121.5471, desc: '位於東區地下街第六至第七廣場，打造都會通勤閱讀廊道。' },
  { id: 'es-n10', brand: '誠品書店', name: '誠品生活新店（裕隆城）', area: 'north', areaLabel: '北部', region: '新北市新店區', address: '新北市新店區中興路三段70號4F', hours: '週日~週四 11:00–21:30 / 週五~週六 11:00–22:00', lat: 24.9765, lng: 121.5461, desc: '擁有30米挑高天井與壯觀書牆的亞洲最大誠品生活旗艦據點。' },
  { id: 'es-n11', brand: '誠品書店', name: '誠品生活板橋', area: 'north', areaLabel: '北部', region: '新北市板橋區', address: '新北市板橋區中山路一段46號4F', hours: '11:00 – 22:00', lat: 25.0085, lng: 121.4601, desc: '府中商圈經典複合式商場書店，提供舒適閱讀角落。' },
  { id: 'es-n12', brand: '誠品書店', name: '誠品生活新板', area: 'north', areaLabel: '北部', region: '新北市板橋區', address: '新北市板橋區縣民大道二段66號', hours: '11:00 – 22:00', lat: 25.0124, lng: 121.4648, desc: '緊鄰板橋三鐵共構車站，結合職人手作與生活選書。' },
  { id: 'es-n13', brand: '誠品書店', name: '誠品雙和比漾店', area: 'north', areaLabel: '北部', region: '新北市永和區', address: '新北市永和區中山路一段238號B1', hours: '週日~週四 11:00–21:30 / 週五~週六 11:00–22:00', lat: 25.0067, lng: 121.5071, desc: '深耕中永和社區的閱讀客廳，設有豐富童書與親子共讀區。' },
  { id: 'es-n14', brand: '誠品書店', name: '誠品生活林口三井店', area: 'north', areaLabel: '北部', region: '新北市林口區', address: '新北市林口區文化三路一段356號1F', hours: '週一~週四 11:00–21:30 / 週五~週日 10:30–22:00', lat: 25.0706, lng: 121.3649, desc: '結合度假感建築與森林系閱讀氛圍的 OutLet 書店。' },
  { id: 'es-n15', brand: '誠品書店', name: '誠品桃園台茂店', area: 'north', areaLabel: '北部', region: '桃園市蘆竹區', address: '桃園市蘆竹區南崁路一段112號6F', hours: '週一~週四 11:00–22:00 / 週五~週六 11:00–22:30', lat: 25.0531, lng: 121.2877, desc: '桃園南崁生活圈大型購物中心內的親子與休閒主題書店。' },
  { id: 'es-n16', brand: '誠品書店', name: '誠品新竹巨城店', area: 'north', areaLabel: '北部', region: '新竹市東區', address: '新竹市東區中央路229號5F', hours: '週日~週四 11:00–21:30 / 週五~週六 11:00–22:00', lat: 24.8096, lng: 120.9749, desc: '新竹最大購物中心內的知識殿堂，科技趨勢與童書藏書豐富。' },
  { id: 'es-n17', brand: '誠品書店', name: '誠品生活竹北遠百店', area: 'north', areaLabel: '北部', region: '新竹縣竹北市', address: '新竹縣竹北市莊敬北路18號B2', hours: '週日~週四 11:00–21:30 / 週五~週六 11:00–22:00', lat: 24.8224, lng: 121.0232, desc: '服務竹北年輕家庭與科技族群，結合風格文具與繪本專區。' },
  { id: 'es-n18', brand: '誠品書店', name: '誠品宜蘭店', area: 'north', areaLabel: '北部', region: '宜蘭縣宜蘭市', address: '宜蘭縣宜蘭市民權路二段38巷6號3F', hours: '週日~週四 11:00–21:30 / 週五~週六 11:00–22:00', lat: 24.7544, lng: 121.7501, desc: '位於新月廣場3樓，蘭陽平原最具代表性的藝文閱讀空間。' },

  { id: 'ks-n1', brand: '金石堂書店', name: '金石堂 汀州店', area: 'north', areaLabel: '北部', region: '台北市中正區', address: '台北市中正區汀州路三段184號B1', hours: '10:30 – 22:00', lat: 25.0145, lng: 121.5338, desc: '金石堂最具代表性的旗艦門市之一，經常舉辦新書分享會與作家講座。' },
  { id: 'ks-n2', brand: '金石堂書店', name: '金石堂 和平店', area: 'north', areaLabel: '北部', region: '台北市大安區', address: '台北市大安區羅斯福路二段41-49號B1', hours: '10:30 – 21:30', lat: 25.0268, lng: 121.5227, desc: '緊鄰捷運古亭站，陪伴無數師大與周邊居民成長的老字號書店。' },
  { id: 'ks-n3', brand: '金石堂書店', name: '金石堂 國醫加盟店', area: 'north', areaLabel: '北部', region: '台北市內湖區', address: '台北市內湖區成功路二段325號B1', hours: '08:30 – 20:30', lat: 25.0721, lng: 121.5924, desc: '位於三軍總醫院生活廣場內，提供醫療保健、文學與生活讀物。' },
  { id: 'ks-n4', brand: '金石堂書店', name: '金石堂 德明加盟店', area: 'north', areaLabel: '北部', region: '台北市內湖區', address: '台北市內湖區環山路一段68號1樓', hours: '09:30 – 21:00', lat: 25.0869, lng: 121.5648, desc: '鄰近德明財經科技大學，備有齊全考試用書、文具與暢銷小說。' },
  { id: 'ks-n5', brand: '金石堂書店', name: '金石堂 內湖大潤發店', area: 'north', areaLabel: '北部', region: '台北市內湖區', address: '台北市內湖區舊宗路一段188號2樓', hours: '10:00 – 22:00', lat: 25.0631, lng: 121.5768, desc: '結合量販採買與親子閱讀的便利門市，童書與教具選擇多元。' },
  { id: 'ks-n6', brand: '金石堂書店', name: '金石堂 樹林店', area: 'north', areaLabel: '北部', region: '新北市樹林區', address: '新北市樹林區樹新路40之6號4樓（秀泰生活）', hours: '11:00 – 22:00', lat: 24.9961, lng: 121.4256, desc: '位於樹林秀泰生活4樓，明亮寬敞的家庭休閒閱讀空間。' },
  { id: 'ks-n7', brand: '金石堂書店', name: '金石堂 大江店', area: 'north', areaLabel: '北部', region: '桃園市中壢區', address: '桃園市中壢區中園路二段501號4F（大江購物中心）', hours: '週日~週四 11:00–22:00 / 週五~週六 11:00–22:30', lat: 25.0016, lng: 121.2289, desc: '位於中壢大江國際購物中心4樓，提供豐富漫畫輕小說與暢銷好書。' },
  { id: 'ks-n8', brand: '金石堂書店', name: '金石堂 竹百店', area: 'north', areaLabel: '北部', region: '新竹市東區', address: '新竹市東區西大路323號6樓（新竹大遠百）', hours: '11:00 – 22:00', lat: 24.8017, lng: 120.9652, desc: '位於新竹大遠百6樓，精選文學、商業理財與質感文具禮品。' },

  // ==================== 中部（苗中彰投雲） ====================
  { id: 'es-c1', brand: '誠品書店', name: '誠品生活園道店（勤美誠品）', area: 'central', areaLabel: '中部', region: '台中市西區', address: '台中市西區公益路68號3F', hours: '11:00 – 21:30', lat: 24.1511, lng: 120.6637, desc: '緊鄰草悟道綠帶，融合植生牆建築與豐富人文藝術藏書的台中地標。' },
  { id: 'es-c2', brand: '誠品書店', name: '誠品生活 480', area: 'central', areaLabel: '中部', region: '台中市西屯區', address: '台中市西屯區市政路480號5F', hours: '11:00 – 22:00', lat: 24.1613, lng: 120.6401, desc: '七期市政路城市美術館概念旗艦店，打造跨界藝術與深度閱讀場域。' },
  { id: 'es-c3', brand: '誠品書店', name: '誠品生活中友店', area: 'central', areaLabel: '中部', region: '台中市北區', address: '台中市北區三民路三段161號C棟10F、11F', hours: '週日~週四 11:00–21:30 / 週五~週六 11:00–22:00', lat: 24.1517, lng: 120.6848, desc: '挑高環形書區設計極具特色，深受一中商圈學生與讀者喜愛。' },
  { id: 'es-c4', brand: '誠品書店', name: '誠品生活台中大遠百店', area: 'central', areaLabel: '中部', region: '台中市西屯區', address: '台中市西屯區台灣大道三段251號南棟9F', hours: '週一~週五 11:00–22:00 / 週六~週日 10:30–22:00', lat: 24.1645, lng: 120.6458, desc: '位於新市政商圈大遠百9樓，提供完整暢銷書與質感生活選物。' },
  { id: 'es-c5', brand: '誠品書店', name: '誠品生活台中三井店', area: 'central', areaLabel: '中部', region: '台中市梧棲區', address: '台中市梧棲區台灣大道十段168號', hours: '週一~週五 11:00–21:30 / 週六~週日 10:30–21:30', lat: 24.2564, lng: 120.5218, desc: '海線首間海景誠品書店，結合海洋主題選書與親子閱讀空間。' },
  { id: 'es-c6', brand: '誠品書店', name: '誠品生活虎尾店', area: 'central', areaLabel: '中部', region: '雲林縣虎尾鎮', address: '雲林縣虎尾鎮林森路一段491號', hours: '11:00 – 19:30', lat: 23.7088, lng: 120.4326, desc: '進駐日治時期虎尾合同廳舍古蹟建築，書香與歷史建築完美交融。' },

  { id: 'ks-c1', brand: '金石堂書店', name: '金石堂 台中秀泰店', area: 'central', areaLabel: '中部', region: '台中市東區', address: '台中市東區南京路66號2F（秀泰生活台中站前店）', hours: '11:00 – 22:00', lat: 24.1408, lng: 120.6902, desc: '鄰近台中車站與帝國製糖廠，擁有歐風書牆與寬敞閱讀座位區。' },
  { id: 'ks-c2', brand: '金石堂書店', name: '金石堂 文心店', area: 'central', areaLabel: '中部', region: '台中市南屯區', address: '台中市南屯區文心南路289號5樓（秀泰生活文心店）', hours: '11:00 – 22:00', lat: 24.1311, lng: 120.6462, desc: '緊鄰捷運豐樂公園站，打造親子共讀與藝文生活美學空間。' },
  { id: 'ks-c3', brand: '金石堂書店', name: '金石堂 麗寶店', area: 'central', areaLabel: '中部', region: '台中市后里區', address: '台中市后里區福容路201之2號二期D區2樓', hours: '週一~週五 11:00–21:30 / 週六~週日 10:30–22:00', lat: 24.3249, lng: 120.7011, desc: '位於麗寶 Outlet Mall 二期，假日出遊也能輕鬆逛書店選好書。' },
  { id: 'ks-c4', brand: '金石堂書店', name: '金石堂 豐原店', area: 'central', areaLabel: '中部', region: '台中市豐原區', address: '台中市豐原區復興路2號7樓（太平洋百貨）', hours: '11:00 – 22:00', lat: 24.2512, lng: 120.7191, desc: '服務山線豐原地區讀者，提供各類暢銷新書、童書與文具禮品。' },
  { id: 'ks-c5', brand: '金石堂書店', name: '金石堂 大甲店', area: 'central', areaLabel: '中部', region: '台中市大甲區', address: '台中市大甲區蔣公路108號B1', hours: '10:00 – 21:30', lat: 24.3452, lng: 120.6231, desc: '大甲鎮瀾宮商圈在地閱讀據點，參考書、文學與生活雜誌齊全。' },

  // ==================== 南部（嘉南高屏） ====================
  { id: 'es-s1', brand: '誠品書店', name: '誠品書店 嘉義市立美術館限定店', area: 'south', areaLabel: '南部', region: '嘉義市西區', address: '嘉義市西區廣寧街101號古蹟棟', hours: '週二~週日 10:00–18:30（週一休館）', lat: 23.4773, lng: 120.4408, desc: '進駐昭和時期菸酒公賣局古蹟建築，以藝術與建築主題選書為核心。' },
  { id: 'es-s2', brand: '誠品書店', name: '誠品書店 新港培桂堂限定店', area: 'south', areaLabel: '南部', region: '嘉義縣新港鄉', address: '嘉義縣新港鄉大興路23號', hours: '11:00 – 18:00（週一、二休館）', lat: 23.5567, lng: 120.3469, desc: '位於林懷民祖宅培桂堂旁，將雲門舞集文化底蘊與地方閱讀結合。' },
  { id: 'es-s3', brand: '誠品書店', name: '誠品生活台南', area: 'south', areaLabel: '南部', region: '台南市南區', address: '台南市南區中華西路一段76號', hours: '11:00 – 21:30', lat: 22.9762, lng: 120.1869, desc: '南台灣全新獨棟旗艦大店，融合台南府城文化與挑高閱讀美學空間。' },
  { id: 'es-s4', brand: '誠品書店', name: '誠品生活南紡店', area: 'south', areaLabel: '南部', region: '台南市東區', address: '台南市東區中華東路一段366號2F（南紡購物中心）', hours: '11:00 – 22:00', lat: 22.9909, lng: 120.2335, desc: '台南東區生活圈重要據點，提供親子共讀與多元人文設計選品。' },
  { id: 'es-s5', brand: '誠品書店', name: '誠品生活高雄大遠百店', area: 'south', areaLabel: '南部', region: '高雄市苓雅區', address: '高雄市苓雅區三多四路21號17F', hours: '週一~週四 11:00–21:30 / 週五~週日 11:00–22:00', lat: 22.6134, lng: 120.3041, desc: '位於大遠百17樓高空樓層，擁有俯瞰高雄港灣景致的開闊閱讀視野。' },
  { id: 'es-s6', brand: '誠品書店', name: '誠品生活義享店', area: 'south', areaLabel: '南部', region: '高雄市鼓山區', address: '高雄市鼓山區大順一路115號3F（義享時尚廣場）', hours: '週一~週五 11:00–22:00 / 週六~週日 10:30–22:00', lat: 22.6562, lng: 120.3065, desc: '北高雄凹子底生活圈大型書店，結合親子閱讀與生活風格選物。' },
  { id: 'es-s7', brand: '誠品書店', name: '誠品生活駁二', area: 'south', areaLabel: '南部', region: '高雄市鹽埕區', address: '高雄市鹽埕區大勇路3號C4倉庫', hours: '11:00 – 21:00', lat: 22.6198, lng: 120.2816, desc: '全台最靠近海港的倉庫書店，主打設計、攝影、南方海洋文化選書。' },
  { id: 'es-s8', brand: '誠品書店', name: '誠品書店 衛武營限定店', area: 'south', areaLabel: '南部', region: '高雄市鳳山區', address: '高雄市鳳山區三多一路1號3樓展覽廳', hours: '11:00 – 20:00', lat: 22.6225, lng: 120.3422, desc: '進駐世界最大單一屋頂劇院衛武營，聚焦表演藝術與音樂主題書籍。' },
  { id: 'es-s9', brand: '誠品書店', name: '誠品生活屏東店', area: 'south', areaLabel: '南部', region: '屏東縣屏東市', address: '屏東縣屏東市中正路72號5F（屏東太平洋百貨）', hours: '週一~週五 11:00–22:00 / 週六~週日 10:30–22:00', lat: 22.6736, lng: 120.4882, desc: '深耕屏東市區二十餘年的閱讀據點，陪伴南台灣讀者探索知識。' },
  { id: 'es-s10', brand: '誠品書店', name: '誠品書店 屏東總圖限定店', area: 'south', areaLabel: '南部', region: '屏東縣屏東市', address: '屏東縣屏東市大連路69號', hours: '10:30 – 19:00（週一休館）', lat: 22.6778, lng: 120.4998, desc: '坐落於森林圖書館屏東縣立圖書館總館內，享受綠意環繞的閱讀時光。' },

  { id: 'ks-s1', brand: '金石堂書店', name: '金石堂 左營店', area: 'south', areaLabel: '南部', region: '高雄市左營區', address: '高雄市左營區站前北路1號3樓（環球新左營車站店）', hours: '11:00 – 21:30', lat: 22.6874, lng: 120.3075, desc: '位於高鐵左營站與台鐵共構商場，旅人候車與通勤選書的最佳去處。' },
  { id: 'ks-s2', brand: '金石堂書店', name: '金石堂 左新店', area: 'south', areaLabel: '南部', region: '高雄市左營區', address: '高雄市左營區高鐵路115號B2（新光三越彩虹市集）', hours: '11:00 – 22:00', lat: 22.6881, lng: 120.3094, desc: '位於新光三越左營店彩虹市集B2，精選暢銷新書、漫畫與質感文具。' },
  { id: 'ks-s3', brand: '金石堂書店', name: '金石堂 義大店', area: 'south', areaLabel: '南部', region: '高雄市大樹區', address: '高雄市大樹區學城路一段12號C區B1（義大世界）', hours: '11:00 – 22:00', lat: 22.7302, lng: 120.4021, desc: '位於義大世界購物廣場，結合休閒娛樂與親子童書閱讀空間。' },
  { id: 'ks-s4', brand: '金石堂書店', name: '金石堂 夢時代店', area: 'south', areaLabel: '南部', region: '高雄市前鎮區', address: '高雄市前鎮區中華五路789號5樓（統一夢時代）', hours: '週一~週四 11:00–22:00 / 週五~週日 10:30–22:30', lat: 22.5951, lng: 120.3069, desc: '高雄大型旗艦門市，不定期舉辦作家簽書會與親子說故事活動。' },
  { id: 'ks-s5', brand: '金石堂書店', name: '金石堂 草衙店', area: 'south', areaLabel: '南部', region: '高雄市前鎮區', address: '高雄市前鎮區中安路1-1號大道東3樓（SKM Park）', hours: '11:00 – 21:30', lat: 22.5826, lng: 120.3292, desc: '位於草衙道 SKM Park Outlets，打造美式休閒風格的閱讀選物空間。' },

  // ==================== 東部（花蓮、台東） ====================
  { id: 'es-e1', brand: '誠品書店', name: '誠品生活花蓮遠百店', area: 'east', areaLabel: '東部', region: '花蓮縣花蓮市', address: '花蓮縣花蓮市和平路581號2F（遠東百貨花蓮店）', hours: '11:00 – 21:30', lat: 23.9781, lng: 121.6001, desc: '東台灣指標性大型連鎖書店，結合花東風土選書、文創選物與藝文空間。' },
  { id: 'es-e2', brand: '誠品書店', name: '誠品生活台東店（台東故事館）', area: 'east', areaLabel: '東部', region: '台東縣台東市', address: '台東縣台東市博愛路478號', hours: '10:30 – 21:30', lat: 22.7556, lng: 121.1481, desc: '由日治時期地政事務所歷史建築改建，融合老屋木造氛圍與台東特色選書。' },
];

let bookstoreMapInstance = null;
let bookstoreMarkersMap = {};
let selectedBookstoreBrand = 'all';
let selectedBookstoreArea = 'all';

function initBookstoreMap() {
  const mapEl = document.getElementById('bookstore-map');
  if (!mapEl) return;

  if (typeof L === 'undefined') {
    mapEl.innerHTML = '<div class="p-4 text-center text-danger small fw-bold">⚠️ 地圖套件載入失敗，請檢查網路連線。</div>';
    return;
  }

  if (!bookstoreMapInstance) {
    bookstoreMapInstance = L.map('bookstore-map').setView([23.6, 121.0], 7);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Tiles &copy; Esri &mdash; Source: Esri, HERE, Garmin, USGS, Intermap, INCREMENT P, NRCAN, Esri Japan, METI, Esri China (Hong Kong), &copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(bookstoreMapInstance);
  }

  renderBookstoreList();

  setTimeout(() => {
    if (bookstoreMapInstance) bookstoreMapInstance.invalidateSize();
  }, 250);
}

function setBookstoreBrand(brand) {
  selectedBookstoreBrand = brand;
  document.querySelectorAll('.store-brand-pill').forEach((btn) => {
    const isAct = btn.dataset.storeBrand === brand;
    btn.className = isAct
      ? 'store-brand-pill active btn btn-sm px-3 py-1 rounded-3 fw-semibold text-nowrap bg-forest text-white border-0'
      : 'store-brand-pill btn btn-sm px-3 py-1 rounded-3 fw-semibold text-nowrap bg-paper border border-line text-ink';
  });
  renderBookstoreList();
}

function setBookstoreCategory(area) {
  selectedBookstoreArea = area;
  document.querySelectorAll('.store-cat-pill').forEach((btn) => {
    const isAct = btn.dataset.storeCat === area;
    btn.className = isAct
      ? 'store-cat-pill active btn btn-sm px-3 py-1 rounded-3 fw-semibold text-nowrap bg-forest text-white border-0'
      : 'store-cat-pill btn btn-sm px-3 py-1 rounded-3 fw-semibold text-nowrap bg-paper border border-line text-ink';
  });
  renderBookstoreList();
}

function resetBookstoreFilters() {
  setBookstoreBrand('all');
  setBookstoreCategory('all');
}

function focusBookstoreOnMap(storeId) {
  const store = BOOKSTORES_DATA.find((s) => s.id === storeId);
  const marker = bookstoreMarkersMap[storeId];
  if (!store || !bookstoreMapInstance || !marker) return;

  document.getElementById('bookstore-map')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  bookstoreMapInstance.flyTo([store.lat, store.lng], 15, { duration: 0.8 });
  marker.openPopup();
  showToast(`已定位至「${store.name}」`, '📍');
}

function renderBookstoreList() {
  const container = document.getElementById('bookstore-list-container');
  const countBadge = document.getElementById('bookstore-result-count');
  if (!container) return;

  Object.values(bookstoreMarkersMap).forEach((m) => m.remove());
  bookstoreMarkersMap = {};

  const filtered = BOOKSTORES_DATA.filter((s) => {
    const matchBrand = selectedBookstoreBrand === 'all' || s.brand === selectedBookstoreBrand;
    const matchArea = selectedBookstoreArea === 'all' || s.area === selectedBookstoreArea;
    return matchBrand && matchArea;
  });

  if (countBadge) countBadge.textContent = `共 ${filtered.length} 間門市`;

  const bounds = [];
  filtered.forEach((store) => {
    if (bookstoreMapInstance) {
      const marker = L.marker([store.lat, store.lng]).addTo(bookstoreMapInstance);
      marker.bindPopup(`
        <div style="min-width: 190px;">
          <span style="font-size: 11px; font-weight: 700; color: ${store.brand === '誠品書店' ? '#1B4332' : '#B45309'};">[${escapeHTML(store.brand)}]</span><br/>
          <strong>${escapeHTML(store.name)}</strong><br/>
          <span style="font-size: 12px; color: #64748b;">${escapeHTML(store.address)}</span><br/>
          <span style="font-size: 11px; color: #1B4332;">🕒 ${escapeHTML(store.hours)}</span>
        </div>
      `);
      bookstoreMarkersMap[store.id] = marker;
      bounds.push([store.lat, store.lng]);
    }
  });

  if (bounds.length > 0 && bookstoreMapInstance) {
    bookstoreMapInstance.fitBounds(bounds, { padding: [35, 35], maxZoom: 13 });
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="col-12">
        <div class="bg-card border border-line rounded-4 p-5 text-center">
          <div class="fs-2 mb-2">🗺️</div>
          <h3 class="font-serif-tc fs-6 fw-bold text-ink mb-1">此組合目前沒有實體門市據點</h3>
          <p class="small text-muted-custom mb-3">試試切換其他地區，或查看該品牌的全部據點。</p>
          <button type="button" onclick="resetBookstoreFilters()" class="btn btn-sm btn-forest px-4 py-2 rounded-3 fw-semibold">
            顯示全部門市
          </button>
        </div>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered
    .map((store) => {
      const isEslite = store.brand === '誠品書店';
      const brandBadgeClass = isEslite
        ? 'bg-forest-pale text-forest border-forest-30'
        : 'bg-amberwarm-light-60 text-amber-900 border-amberwarm-border-60';

      return `
      <div class="col">
        <article class="book-card-item book-card-hover h-100 shadow-sm d-flex flex-column justify-content-between">
          <div onclick="focusBookstoreOnMap('${store.id}')" class="p-4" style="cursor: pointer;">
            <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
              <div class="d-flex align-items-center gap-1">
                <span class="fw-bold px-2 py-1 rounded border ${brandBadgeClass}" style="font-size: 11px;">${escapeHTML(store.brand)}</span>
                <span class="fw-semibold px-2 py-1 rounded bg-paper border border-line text-muted-custom" style="font-size: 11px;">${escapeHTML(store.areaLabel)}</span>
              </div>
              <span class="small text-muted-custom fw-medium">📍 ${escapeHTML(store.region)}</span>
            </div>

            <h3 class="book-card-title font-serif-tc fw-bold fs-6 text-ink lh-sm mb-2">
              ${escapeHTML(store.name)}
            </h3>
            <p class="small text-muted-custom lh-base line-clamp-3 mb-3">
              ${escapeHTML(store.desc)}
            </p>

            <div class="small text-ink-90 d-flex flex-column gap-1" style="font-size: 12px;">
              <span class="text-truncate">🏠 ${escapeHTML(store.address)}</span>
              <span>🕒 ${escapeHTML(store.hours)}</span>
            </div>
          </div>

          <div class="card-footer-seek card-footer px-4 py-3 bg-paper-60 border-top border-line d-flex align-items-center justify-content-between gap-2">
            <a
              href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(store.name + ' ' + store.address)}"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn-sm fw-semibold px-3 py-1 rounded-3 bg-card border border-line text-ink text-decoration-none"
              style="font-size: 12px;"
            >
              Google 導航 ↗
            </a>

            <button
              type="button"
              onclick="focusBookstoreOnMap('${store.id}')"
              class="accent-link btn btn-sm border-0 fw-semibold text-forest px-2 py-1 rounded-3"
              style="font-size: 12px;"
            >
              定位地圖 →
            </button>
          </div>
        </article>
      </div>
    `;
    })
    .join('');
}

// ==================== 13. 初始化啟動 ====================
document.addEventListener('DOMContentLoaded', () => {
  initAutoNightMode();
  renderAuthHeader();
  updateWishlistBadges();

  const urlParams = new URLSearchParams(window.location.search);
  const initialView = document.body.dataset.page || 'home';
  currentView = initialView;
  updateNavButtonsStyle();

  if (initialView === 'home') {
    renderHome();
  } else if (initialView === 'search') {
    const qParam = urlParams.get('q');
    const focusParam = urlParams.get('focus') === '1';
    const input = document.getElementById('catalog-search-input');
    if (qParam && input) input.value = qParam;
    renderCatalog(true);
    if (focusParam) {
      setTimeout(() => document.getElementById('catalog-search-input')?.focus(), 80);
    }
  } else if (initialView === 'detail') {
    const idParam = urlParams.get('id');
    if (idParam) activeBookId = idParam;
    renderDetail(activeBookId);
  } else if (initialView === 'review') {
    const bookParam = urlParams.get('bookId');
    if (bookParam) activeBookId = bookParam;
    initReviewPage();
  } else if (initialView === 'wishlist') {
    renderWishlist();
  } else if (initialView === 'map') {
    initBookstoreMap();
  }
});
