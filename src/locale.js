// Locale + currency pairing. Language selection determines display currency;
// analysis stays canonical in USD. FX rates are fixed reference values for
// offline display only — no network call is ever made here.

export const DEFAULT_LOCALE = 'zh-CN';

const EN = {
  language: 'Language', source: 'Source', auto: 'auto · detect all', since: 'Since',
  scanLocal: 'Scan local', scanDirectory: 'Scan directory', pickDirectory: 'Choose directory',
  exportJson: 'Export JSON', exportSvg: 'Export SVG', scanning: 'Scanning…', directory: 'Directory',
  selectedDir: 'Directory selected. Click "Scan directory"; auto tries every source.',
  exported: 'Exported privacy-safe report: ',
  noFiles: 'no matching logs in this directory (wrong source?)',
  empty: 'logs found but no billable records', readError: 'log read failed',
  invalidPrice: 'invalid price table', missingPrice: 'price table missing',
  unestimable: 'cost is not estimable', notIncluded: 'excluded from total',
  title: 'My AI coding bill', subtitle: 'local cost microscope', scanned: 'scanned',
  sessions: 'sessions', requests: 'requests', billableRequests: 'billable requests',
  totalSpend: 'TOTAL SPEND', input: 'input', cacheWrite: 'cache write', cacheRead: 'cache read',
  output: 'output', cacheHit: 'cache hit', higherCheaper: 'higher = cheaper',
  byModel: 'BY MODEL', model: 'model', req: 'req', tokens: 'tokens', cost: 'cost',
  unpriced: 'no price for', noPriceHint: 'pass --prices to add', unestimableList: 'cost not estimable',
  byProject: 'TOP PROJECTS', mostExpensive: 'MOST EXPENSIVE REQUESTS',
  footer: 'all data stayed on this machine. no network, no upload.',
  shareCard: 'privacy-safe share card', days: 'days', topModel: 'top model', topShare: 'cost share',
  privateNote: 'aggregate numbers only · no paths, projects or session ids',
  currencyNote: 'FX rates are fixed offline references',
};

const ZH = {
  ...EN,
  language: '语言', source: '来源', auto: 'auto · 自动探测', since: '起始日期',
  scanLocal: '扫描本机', scanDirectory: '扫描目录', pickDirectory: '选择目录',
  exportJson: '导出 JSON', exportSvg: '导出 SVG', scanning: '扫描中…', directory: '目录',
  selectedDir: '已选择目录，请点击「扫描目录」；auto 模式会尝试该目录下的所有来源。',
  exported: '已导出脱敏报告：', noFiles: '目录中没有匹配的日志（可能选错来源）',
  empty: '日志存在但没有计费记录', readError: '日志读取失败',
  invalidPrice: '价格表无效', missingPrice: '价格表缺少', unestimable: '费用不可估算',
  notIncluded: '未纳入总费用', title: '我的 AI 编码账单', subtitle: '本地费用显微镜',
  scanned: '已扫描', sessions: '会话', requests: '请求', billableRequests: '计费请求',
  totalSpend: '总花费', input: '输入', cacheWrite: '缓存写入', cacheRead: '缓存读取', output: '输出',
  cacheHit: '缓存命中', higherCheaper: '越高越省钱', byModel: '按模型', model: '模型', req: '请求',
  tokens: 'Token', cost: '费用', unpriced: '无法估算费用', noPriceHint: '用 --prices 添加定价',
  unestimableList: '无法估算费用', byProject: '按项目', mostExpensive: '最贵请求',
  footer: '数据仅在本机统计，不联网、不上传', shareCard: '脱敏分享卡片', days: '天数',
  topModel: '主力模型', topShare: '花费占比', privateNote: '仅汇总数字 · 不含路径、项目或会话 ID',
  currencyNote: '汇率为离线参考值',
};

