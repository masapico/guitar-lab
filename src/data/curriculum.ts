/**
 * Vol.1 / Vol.2 の学習内容に沿った単元。
 * 説明文・目標・練習設定はすべてこのアプリのオリジナルで、教本の譜例や本文は含まない。
 *
 * basis: 主題が公開資料で確認できたか(docs/research.md 参照)
 *  - 'source'   … 出版社の紹介文・書誌の目次断片などで、その巻の主題として確認できた
 *  - 'inferred' … 教本の流れからアプリ側で補った。手元の本と順序や扱いが違う可能性がある
 */
export type Tool = 'exercise' | 'neck' | 'chords' | 'rhythm' | 'trainer'
export interface Practice {
  tool: Tool
  label: string
  minutes: number
  params: Record<string, string | number>
}
export interface Unit {
  id: string
  vol: 1 | 2
  group: string
  title: string
  basis: 'source' | 'inferred'
  summary: string
  points: string[]
  goals: string[]
  practice: Practice[]
}

type P = Practice['params']
const ex = (label: string, minutes: number, params: P): Practice => ({ tool: 'exercise', label, minutes, params })
const neck = (label: string, minutes: number, params: P): Practice => ({ tool: 'neck', label, minutes, params })
const chords = (label: string, minutes: number, params: P): Practice => ({ tool: 'chords', label, minutes, params })
const rhythm = (label: string, minutes: number, params: P): Practice => ({ tool: 'rhythm', label, minutes, params })
const trainer = (label: string, minutes: number, params: P): Practice => ({ tool: 'trainer', label, minutes, params })

