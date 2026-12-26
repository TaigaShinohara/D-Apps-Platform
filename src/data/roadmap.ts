interface Phase {
  status: 'done' | 'now' | 'wait';
  stamp: 'done' | 'now' | 'wait' | 'hold';
  symbol: string;
  label: string;
  step: string;
  note: string;
  title: string;
  description: string;
  tasks: { state: 'ok' | 'doing' | 'todo'; title: string; note: string }[];
  details?: {
    summary: string;
    intro: string;
    steps: string[];
    points: string[];
    memo: string;
  };
}
export const roadmap: Phase[] = [
  {
    status: 'done',
    symbol: '✓',
    stamp: 'done',
    label: '済',
    step: '旗を立てる',
    note: '',
    title: '集団の名前と顔ぶれが決まった',
    description:
      'supercell型の音楽集団として出発。名前は読みやすさ重視で「わゔありうむ」と読める表記に。',
    tasks: [
      {
        state: 'ok',
        title: '集団名 **WAV/ARIUM** で確定',
        note: 'wav + aquarium（水槽）。ジャケットの真ん中に置ける字面。',
      },
      {
        state: 'ok',
        title: '所属 **13組** のラインナップ確定',
        note: '水槽に放流するつもりで数を出し、そこから絞ってこの13組に。',
      },
    ],
  },
  {
    status: 'done',
    symbol: '✓',
    stamp: 'done',
    label: '済',
    step: 'デビュー曲',
    note: '',
    title: 'デビューの顔が決まった',
    description:
      '先陣を切るのは、主宰が自分で足した名前のユニット。歌詞も主宰の手書きです。',
    tasks: [
      {
        state: 'ok',
        title: 'デビューユニットは **再帰的自己改善**',
        note: 'AIと作る集団の旗印になるユニット。',
      },
      {
        state: 'ok',
        title: '**デビュー曲が決定**',
        note: 'ボイスメモの歌声から生まれた1曲。この曲でデビューします。',
      },
    ],
  },
  {
    status: 'done',
    symbol: '✓',
    stamp: 'done',
    label: '済',
    step: '配信の作戦',
    note: '',
    title: '配信先は DistroKid に決定',
    description:
      '「AIが認められている中で一番安く、レーベル名（看板）も付けられる」が決め手でした。',
    tasks: [
      {
        state: 'ok',
        title: '配信先は **DistroKid / Musician Plus** プラン',
        note: '看板つき・最安の条件を全部満たす1社。',
      },
      {
        state: 'ok',
        title: 'アカウントの**準備まで完了**',
        note: '登録メール設定とパスワードの保管まで済み。支払いの手前で止めてあります。',
      },
    ],
    details: {
      summary: 'くわしく',
      intro: '',
      steps: [],
      points: [],
      memo: 'なぜ支払いがまだなの？ 作戦変更があったためです。先に YouTube で MV を出して認知を広げ、伸びてきたタイミングで各種サブスク配信を始めることにしました。支払いと配信登録は、その合図が来てから再開します。',
    },
  },
  {
    status: 'now',
    symbol: '●',
    stamp: 'now',
    label: 'いまここ',
    step: '曲を整える',
    note: '選別：主宰担当',
    title: '曲の選別と、気になる部分の調整',
    description:
      'ダウンロードする曲の選別は主宰が自分でやると決めました。あわせて「読み方が変」「途中で終わってる」曲の直し方も整理済みです（下の直し方メモへ）。',
    tasks: [
      {
        state: 'doing',
        title: 'ダウンロード曲の**選別**',
        note: '主宰が自分の耳で選んでいる最中。パソパソは口を出しません。',
      },
      {
        state: 'doing',
        title: '気になる曲の**調整**（読み方・途中終了・部分修正）',
        note: '直し方は3パターンに整理済み。実際の修正作業は Suno の Pro 機能を使う場面が多いです。',
      },
      {
        state: 'doing',
        title: '**WAV版の確保**',
        note: '主宰担当。商用利用の対象は「有料プランの間にダウンロードした曲」なので、落とすタイミングが大事な作業です。',
      },
    ],
  },
  {
    status: 'wait',
    symbol: '◐',
    stamp: 'wait',
    label: '待ち',
    step: '声を残す',
    note: '再開手順メモあり',
    title: 'Persona「再帰 Core」を作る',
    description:
      '再帰的自己改善の「声」を Suno の Persona として保存し、曲ごとに使い回せるようにする作業。サインインの本人確認で止まったまま、ひと休み中です。',
    tasks: [
      {
        state: 'todo',
        title: 'Persona **「再帰 Core」** の作成',
        note: '元になる曲は「昨日の僕がハモってる」。',
      },
    ],
    details: {
      summary: '再開手順をみる',
      intro:
        '止まった場所：Suno へのサインイン（Google の2段階認証の確認待ち）。再開するときはこの順番です。',
      steps: [
        'Suno に Google 経由でサインイン（主宰のアカウント）',
        'ライブラリに「昨日の僕がハモってる」があるか確認',
        'あれば、その曲から Persona「再帰 Core」を作成',
      ],
      points: [],
      memo: '急ぎではありません。Pro を更新したあとにまとめてやるのが効率的です。',
    },
  },
  {
    status: 'wait',
    symbol: '◐',
    stamp: 'wait',
    label: '待ち',
    step: 'Suno Pro',
    note: '11/24・11/27 チェック予定',
    title: 'Suno Pro を、ブラックフライデーで安く更新',
    description:
      'Pro に戻すこと自体は決定済み。いちばん安く契約するために、セール開始を待っています。',
    tasks: [
      {
        state: 'todo',
        title: '**11/24** セール開始チェック',
        note: '',
      },
      {
        state: 'todo',
        title: '**11/27** ブラックフライデー当日に契約判断',
        note: '',
      },
    ],
    details: {
      summary: '価格メモをみる',
      intro: '',
      steps: [],
      points: [
        '通常価格：月額 $10 ／ 年額 $96（月あたり $8、年額が20%お得）',
        'プロモコードや学割は確認できず',
        '昨年のブラックフライデーは年額40%オフだった実績あり',
      ],
      memo: 'Pro が必要な理由：曲の部分修正（Replace Section）などの調整機能と、商用利用できるダウンロードのためです。なお前の Pro は 11/15 で期限を迎えました。',
    },
  },
  {
    status: 'now',
    symbol: '●',
    stamp: 'now',
    label: '進行中',
    step: 'MV',
    note: '別チャットで制作',
    title: 'YouTube で MV を出して、知ってもらう',
    description:
      '配信の前に、まず YouTube で見つけてもらう作戦。MV 制作は専用チャットで進んでいます。',
    tasks: [
      {
        state: 'doing',
        title: '動画生成は **Google Colab**、つなぎは **Flow**',
        note: 'いまの主宰の制作スタックそのまま。',
      },
      {
        state: 'todo',
        title: 'MV が伸びてきたら、配信登録へ合図',
        note: 'この合図が DistroKid の支払い再開のトリガーになります。',
      },
    ],
  },
  {
    status: 'wait',
    symbol: '◐',
    stamp: 'hold',
    label: '保留',
    step: '配信登録',
    note: '合図待ち',
    title: 'DistroKid の支払いと、楽曲の配信登録',
    description:
      '準備は支払いの手前まで終わっています。MV の伸びを見てから、主宰の合図で一気に進めます。',
    tasks: [
      {
        state: 'todo',
        title: 'Musician Plus の**支払い確定** （主宰の明示OKが必要）',
        note: '',
      },
      {
        state: 'todo',
        title: 'デビュー曲の**アップロードと配信申請**',
        note: '',
      },
    ],
  },
  {
    status: 'wait',
    symbol: '★',
    stamp: 'wait',
    label: 'ゴール',
    step: 'DEBUT',
    note: '',
    title: 'アーティストデビュー！',
    description:
      '再帰的自己改善のデビュー曲が、Spotify や Apple Music など各種サブスクに並ぶ日。水槽の外の海へ。',
    tasks: [],
  },
];