const ZH_TW = {
  ...EN,
  language: '語言', source: '來源', auto: 'auto · 自動偵測', since: '起始日期',
  scanLocal: '掃描本機', scanDirectory: '掃描目錄', pickDirectory: '選擇目錄',
  exportJson: '匯出 JSON', exportSvg: '匯出 SVG', scanning: '掃描中…', directory: '目錄',
  selectedDir: '已選擇目錄，請點擊「掃描目錄」；auto 模式會嘗試該目錄下的所有來源。',
  exported: '已匯出去識別化報告：', noFiles: '目錄中沒有符合的日誌（可能選錯來源）',
  empty: '有日誌但沒有計費記錄', readError: '日誌讀取失敗',
  invalidPrice: '價格表無效', missingPrice: '價格表缺少', unestimable: '費用無法估算',
  notIncluded: '未計入總費用', title: '我的 AI 編碼帳單', subtitle: '本地成本顯微鏡',
  scanned: '已掃描', sessions: '工作階段', requests: '請求', billableRequests: '計費請求',
  totalSpend: '總花費', input: '輸入', cacheWrite: '快取寫入', cacheRead: '快取讀取', output: '輸出',
  cacheHit: '快取命中率', higherCheaper: '越高越省錢', byModel: '依模型', model: '模型', req: '請求數',
  tokens: 'Token', cost: '費用', unpriced: '無法估算費用', noPriceHint: '使用 --prices 新增定價',
  unestimableList: '無法估算費用', byProject: '熱門專案', mostExpensive: '最貴請求',
  footer: '資料僅在本機統計，不連線、不上傳', shareCard: '去識別化分享卡片', days: '天數',
  topModel: '主力模型', topShare: '花費占比', privateNote: '僅彙總數字 · 不含路徑、專案或工作階段 ID',
  currencyNote: '匯率為離線參考值',
};

const JA = {
  ...EN,
  language: '言語', source: 'ソース', auto: 'auto · 自動検出', since: '開始日',
  scanLocal: 'ローカルをスキャン', scanDirectory: 'ディレクトリをスキャン', pickDirectory: 'ディレクトリを選択',
  exportJson: 'JSON を書き出し', exportSvg: 'SVG を書き出し', scanning: 'スキャン中…', directory: 'ディレクトリ',
  selectedDir: 'ディレクトリを選択しました。「スキャン」を押してください。auto は全ソースを試します。',
  exported: '匿名化レポートを書き出しました：', noFiles: '一致するログがありません（ソース選択違いの可能性）',
  empty: 'ログはありますが課金レコードがありません', readError: 'ログの読み取りに失敗しました',
  invalidPrice: '価格表が無効です', missingPrice: '価格表に不足項目があります', unestimable: '費用を算出できません',
  notIncluded: '合計に含みません', title: 'AI コーディング料金レポート', subtitle: 'ローカルコスト顕微鏡',
  scanned: 'スキャン済み', sessions: 'セッション', requests: 'リクエスト', billableRequests: '課金リクエスト',
  totalSpend: '合計費用', input: '入力', cacheWrite: 'キャッシュ書き込み', cacheRead: 'キャッシュ読み取り', output: '出力',
  cacheHit: 'キャッシュ命中率', higherCheaper: '高いほど安い', byModel: 'モデル別', model: 'モデル', req: '件数',
  tokens: 'トークン', cost: '費用', unpriced: '価格未設定', noPriceHint: '--prices で追加してください',
  unestimableList: '費用を算出できません', byProject: 'プロジェクト別', mostExpensive: '最も高価なリクエスト',
  footer: 'データはこの端末内のみ。ネットワーク送信なし。', shareCard: '匿名化シェアカード', days: '日数',
  topModel: '主力モデル', topShare: '費用占比', privateNote: '集計値のみ · パス、プロジェクト、セッション ID を含みません',
  currencyNote: '為替レートはオフライン参考値です',
};