export const UNITS: Unit[] = [
  {
    id: 'v1-01', vol: 1, group: '第1ポジション', basis: 'source',
    title: '調弦と C メジャーの音',
    summary: '開放弦と 1〜4 フレットだけで C メジャーを読みます。ここでの目的は速さではなく、五線の音と指板の場所を直接つなぐことです。',
    points: [
      '第1ポジションでは、フレット番号と左手の指番号が同じになります。',
      'ギターの楽譜は、実際に鳴る音より 1 オクターブ高く書かれます。',
      '最初は音名を声に出しながら。TAB に頼らず、迷ったら指板図で確かめます。',
    ],
    goals: ['開放弦 6 本の音名を五線上で即答できる', 'C メジャーを 6 弦から 1 弦まで止まらず往復できる', '4分音符の初見メロディを ♩=60 で最後まで弾ける'],
    practice: [
      trainer('五線の音を指板で探す', 5, { mode: 'read', key: 'C', pos: 1 }),
      ex('C メジャーの上下行', 5, { key: 'C', pos: 1, pattern: 'scale', value: '4', bpm: 60 }),
      ex('4分・2分音符の初見', 5, { key: 'C', pos: 1, pattern: 'melody', level: 1, bpm: 60 }),
    ],
  },
  {
    id: 'v1-02', vol: 1, group: '第1ポジション', basis: 'source',
    title: 'リズム伴奏のはじまり',
    summary: '単音の読譜と並行して、伴奏の右手を作ります。低音とコードを弾き分ける動きが、後のリズムギターの土台になります。',
    points: [
      '低音弦を弾いたら、残りの弦をひと振りで。2 つの動作を分けて考えます。',
      'コードを替えるときは、共通の指を残し、動く指だけを運びます。',
      '左手が間に合わなくても右手は止めません。',
    ],
    goals: ['C・F・G7 を拍を落とさずに替えられる', '低音 + コードの型を 2 分間続けられる', 'ワルツの型でも同じことができる'],
    practice: [
      chords('開放弦コードの形を確認', 4, { style: 'open' }),
      rhythm('低音 + コードで I–IV–V–I', 6, { style: 'bass', key: 'C', prog: '1451', bpm: 72 }),
      rhythm('ワルツの型', 4, { style: 'waltz', key: 'C', prog: '1451', bpm: 90 }),
    ],
  },
  {
    id: 'v1-03', vol: 1, group: '第1ポジション', basis: 'source',
    title: '休符・タイ・付点音符',
    summary: '音を出さない時間と伸ばす時間を正確に数えます。音程を固定した 1 音のリズム読みから入ると、課題がはっきりします。',
    points: [
      '休符も音符と同じように長さを数え、必要なら弦に触れて音を止めます。',
      '付点4分 + 8分は、8分を「1と2と」で数えて最後の「と」に置きます。',
      'タイの後ろの音は弾き直しません。拍だけ頭の中で鳴らします。',
    ],
    goals: ['8分と休符のリズムを手拍子で間違えずに打てる', '付点とタイを含む 8 小節を止まらず読める'],
    practice: [
      ex('リズム読み: 8分と休符', 5, { key: 'C', pos: 1, pattern: 'rhythm', level: 2, bpm: 66 }),
      ex('リズム読み: 付点とタイ', 5, { key: 'C', pos: 1, pattern: 'rhythm', level: 3, bpm: 66 }),
      ex('付点を含む初見', 5, { key: 'C', pos: 1, pattern: 'melody', level: 3, bpm: 60 }),
    ],
  },
  {
    id: 'v1-04', vol: 1, group: '第1ポジション', basis: 'source',
    title: 'G メジャーと E マイナー',
    summary: '調号の ♯ が 1 つ増えます。G メジャーと平行調の E マイナーは同じ音を使うので、主音の違いを耳で感じ取ります。',
    points: [
      'F はすべて F♯ です。弾き始める前に、指板上の F♯ をすべて指さします。',
      'E マイナーでは、ドミナントを作るために D が D♯ に上がることがあります。',
    ],
    goals: ['G メジャーを往復できる', 'E ナチュラルとハーモニック・マイナーの違いを弾き分けられる', '調号を見落とさず初見できる'],
    practice: [
      ex('G メジャーの上下行', 4, { key: 'G', pos: 1, pattern: 'scale', value: '8', bpm: 60 }),
      ex('E ハーモニック・マイナー', 4, { key: 'E', scale: 'harMinor', pos: 1, pattern: 'scale', value: '8', bpm: 56 }),
      ex('G メジャーの初見', 6, { key: 'G', pos: 1, pattern: 'melody', level: 2, bpm: 60 }),
    ],
  },
  {
    id: 'v1-05', vol: 1, group: '第1ポジション', basis: 'source',
    title: 'F メジャー、D マイナー、A マイナー',
    summary: '♭ のキーに入ります。教本では D マイナーと A マイナーのスケールも第1ポジションで扱われます。マイナーの 3 種類を耳で区別しましょう。',
    points: [
      'B♭ は 3 弦 3 フレットと 5 弦 1 フレット。開放の B と混同しやすい音です。',
      'ハーモニック・マイナーは 7 度だけ、メロディック・マイナー上行は 6 度と 7 度が上がります。',
    ],
    goals: ['F メジャーを往復できる', 'A マイナー 3 種を続けて弾き分けられる', 'D マイナーの初見を止まらず弾ける'],
    practice: [
      ex('F メジャーの上下行', 4, { key: 'F', pos: 1, pattern: 'scale', value: '8', bpm: 60 }),
      ex('A メロディック・マイナー', 4, { key: 'A', scale: 'melMinor', pos: 1, pattern: 'scale', value: '8', bpm: 56 }),
      ex('D マイナーの初見', 6, { key: 'D', scale: 'harMinor', pos: 1, pattern: 'melody', level: 2, bpm: 58 }),
    ],
  },
  {
    id: 'v1-06', vol: 1, group: '第1ポジション', basis: 'source',
    title: 'D・A メジャーと強弱のエチュード',
    summary: '♯ が 2 つ、3 つのキーへ進みます。音が取れるようになったら、強弱をつけて音楽として弾くことを課題に加えます。',
    points: [
      '同じ 8 小節を「だんだん強く」「だんだん弱く」で弾き比べます。',
      '強く弾いてもテンポが上がらないよう、クリックを鳴らしたまま練習します。',
    ],
    goals: ['D・A メジャーを往復できる', '強弱をつけてもテンポが揺れない', 'デュオの片方を最後まで弾ける'],
    practice: [
      ex('D メジャーの上下行', 4, { key: 'D', pos: 1, pattern: 'scale', value: '8', bpm: 60 }),
      ex('A メジャーの初見', 5, { key: 'A', pos: 1, pattern: 'melody', level: 2, bpm: 58 }),
      ex('3度下のパートとデュオ', 6, { key: 'D', pos: 1, pattern: 'melody', level: 2, bpm: 60, duo: 1 }),
    ],
  },
  {
    id: 'v1-07', vol: 1, group: '第1ポジション', basis: 'source',
    title: '右手の練習(ピッキング・エチュード)',
    summary: 'ダウンとアップを拍の位置で決めるオルタネイト・ピッキングを固めます。難所の多くは左手ではなく、弦を移る瞬間の右手にあります。',
    points: [
      '拍の頭はダウン、裏はアップ。休符やタイで空いても手の往復は続けます。',
      'ピックは弦から大きく離さず、次の弦の手前で待たせます。',
      '3 連符は「下上下・上下上」と、拍の頭が交互に入れ替わります。',
    ],
    goals: ['ピッキング記号どおりに 3 度のシークエンスを弾ける', '3連符のスケールを ♩=66 で往復できる'],
    practice: [
      ex('3度のシークエンス', 5, { key: 'C', pos: 1, pattern: 'thirds', value: '8', bpm: 60 }),
      ex('3連符でスケール', 5, { key: 'G', pos: 1, pattern: 'scale', value: '8t', bpm: 60 }),
      ex('分散和音で弦移動', 5, { key: 'C', pos: 1, pattern: 'triads', value: '8', bpm: 56 }),
    ],
  },
  {
    id: 'v1-08', vol: 1, group: '第1ポジション', basis: 'source',
    title: '可動コードフォームとボイスリーディング',
    summary: '開放弦を使わない形を覚え、キーを移しても弾けるようにします。Vol.1 の特徴として紹介されるのが、可動フォームを使った声部のつなぎ方です。',
    points: [
      'まずルートの場所を覚えます。フォームはルートと一緒に動きます。',
      '次のコードへは「一番近い形」で。各弦の音が動く距離を見ます。',
      '鳴らさない弦は、押さえている指の腹や先で触れて消音します。',
    ],
    goals: ['低音弦の 3 音フォームで I–VI–II–V をつなげられる', '同じ進行を 3 つのキーで弾ける'],
    practice: [
      chords('3音フォームのつながりを見る', 6, { style: 'shell', key: 'C', prog: '1625' }),
      rhythm('4つ切りで I–VI–II–V', 6, { style: 'swing', key: 'F', prog: '1625', bpm: 96 }),
      chords('トライアドの転回形', 4, { style: 'triad', key: 'G', prog: '1451' }),
    ],
  },
  {
    id: 'v1-09', vol: 1, group: 'ポジション・プレイ', basis: 'source',
    title: '第2ポジション: C(タイプ 1)',
    summary: 'ここから開放弦を離れます。人差し指を 2 フレットに置き、4 本の指で 4 フレットを受け持ちます。足りない F は人差し指を 1 フレットへ伸ばして取ります。',
    points: [
      '「ポジション」は人差し指ではなく、伸ばさない状態の手の位置で決まります。',
      'ストレッチは指だけで。手首や親指ごと動かすと元の位置に戻れません。',
      'この形をそのまま 5 フレット上げれば F メジャーになります。',
    ],
    goals: ['第2ポジションの C を TAB なしで往復できる', 'F を取ったあと手の位置がずれない'],
    practice: [
      neck('タイプ 1 の形を確認', 3, { key: 'C', pos: 2 }),
      ex('C メジャー 第2ポジション', 6, { key: 'C', pos: 2, pattern: 'scale', value: '8', bpm: 56 }),
      ex('同じ場所で初見', 6, { key: 'C', pos: 2, pattern: 'melody', level: 2, bpm: 56 }),
    ],
  },
  {
    id: 'v1-10', vol: 1, group: 'ポジション・プレイ', basis: 'source',
    title: '第2ポジションの 5 つのメジャー・キー',
    summary: '手の位置を変えずに C・F・G・D・A を弾きます。5 つのキーがそれぞれタイプ 1・1A・2・3・4 に対応し、この 5 型が Vol.2 以降の土台になります。',
    points: [
      'タイプ 2(G)と 3(D)はストレッチなし。力みを抜く基準にします。',
      'タイプ 1A(F)は人差し指、タイプ 4(A)は小指を伸ばします。',
      'キーを替えるときは、変わる音だけを意識すると早く覚えられます。',
    ],
    goals: ['5 つのキーを続けて弾ける', 'キー名からタイプ番号を即答できる', '各キーで初見メロディを 1 つずつ弾ける'],
    practice: [
      neck('5 つのキーを見比べる', 4, { key: 'F', pos: 2, view: 'keys' }),
      ex('G メジャー(タイプ 2)', 4, { key: 'G', pos: 2, pattern: 'scale', value: '8', bpm: 60 }),
      ex('A メジャー(タイプ 4)', 4, { key: 'A', pos: 2, pattern: 'scale', value: '8', bpm: 60 }),
      ex('F メジャーの初見', 5, { key: 'F', pos: 2, pattern: 'melody', level: 3, bpm: 58 }),
    ],
  },
  {
    id: 'v1-11', vol: 1, group: 'ポジション・プレイ', basis: 'source',
    title: 'スピード・スタディ',
    summary: '覚えた運指を、一定の音量と粒で弾けるテンポまで引き上げます。速さは正確さの結果として扱います。',
    points: [
      '2 回続けて乱れなく弾けたら 4 だけ上げる。乱れたら 8 下げます。',
      '力みが出たテンポを記録しておくと、次回の開始点になります。',
    ],
    goals: ['5 つのタイプすべてを同じテンポで弾ける', '自分の到達テンポを記録した'],
    practice: [
      ex('D メジャーを自動加速で', 6, { key: 'D', pos: 2, pattern: 'fours', value: '8', bpm: 66, ramp: 4 }),
      ex('C メジャーを16分で', 6, { key: 'C', pos: 2, pattern: 'scale', value: '16', bpm: 50, ramp: 4 }),
    ],
  },
  {
    id: 'v1-12', vol: 1, group: 'ポジション・プレイ', basis: 'source',
    title: '第3・第4ポジションへ',
    summary: '同じ 5 型を上のフレットへ運びます。巻末までに第4ポジションまで進むとされます。新しい形を覚えるのではなく、知っている形の置き場所を変えます。',
    points: [
      'タイプの形は変わらず、キーだけが半音ずつ上がります。',
      '第3ポジションならタイプ 2 は A♭、第4ポジションなら A になります。',
    ],
    goals: ['ポジションとタイプからキーを言える', '第4ポジションで 5 型を弾ける'],
    practice: [
      neck('第4ポジションの対応を確認', 4, { key: 'A', pos: 4, view: 'keys' }),
      ex('A メジャー 第4ポジション', 5, { key: 'A', pos: 4, pattern: 'scale', value: '8', bpm: 60 }),
      trainer('第4ポジションの音探し', 5, { mode: 'read', key: 'D', pos: 4 }),
    ],
  },

  {
    id: 'v2-01', vol: 2, group: '指板全体へ', basis: 'source',
    title: '1 つのキーを 5 か所で弾く',
    summary: 'Vol.2 は指板全体を対象にします。C メジャーなら第2・5・7・9・12ポジションに 5 つの型が並び、これでネック全域がつながります。',
    points: [
      'C ではタイプ 1 → 4 → 2 → 1A → 3 の順に上がっていきます。',
      '隣り合う型は多くの音を共有します。共有部分を橋にして移動します。',
      '1 日 1 つの型に絞り、最後に全部をつなげます。',
    ],
    goals: ['C を 5 か所すべてで往復できる', '同じことを G と F でもできる'],
    practice: [
      neck('C メジャーの 5 つの場所', 4, { key: 'C', pos: 5, view: 'positions' }),
      ex('C 第5ポジション(タイプ 4)', 5, { key: 'C', pos: 5, pattern: 'scale', value: '8', bpm: 66 }),
      ex('C 第7ポジション(タイプ 2)', 5, { key: 'C', pos: 7, pattern: 'scale', value: '8', bpm: 66 }),
      ex('C 第9ポジション(タイプ 1A)', 5, { key: 'C', pos: 9, pattern: 'scale', value: '8', bpm: 60 }),
    ],
  },
  {
    id: 'v2-02', vol: 2, group: '指板全体へ', basis: 'source',
    title: '音程(インターバル)',
    summary: '2 音の距離を、名前・指板上の形・響きの 3 つで結びつけます。コードの構成やボイシングを理解するための部品になります。',
    points: [
      '度数は文字の数、種類(長・短・完全)は半音の数で決まります。',
      '3 弦と 2 弦をまたぐと、形が 1 フレット広がります。',
      '転回すると度数の和は 9 に。長 3 度は短 6 度になります。',
    ],
    goals: ['指板上の 2 音を見て音程を即答できる', '短2度〜オクターブを聴いて 8 割当てられる'],
    practice: [
      trainer('指板で音程を答える', 5, { mode: 'interval' }),
      trainer('耳で音程を答える', 5, { mode: 'ear' }),
      ex('3度のシークエンス', 5, { key: 'G', pos: 2, pattern: 'thirds', value: '8', bpm: 63 }),
    ],
  },
  {
    id: 'v2-03', vol: 2, group: '指板全体へ', basis: 'inferred',
    title: 'ポジションでのマイナー・スケール',
    summary: '平行調の型を土台に、6 度と 7 度を変えてマイナーを作ります。新しい形を丸暗記せず、メジャーの型からの差分として覚えます。',
    points: [
      'A マイナーは C メジャーと同じ場所。主音の位置だけを移して捉えます。',
      '変化した音は、4 フレットの範囲か、小指のストレッチで取ることが多くなります。',
    ],
    goals: ['A マイナー 3 種を第5ポジションで弾ける', '同じ型を D マイナーに移せる'],
    practice: [
      neck('A ハーモニック・マイナー', 4, { key: 'A', scale: 'harMinor', pos: 5 }),
      ex('A メロディック・マイナー', 6, { key: 'A', scale: 'melMinor', pos: 5, pattern: 'scale', value: '8', bpm: 60 }),
      ex('D マイナーの初見', 5, { key: 'D', scale: 'harMinor', pos: 5, pattern: 'melody', level: 3, bpm: 58 }),
    ],
  },
  {
    id: 'v2-04', vol: 2, group: 'アルペジオとコード', basis: 'source',
    title: 'トライアドのアルペジオ',
    summary: 'スケールの各音に三和音を積み、ポジション内で分散して弾きます。指板の上でメロディとコードが同じものだと分かる単元です。',
    points: [
      'メジャー・キーでは I・IV・V が長三和音、II・III・VI が短三和音です。',
      '同じ指で隣の弦へ渡るときは、指先を寝かせて転がし、音を重ねません。',
    ],
    goals: ['ダイアトニック・トライアドを 3 つの型で弾ける', '弾きながらコード名を言える'],
    practice: [
      ex('G のトライアド 第2ポジション', 6, { key: 'G', pos: 2, pattern: 'triads', value: '8', bpm: 60 }),
      ex('C のトライアドを3連符で', 6, { key: 'C', pos: 5, pattern: 'triads', value: '8t', bpm: 56 }),
      trainer('コードの構成音クイズ', 4, { mode: 'chord' }),
    ],
  },
  {
    id: 'v2-05', vol: 2, group: 'アルペジオとコード', basis: 'inferred',
    title: 'セブンスのアルペジオ',
    summary: '三和音にもう 1 つ 3 度を積みます。2 オクターブ近い音域を 1 ポジションで弾くため、弦移動の精度が問われます。',
    points: [
      'maj7・7・m7・m7♭5 の違いは、3 度・5 度・7 度の高さだけです。',
      '7 度から次の和音の 3 度への動きが、進行を最もはっきり聴かせます。',
    ],
    goals: ['ダイアトニック・セブンスを 2 つの型で弾ける', '4 種類のセブンスを聴き分けられる'],
    practice: [
      ex('C のセブンス 第7ポジション', 6, { key: 'C', pos: 7, pattern: 'sevenths', value: '8', bpm: 56 }),
      chords('7度→3度の動きを見る', 5, { style: 'shell', key: 'C', prog: '251' }),
      trainer('コードの構成音クイズ', 4, { mode: 'chord' }),
    ],
  },
  {
    id: 'v2-06', vol: 2, group: 'アルペジオとコード', basis: 'source',
    title: 'コード・ボイシング',
    summary: '1 つのコードを、最高音を変えた複数の形で弾けるようにします。最高音をメロディとして聴くと、形を選ぶ理由が生まれます。',
    points: [
      '同じ弦の組で転回形を上がると、各弦が次のコード音へ 1 つずつ進みます。',
      '最高音だけを歌いながら弾くと、内声に埋もれません。',
    ],
    goals: ['C maj7 を 1–4 弦で 4 つの転回形で弾ける', 'II–V–I を最小の動きでつなげられる'],
    practice: [
      chords('4音フォームの転回形', 6, { style: 'drop2', key: 'C', prog: '251' }),
      chords('ダイアトニック 4度進行', 6, { style: 'drop2', key: 'G', prog: 'cycle' }),
      chords('低音 + 3弦の形', 5, { style: 'drop3', key: 'F', prog: '1625' }),
    ],
  },
  {
    id: 'v2-07', vol: 2, group: 'リズムと表現', basis: 'source',
    title: 'リズムギターの奏法',
    summary: 'スタイルごとの右手と、音の長さを決める左手を練習します。コードを押さえる力を「入れる・抜く」ことが、伴奏の歯切れを作ります。',
    points: [
      '音を切るのは右手ではなく左手。指を弦から離さず、力だけを抜きます。',
      'ラテン系は 8 分を均等に、スウィングは跳ねて。混ぜないこと。',
    ],
    goals: ['4つ切りを ♩=120 で 3 分間保てる', 'ボサノヴァ系とビギン系を切り替えられる'],
    practice: [
      rhythm('スウィング 4つ切り', 5, { style: 'swing', key: 'Bb', prog: '1625', bpm: 112 }),
      rhythm('ボサノヴァ系', 5, { style: 'bossa', key: 'F', prog: '251', bpm: 112 }),
      rhythm('ビギン系ラテン', 5, { style: 'beguine', key: 'C', prog: '1451', bpm: 100 }),
    ],
  },
  {
    id: 'v2-08', vol: 2, group: 'リズムと表現', basis: 'inferred',
    title: 'シンコペーションのメロディ',
    summary: '拍の裏から始まり、次の拍へ食い込むフレーズを読みます。伴奏の上でも自分の拍を失わないことが目標です。',
    points: [
      '8分・4分・8分の形は、真ん中の音が拍をまたぎます。拍の頭を足で踏みます。',
      '右手の往復は止めず、裏の音は必ずアップで弾きます。',
    ],
    goals: ['シンコペーションのリズム読みを ♩=80 で通せる', '小節をまたぐタイで拍を見失わない'],
    practice: [
      ex('リズム読み: シンコペーション', 5, { key: 'F', pos: 5, pattern: 'rhythm', level: 4, bpm: 76 }),
      ex('シンコペーションの初見', 6, { key: 'F', pos: 5, pattern: 'melody', level: 4, bpm: 69 }),
      rhythm('チャールストン型の伴奏', 4, { style: 'charleston', key: 'F', prog: '251', bpm: 104 }),
    ],
  },
  {
    id: 'v2-09', vol: 2, group: 'リズムと表現', basis: 'source',
    title: 'デュオで合わせる',
    summary: '相手の音を聴きながら自分のパートを保ちます。アプリが 3 度下を弾くので、あなたは譜面のパートを受け持ちます。',
    points: [
      '最初は自分のパートだけ、次に相手だけを聴き、最後に合わせます。',
      '音を外しても戻らず、次の小節の頭で合流します。',
    ],
    goals: ['相手のパートにつられず最後まで弾ける', '自分の音をミュートした伴奏でも弾ける'],
    practice: [
      ex('デュオ: G 第2ポジション', 6, { key: 'G', pos: 2, pattern: 'melody', level: 3, bpm: 66, duo: 1 }),
      ex('デュオ: B♭ 第5ポジション', 6, { key: 'Bb', pos: 5, pattern: 'melody', level: 4, bpm: 63, duo: 1 }),
    ],
  },
  {
    id: 'v2-10', vol: 2, group: '応用', basis: 'source',
    title: '即興の入り口',
    summary: '伴奏を流し、コードトーンを着地点にして短いフレーズを作ります。スケールを走るのではなく、行き先を決めてから向かいます。',
    points: [
      '1 周目はルートだけ、2 周目は 3 度だけを、小節の頭に置きます。',
      '3 周目から、間をスケールの音で埋めます。',
      '弾かない小節を必ず作ります。',
    ],
    goals: ['各コードの 3 度を 1 拍目に置ける', '1 つのポジションから出ずに 2 分間続けられる'],
    practice: [
      rhythm('II–V–I の伴奏で即興', 8, { style: 'swing', key: 'C', prog: '251', bpm: 92 }),
      rhythm('マイナーの伴奏で即興', 6, { style: 'bossa', key: 'A', prog: 'm251', bpm: 104 }),
      neck('使う音を確認', 3, { key: 'C', pos: 7 }),
    ],
  },
  {
    id: 'v2-11', vol: 2, group: '応用', basis: 'inferred',
    title: '全 12 キーと派生タイプ',
    summary: 'タイプ 1 系と 4 系のストレッチを増やすと、手の位置を変えずに 12 キーすべてを弾けます。派生型を詳しく扱うのは Vol.3 とされるため、ここは予習です。',
    points: [
      '1A → 1B → 1C → 1D と、4 度圏に沿ってストレッチが 1 本ずつ増えます。',
      '痛みが出たらすぐ休みます。高いフレットから始めると楽です。',
    ],
    goals: ['第5ポジションで 7 つのキーを弾ける', '4 度圏の順にキーを替えられる'],
    practice: [
      neck('同じ位置の 12 キー', 4, { key: 'Bb', pos: 5, view: 'keys' }),
      ex('B♭ 第7ポジション', 5, { key: 'Bb', pos: 7, pattern: 'scale', value: '8', bpm: 56 }),
      ex('E♭ 第7ポジション', 5, { key: 'Eb', pos: 7, pattern: 'fours', value: '8', bpm: 56 }),
    ],
  },
  {
    id: 'v2-12', vol: 2, group: '応用', basis: 'inferred',
    title: '総合: 初見とテンポの仕上げ',
    summary: 'キー・ポジション・リズムを混ぜて、初めて見る譜面に対応します。1 日 1 枚、二度と同じ譜面は出さない前提で弾きます。',
    points: [
      '弾く前の 30 秒で、調号・拍子・最高音と最低音・難しい小節を確認します。',
      '間違えても止まらず、2 回目で直します。3 回目は弾きません。',
    ],
    goals: ['任意のキー・ポジションで 8 小節を初見で通せる', '3 連符と 16 分音符を同じ拍の中で切り替えられる'],
    practice: [
      ex('B♭ 第5ポジションの初見', 5, { key: 'Bb', pos: 5, pattern: 'melody', level: 4, bpm: 66 }),
      ex('E 第4ポジションの初見', 5, { key: 'E', pos: 4, pattern: 'melody', level: 3, bpm: 66 }),
      ex('3連・16分のリズム読み', 5, { key: 'A', pos: 5, pattern: 'rhythm', level: 5, bpm: 58 }),
    ],
  },
]

export const unitById = (id: string) => UNITS.find((u) => u.id === id)

export const practiceHref = (p: Practice) =>
  `#/${p.tool}?${new URLSearchParams(Object.entries(p.params).map(([k, v]) => [k, String(v)]))}`