const KO = {
  ...EN,
  language: '언어', source: '소스', auto: 'auto · 자동 감지', since: '시작 날짜',
  scanLocal: '로컬 스캔', scanDirectory: '디렉터리 스캔', pickDirectory: '디렉터리 선택',
  exportJson: 'JSON 내보내기', exportSvg: 'SVG 내보내기', scanning: '스캔 중…', directory: '디렉터리',
  selectedDir: '디렉터리를 선택했습니다. "스캔"을 누르세요. auto는 모든 소스를 시도합니다.',
  exported: '개인정보 제거 보고서 내보냄: ', noFiles: '일치하는 로그가 없습니다(소스를 잘못 선택했을 수 있음)',
  empty: '로그는 있지만 과금 기록이 없습니다', readError: '로그 읽기 실패',
  invalidPrice: '가격표가 잘못되었습니다', missingPrice: '가격표 누락', unestimable: '비용을 추정할 수 없습니다',
  notIncluded: '합계에서 제외됨', title: '내 AI 코딩 요금 명세서', subtitle: '로컬 비용 현미경',
  scanned: '스캔됨', sessions: '세션', requests: '요청', billableRequests: '과금 요청',
  totalSpend: '총 지출', input: '입력', cacheWrite: '캐시 쓰기', cacheRead: '캐시 읽기', output: '출력',
  cacheHit: '캐시 적중률', higherCheaper: '높을수록 저렴', byModel: '모델별', model: '모델', req: '건수',
  tokens: '토큰', cost: '비용', unpriced: '가격 미설정', noPriceHint: '--prices 로 추가하세요',
  unestimableList: '비용 추정 불가', byProject: '프로젝트별', mostExpensive: '가장 비싼 요청',
  footer: '데이터는 이 기기에만 있습니다. 네트워크 없음, 업로드 없음.', shareCard: '개인정보 보호 공유 카드',
  days: '일수', topModel: '주력 모델', topShare: '비용 비중', privateNote: '집계 수치만 · 경로, 프로젝트, 세션 ID 없음',
  currencyNote: '환율은 오프라인 기준값입니다',
};

const FR = {
  ...EN,
  language: 'Langue', source: 'Source', auto: 'auto · détection', since: 'Depuis',
  scanLocal: 'Analyser local', scanDirectory: 'Analyser dossier', pickDirectory: 'Choisir un dossier',
  exportJson: 'Exporter JSON', exportSvg: 'Exporter SVG', scanning: 'Analyse…', directory: 'Dossier',
  selectedDir: 'Dossier sélectionné. Cliquez sur « Analyser » ; auto essaie toutes les sources.',
  exported: 'Rapport anonymisé exporté : ', noFiles: 'aucun journal correspondant (source peut-être erronée)',
  empty: 'journaux présents mais aucune entrée facturable', readError: 'échec de lecture du journal',
  invalidPrice: 'barème invalide', missingPrice: 'barème incomplet', unestimable: 'coût non estimable',
  notIncluded: 'exclu du total', title: 'Ma facture de code IA', subtitle: 'microscope de coût local',
  scanned: 'analysés', sessions: 'sessions', requests: 'requêtes', billableRequests: 'requêtes facturables',
  totalSpend: 'DÉPENSE TOTALE', input: 'entrée', cacheWrite: 'écriture cache', cacheRead: 'lecture cache', output: 'sortie',
  cacheHit: 'taux de cache', higherCheaper: 'plus élevé = moins cher', byModel: 'PAR MODÈLE', model: 'modèle',
  req: 'req', tokens: 'jetons', cost: 'coût', unpriced: 'prix manquant pour', noPriceHint: 'ajoutez avec --prices',
  unestimableList: 'coût non estimable', byProject: 'PAR PROJET', mostExpensive: 'REQUÊTES LES PLUS CHÈRES',
  footer: 'données restées sur cet appareil. aucun réseau, aucun envoi.', shareCard: 'carte de partage anonymisée',
  days: 'jours', topModel: 'modèle principal', topShare: 'part du coût',
  privateNote: 'agrégats uniquement · aucun chemin, projet ou ID de session', currencyNote: 'taux de change fixes hors ligne',
};

const DE = {
  ...EN,
  language: 'Sprache', source: 'Quelle', auto: 'auto · automatisch erkennen', since: 'Seit',
  scanLocal: 'Lokal scannen', scanDirectory: 'Verzeichnis scannen', pickDirectory: 'Verzeichnis wählen',
  exportJson: 'JSON exportieren', exportSvg: 'SVG exportieren', scanning: 'Scannt…', directory: 'Verzeichnis',
  selectedDir: 'Verzeichnis ausgewählt. Auf "Scannen" klicken; auto versucht alle Quellen.',
  exported: 'Anonymisierter Bericht exportiert: ', noFiles: 'keine passenden Logs (falsche Quelle?)',
  empty: 'Logs vorhanden, aber keine abrechenbaren Einträge', readError: 'Log konnte nicht gelesen werden',
  invalidPrice: 'Preistabelle ungültig', missingPrice: 'Preistabelle unvollständig', unestimable: 'Kosten nicht schätzbar',
  notIncluded: 'nicht in Gesamtsumme enthalten', title: 'Meine KI-Coding-Rechnung', subtitle: 'lokales Kostenmikroskop',
  scanned: 'gescannt', sessions: 'Sitzungen', requests: 'Anfragen', billableRequests: 'abrechenbare Anfragen',
  totalSpend: 'GESAMTAUSGABEN', input: 'Eingabe', cacheWrite: 'Cache-Schreiben', cacheRead: 'Cache-Lesen', output: 'Ausgabe',
  cacheHit: 'Cache-Treffer', higherCheaper: 'höher = günstiger', byModel: 'NACH MODELL', model: 'Modell', req: 'Anfr.',
  tokens: 'Token', cost: 'Kosten', unpriced: 'kein Preis für', noPriceHint: 'mit --prices hinzufügen',
  unestimableList: 'Kosten nicht schätzbar', byProject: 'NACH PROJEKT', mostExpensive: 'TEUERSTE ANFRAGEN',
  footer: 'alle Daten blieben auf diesem Gerät. kein Netzwerk, kein Upload.', shareCard: 'anonymisierte Share-Karte',
  days: 'Tage', topModel: 'Hauptmodell', topShare: 'Kostenanteil',
  privateNote: 'nur aggregate Zahlen · keine Pfade, Projekte oder Session-IDs', currencyNote: 'feste Offline-Wechselkurse',
};

const IT = {
  ...EN,
  language: 'Lingua', source: 'Sorgente', auto: 'auto · rileva tutto', since: 'Dal',
  scanLocal: 'Scansiona locale', scanDirectory: 'Scansiona cartella', pickDirectory: 'Scegli cartella',
  exportJson: 'Esporta JSON', exportSvg: 'Esporta SVG', scanning: 'Scansione…', directory: 'Cartella',
  selectedDir: 'Cartella selezionata. Clicca "Scansiona"; auto prova tutte le sorgenti.',
  exported: 'Report anonimizzato esportato: ', noFiles: 'nessun log corrispondente (sorgente sbagliata?)',
  empty: 'log presenti ma nessuna voce fatturabile', readError: 'lettura log non riuscita',
  invalidPrice: 'tabella prezzi non valida', missingPrice: 'tabella prezzi incompleta', unestimable: 'costo non stimabile',
  notIncluded: 'escluso dal totale', title: 'La mia fattura di coding AI', subtitle: 'microscopio dei costi locale',
  scanned: 'scansionati', sessions: 'sessioni', requests: 'richieste', billableRequests: 'richieste fatturabili',
  totalSpend: 'SPESA TOTALE', input: 'input', cacheWrite: 'scrittura cache', cacheRead: 'lettura cache', output: 'output',
  cacheHit: 'cache hit', higherCheaper: 'più alto = più economico', byModel: 'PER MODELLO', model: 'modello', req: 'rich.',
  tokens: 'token', cost: 'costo', unpriced: 'prezzo mancante per', noPriceHint: 'aggiungi con --prices',
  unestimableList: 'costo non stimabile', byProject: 'PER PROGETTO', mostExpensive: 'RICHIESTE PIÙ COSTOSE',
  footer: 'tutti i dati restano su questo dispositivo. nessuna rete, nessun upload.', shareCard: 'card di condivisione anonimizzata',
  days: 'giorni', topModel: 'modello principale', topShare: 'quota di costo',
  privateNote: 'solo aggregati · nessun percorso, progetto o ID sessione', currencyNote: 'cambi fissi offline',
};

const ES = {
  ...EN,
  language: 'Idioma', source: 'Fuente', auto: 'auto · detectar todo', since: 'Desde',
  scanLocal: 'Escanear local', scanDirectory: 'Escanear carpeta', pickDirectory: 'Elegir carpeta',
  exportJson: 'Exportar JSON', exportSvg: 'Exportar SVG', scanning: 'Escaneando…', directory: 'Carpeta',
  selectedDir: 'Carpeta seleccionada. Pulse "Escanear"; auto prueba todas las fuentes.',
  exported: 'Informe anonimizado exportado: ', noFiles: 'no hay registros coincidentes (¿fuente incorrecta?)',
  empty: 'hay registros pero ningún cargo facturable', readError: 'falló la lectura del registro',
  invalidPrice: 'tabla de precios no válida', missingPrice: 'tabla de precios incompleta', unestimable: 'coste no estimable',
  notIncluded: 'excluido del total', title: 'Mi factura de programación con IA', subtitle: 'microscopio de costes local',
  scanned: 'escaneados', sessions: 'sesiones', requests: 'solicitudes', billableRequests: 'solicitudes facturables',
  totalSpend: 'GASTO TOTAL', input: 'entrada', cacheWrite: 'escritura caché', cacheRead: 'lectura caché', output: 'salida',
  cacheHit: 'aciertos caché', higherCheaper: 'más alto = más barato', byModel: 'POR MODELO', model: 'modelo', req: 'solic.',
  tokens: 'tokens', cost: 'coste', unpriced: 'sin precio para', noPriceHint: 'añadir con --prices',
  unestimableList: 'coste no estimable', byProject: 'POR PROYECTO', mostExpensive: 'SOLICITUDES MÁS CARAS',
  footer: 'todos los datos permanecen aquí. sin red, sin subida.', shareCard: 'tarjeta anonimizada',
  days: 'días', topModel: 'modelo principal', topShare: 'cuota de coste',
  privateNote: 'solo agregados · sin rutas, proyectos ni IDs de sesión', currencyNote: 'tipos de cambio fijos sin conexión',
};

const PT = {
  ...EN,
  language: 'Idioma', source: 'Fonte', auto: 'auto · detetar tudo', since: 'Desde',
  scanLocal: 'Analisar local', scanDirectory: 'Analisar pasta', pickDirectory: 'Escolher pasta',
  exportJson: 'Exportar JSON', exportSvg: 'Exportar SVG', scanning: 'A analisar…', directory: 'Pasta',
  selectedDir: 'Pasta selecionada. Clique em "Analisar"; auto experimenta todas as fontes.',
  exported: 'Relatório anonimizado exportado: ', noFiles: 'sem registos correspondentes (fonte errada?)',
  empty: 'há registos mas nada facturável', readError: 'falha ao ler o registo',
  invalidPrice: 'tabela de preços inválida', missingPrice: 'tabela de preços incompleta', unestimable: 'custo não estimável',
  notIncluded: 'excluído do total', title: 'A minha fatura de programação com IA', subtitle: 'microscópio de custos local',
  scanned: 'analisados', sessions: 'sessões', requests: 'pedidos', billableRequests: 'pedidos faturáveis',
  totalSpend: 'DESPESA TOTAL', input: 'entrada', cacheWrite: 'escrita cache', cacheRead: 'leitura cache', output: 'saída',
  cacheHit: 'acertos cache', higherCheaper: 'mais alto = mais barato', byModel: 'POR MODELO', model: 'modelo', req: 'ped.',
  tokens: 'tokens', cost: 'custo', unpriced: 'sem preço para', noPriceHint: 'adicionar com --prices',
  unestimableList: 'custo não estimável', byProject: 'POR PROJETO', mostExpensive: 'PEDIDOS MAIS CAROS',
  footer: 'todos os dados ficam neste dispositivo. sem rede, sem envio.', shareCard: 'cartão partilhado anonimizado',
  days: 'dias', topModel: 'modelo principal', topShare: 'parte do custo',
  privateNote: 'apenas agregados · sem caminhos, projetos ou IDs de sessão', currencyNote: 'taxas de câmbio fixas offline',
};

const VI = {
  ...EN,
  language: 'Ngôn ngữ', source: 'Nguồn', auto: 'auto · tự phát hiện', since: 'Từ ngày',
  scanLocal: 'Quét máy này', scanDirectory: 'Quét thư mục', pickDirectory: 'Chọn thư mục',
  exportJson: 'Xuất JSON', exportSvg: 'Xuất SVG', scanning: 'Đang quét…', directory: 'Thư mục',
  selectedDir: 'Đã chọn thư mục. Nhấn "Quét"; auto sẽ thử mọi nguồn.',
  exported: 'Đã xuất báo cáo ẩn danh: ', noFiles: 'không có nhật ký phù hợp (có thể chọn sai nguồn)',
  empty: 'có nhật ký nhưng không có bản ghi tính phí', readError: 'đọc nhật ký thất bại',
  invalidPrice: 'bảng giá không hợp lệ', missingPrice: 'bảng giá thiếu', unestimable: 'không thể ước tính chi phí',
  notIncluded: 'không tính vào tổng', title: 'Hóa đơn lập trình AI của tôi', subtitle: 'kính hiển vi chi phí cục bộ',
  scanned: 'đã quét', sessions: 'phiên', requests: 'yêu cầu', billableRequests: 'yêu cầu tính phí',
  totalSpend: 'TỔNG CHI PHÍ', input: 'đầu vào', cacheWrite: 'ghi cache', cacheRead: 'đọc cache', output: 'đầu ra',
  cacheHit: 'tỷ lệ cache', higherCheaper: 'cao hơn = rẻ hơn', byModel: 'THEO MÔ HÌNH', model: 'mô hình', req: 'yêu cầu',
  tokens: 'token', cost: 'chi phí', unpriced: 'chưa có giá cho', noPriceHint: 'thêm bằng --prices',
  unestimableList: 'không thể ước tính chi phí', byProject: 'THEO DỰ ÁN', mostExpensive: 'YÊU CẦU ĐẮT NHẤT',
  footer: 'dữ liệu chỉ ở máy này. không mạng, không tải lên.', shareCard: 'thẻ chia sẻ ẩn danh',
  days: 'số ngày', topModel: 'mô hình chính', topShare: 'tỷ trọng chi phí',
  privateNote: 'chỉ số tổng hợp · không đường dẫn, dự án hay ID phiên', currencyNote: 'tỷ giá cố định ngoại tuyến',
};

const ID = {
  ...EN,
  language: 'Bahasa', source: 'Sumber', auto: 'auto · deteksi semua', since: 'Sejak',
  scanLocal: 'Pindai lokal', scanDirectory: 'Pindai folder', pickDirectory: 'Pilih folder',
  exportJson: 'Ekspor JSON', exportSvg: 'Ekspor SVG', scanning: 'Memindai…', directory: 'Folder',
  selectedDir: 'Folder dipilih. Klik "Pindai"; auto mencoba semua sumber.',
  exported: 'Laporan anonim diekspor: ', noFiles: 'tidak ada log cocok (mungkin sumber salah)',
  empty: 'ada log tetapi tidak ada catatan berbayar', readError: 'gagal membaca log',
  invalidPrice: 'tabel harga tidak valid', missingPrice: 'tabel harga kurang', unestimable: 'biaya tidak dapat diperkirakan',
  notIncluded: 'tidak termasuk total', title: 'Tagihan coding AI saya', subtitle: 'mikroskop biaya lokal',
  scanned: 'dipindai', sessions: 'sesi', requests: 'permintaan', billableRequests: 'permintaan berbayar',
  totalSpend: 'TOTAL PENGELUARAN', input: 'input', cacheWrite: 'tulis cache', cacheRead: 'baca cache', output: 'output',
  cacheHit: 'cache hit', higherCheaper: 'lebih tinggi = lebih murah', byModel: 'PER MODEL', model: 'model', req: 'permint.',
  tokens: 'token', cost: 'biaya', unpriced: 'harga tidak tersedia untuk', noPriceHint: 'tambahkan dengan --prices',
  unestimableList: 'biaya tidak dapat diperkirakan', byProject: 'PER PROYEK', mostExpensive: 'PERMINTAAN TERMAHAL',
  footer: 'data tetap di perangkat ini. tanpa jaringan, tanpa unggah.', shareCard: 'kartu berbagi anonim',
  days: 'hari', topModel: 'model utama', topShare: 'bagian biaya',
  privateNote: 'hanya agregat · tanpa path, proyek, atau ID sesi', currencyNote: 'kurs tetap offline',
};

export const LOCALES = {
  'zh-CN': { code: 'zh-CN', label: '简体中文 · ¥ CNY', currency: 'CNY', intlLocale: 'zh-CN', rate: 7.2, strings: ZH },
  'zh-TW': { code: 'zh-TW', label: '繁體中文 · NT$ TWD', currency: 'TWD', intlLocale: 'zh-TW', rate: 32.5, strings: ZH_TW },
  'en-US': { code: 'en-US', label: 'English · $ USD', currency: 'USD', intlLocale: 'en-US', rate: 1, strings: EN },
  'ja-JP': { code: 'ja-JP', label: '日本語 · ¥ JPY', currency: 'JPY', intlLocale: 'ja-JP', rate: 150, strings: JA },
  'ko-KR': { code: 'ko-KR', label: '한국어 · ₩ KRW', currency: 'KRW', intlLocale: 'ko-KR', rate: 1350, strings: KO },
  'fr-FR': { code: 'fr-FR', label: 'Français · € EUR', currency: 'EUR', intlLocale: 'fr-FR', rate: 0.92, strings: FR },
  'de-DE': { code: 'de-DE', label: 'Deutsch · € EUR', currency: 'EUR', intlLocale: 'de-DE', rate: 0.92, strings: DE },
  'it-IT': { code: 'it-IT', label: 'Italiano · € EUR', currency: 'EUR', intlLocale: 'it-IT', rate: 0.92, strings: IT },
  'es-ES': { code: 'es-ES', label: 'Español · € EUR', currency: 'EUR', intlLocale: 'es-ES', rate: 0.92, strings: ES },
  'pt-PT': { code: 'pt-PT', label: 'Português · € EUR', currency: 'EUR', intlLocale: 'pt-PT', rate: 0.92, strings: PT },
  'vi-VN': { code: 'vi-VN', label: 'Tiếng Việt · ₫ VND', currency: 'VND', intlLocale: 'vi-VN', rate: 25000, strings: VI },
  'id-ID': { code: 'id-ID', label: 'Bahasa Indonesia · Rp IDR', currency: 'IDR', intlLocale: 'id-ID', rate: 16000, strings: ID },
};

const ESTIMATED = {
  'zh-CN': '估算', 'zh-TW': '估算', 'en-US': 'estimated', 'ja-JP': '推定',
  'ko-KR': '추정', 'fr-FR': 'estimation', 'de-DE': 'Schätzung', 'it-IT': 'stima',
  'es-ES': 'estimación', 'pt-PT': 'estimativa', 'vi-VN': 'ước tính', 'id-ID': 'perkiraan',
};
for (const [code, text] of Object.entries(ESTIMATED)) {
  LOCALES[code].strings.estimated = text;
}

const ZERO_DECIMAL = new Set(['JPY', 'KRW', 'VND', 'IDR']);

export function resolveLocale(name = DEFAULT_LOCALE) {
  if (name && typeof name === 'object' && name.code) return name;
  return LOCALES[name] ?? LOCALES[DEFAULT_LOCALE];
}

export function localeOptions() {
  return Object.values(LOCALES).map((l) => ({ code: l.code, label: l.label, currency: l.currency }));
}

export function t(locale, key, vars = {}) {
  const loc = typeof locale === 'string' ? resolveLocale(locale) : locale;
  let text = loc.strings[key] ?? EN[key] ?? key;
  for (const [k, v] of Object.entries(vars)) text = text.replaceAll(`{${k}}`, String(v));
  return text;
}

export function convertUsd(usd, locale) {
  const loc = typeof locale === 'string' ? resolveLocale(locale) : locale;
  return Number(usd || 0) * loc.rate;
}

export function formatMoney(usd, locale) {
  const loc = typeof locale === 'string' ? resolveLocale(locale) : locale;
  const digits = ZERO_DECIMAL.has(loc.currency) ? 0 : 2;
  return new Intl.NumberFormat(loc.intlLocale, {
    style: 'currency', currency: loc.currency,
    minimumFractionDigits: digits, maximumFractionDigits: digits,
  }).format(convertUsd(usd, loc));
}
