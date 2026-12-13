import type { Locale } from '../lib/catalog';

type Bilingual = Record<Locale, string>;

export interface ShowcaseEntry {
  name: string;
  summary: Bilingual;
  repository?: string;
  /** Current GitHub repository name, when it was renamed after `repository` became the page ID. */
  githubRepository?: string;
  members?: readonly string[];
}

export interface ProjectEntry extends ShowcaseEntry {
  id: string;
  platform?: string;
  status?: Bilingual;
  detail: Bilingual;
}

export interface SkillEntry extends ShowcaseEntry {
  repository: string;
  detail: Bilingual;
}

export function githubUrl(entry: ShowcaseEntry) {
  const name = entry.githubRepository ?? entry.repository;
  return name ? `https://github.com/TaigaShinohara/${name}` : undefined;
}

export function projectStatus(project: ProjectEntry, lang: Locale) {
  if (project.status) return project.status[lang];
  if (project.repository)
    return lang === 'ja' ? 'ソース公開' : 'Source available';
  return lang === 'ja' ? '配布準備中' : 'In development';
}

export const projects: readonly ProjectEntry[] = [
  {
    id: 'mochimori',
    name: 'もち守り',
    detail: {
      ja: '判定は2値で言い切ります。「節電できてる」時は静かでひんやりした淡青のバッテリー、「節電できてない」時は燃えさかる炎のバッテリー。残量が減ると明るさや消灯時間を自動で調整し、直すべき時は理由1つと直し方1タップだけを添えます。',
      en: 'The verdict is binary: a calm, cool pale-blue battery when power is being saved, and a flaming battery when it is not. As the charge drops it adjusts brightness and screen timeout automatically, and when something needs fixing it shows one reason and a one-tap fix.',
    },
    platform: 'Android',
    repository: 'mochimori',
    summary: {
      ja: 'バッテリーの「2つの顔」が、節電できているかを見守る自動節電アプリ。',
      en: 'An automatic battery-saver watched over by the battery\u2019s two faces, which show whether you are saving power or not.',
    },
  },
  {
    id: 'storegate',
    name: 'StoreGate',
    detail: {
      ja: 'App StoreとGoogle Playの審査前に、掲載文やプライバシーの申告、ビルドの確認に使えるプレイブックと点検ツールです。macOS版では配信案件ごとに、確認結果と次の一手を整理できます。',
      en: 'A playbook and set of checks for store listings, privacy declarations and builds before App Store or Google Play review. The macOS workspace helps you track checks and next steps for each submission.',
    },
    platform: 'macOS / CLI / AI Agents',
    repository: 'StoreGate',
    summary: {
      ja: 'App Store・Google Playの審査リジェクトを事前に点検して防ぐプレイブック＆ガード。',
      en: 'Open playbook and pre-submission guard to prevent App Store and Google Play rejections.',
    },
  },
  {
    id: 'open-screenshot-generator',
    name: 'tiger screen shot',
    detail: {
      ja: 'Idrees KhanのOpen Screenshot Generatorをフォークした制作ツールです。テンプレートを選び、端末フレームに画面を入れて、ストアに合うサイズで書き出せます。GUI、CLI、AIエージェント、MCPに対応します。',
      en: 'A fork of Idrees Khan’s Open Screenshot Generator. Start with a template, place your screens in device frames, and export at store-ready sizes. The project supports a GUI, CLI, AI agents and MCP.',
    },
    platform: 'Web / CLI / MCP',
    repository: 'tiger-screen-shot',
    summary: {
      ja: 'アプリの画面から、ストアで目を引くスクリーンショットやプレビュー動画を作る。',
      en: 'Turn app screens into store screenshots and preview videos.',
    },
  },
  {
    id: 'omamori-pet',
    name: 'お守りペット',
    detail: {
      ja: '静止中の心拍上昇に穏やかに気づき、4-2-6呼吸の触覚ガイドでひと息つくためのAndroid・Wear OS向けウェルネスアプリです。医療診断ではなく、日常の落ち着きを支えるお守りとして設計しました。',
      en: 'An Android and Wear OS wellness companion that gently notices elevated resting heart rate and guides 4-2-6 breathing with calm haptics. Designed for everyday calm rather than medical diagnosis.',
    },
    platform: 'Android / Wear OS',
    repository: 'omamori_pet',
    summary: {
      ja: '静止中の心拍上昇に穏やかに気づき、4-2-6呼吸の触覚ガイドで寄り添うお守りアプリ。',
      en: 'A calm wellness companion for Android and Wear OS with gentle resting heart-rate awareness and 4-2-6 breathing haptics.',
    },
  },
  {
    id: 'hyper-capslock',
    name: 'ハイパーCapsLock',
    detail: {
      ja: 'スターター8点（Hyper+CでAIチャット、Hyper+Enterで送信、Hyper+1/2/3で固定席の切替、Hyper+Q/Wでウィンドウ左右、Hyper+Tでターミナル、Hyper+Spaceでランチャー、Hyper+Vでクリップボード履歴）を、macOSはKarabiner-Elements設定、WindowsはKanata設定とAutoHotkey v2スクリプトで提供します。',
      en: 'Provides the eight starter bindings (Hyper+C for AI chat, Hyper+Enter to send, Hyper+1/2/3 for pinned seats, Hyper+Q/W for window left/right, Hyper+T for the terminal, Hyper+Space for the launcher, Hyper+V for clipboard history) as a Karabiner-Elements config on macOS and Kanata plus AutoHotkey v2 scripts on Windows.',
    },
    platform: 'macOS / Windows',
    repository: 'hyper-capslock',
    summary: {
      ja: 'CapsLockをAI開発のコックピットに。単押し=Esc、長押し=Hyperキーとして使う、バイブコーディング特化のキー配置。',
      en: 'Turn CapsLock into an AI-development cockpit: tap for Esc, hold for Hyper. A vibe-coding keymap for macOS and Windows.',
    },
  },
  {
    id: 'livefeel',
    name: 'LiveFeel',
    detail: {
      ja: 'Sunoなどで作った曲や手持ちの音源に、会場の響きと客席の空気感を重ねます。会場はライブハウス／ホール／ジャズクラブ／アリーナの4種、ライブ感は弱・中・強から。Before/Afterを切り替えて聴き比べながら仕上げられ、処理は端末内で完結します。',
      en: 'Layers the resonance of a venue and the air of an audience onto tracks you made (for example with Suno) or already own. Four venues — live house, hall, jazz club and arena — and three levels of live feel. Compare before and after as you listen; everything is processed on the device.',
    },
    platform: 'Android',
    summary: {
      ja: '自分の曲を入れて会場を選ぶだけ。「自分の曲がステージに立った」ライブ感に加工して書き出すアプリ。',
      en: 'Drop in your own track, pick a venue, and export it with the feel of a live stage performance.',
    },
  },
  {
    id: 'otona-level-100',
    name: 'オトナレベル100',
    detail: {
      ja: '道路標識・敬語・科学・漢字など、大人として知っておきたい常識をクイズと暗記カードで覚えていきます。1日5問のペースと、忘却曲線に合わせた復習で、レベル1から100を目指します。',
      en: 'Covers the common knowledge adults are expected to have — road signs, polite language, science, kanji and more — through quizzes and flashcards. Five questions a day plus review timed to the forgetting curve, on the way from level 1 to 100.',
    },
    platform: 'Android',
    repository: 'otona-level-100',
    summary: {
      ja: '「知らないと恥ずかしい常識」を1日5問だけ。スキマ時間で解く、大人の常識クイズ。',
      en: 'Five questions a day of the common knowledge it would be embarrassing not to know — a common-sense quiz for grown-ups, in spare moments.',
    },
  },
  {
    id: 'migakeru',
    name: 'ミガケル',
    detail: {
      ja: '今日やることは3つだけ。できたら、それが自信になります。身についた習慣は「卒業」として手放していくので、リストは育てるものではなく軽くしていくもの。連続記録で脅したりはしません（名称は仮称）。',
      en: 'Just three things to do today; doing them becomes confidence. Habits that stick "graduate" and leave the list, so the list gets lighter instead of longer, and nothing threatens you with a broken streak. The name is provisional.',
    },
    platform: 'Android',
    repository: 'migakeru',
    summary: {
      ja: '「自分のこと、昨日より少し好きになる」男磨きアプリ。今日やることは3つだけ。',
      en: '"Like yourself a little more than yesterday" — a self-care app for men, with just three things to do today.',
    },
  },
  {
    id: 'tenki-no-kotae',
    name: '天気のこたえ',
    detail: {
      ja: '朝、出かける前に1回開くだけで、昨日より寒いか暑いか、傘がいるか、日焼け止めが要るか、服装をどうするかが決まります。常時表示は、結論1文＋服装＋傘＋日焼け止めの4つだけです。',
      en: 'Open it once before leaving and you know how today differs from yesterday, whether you need an umbrella or sunscreen, and what to wear. The screen always shows just four things: one conclusion line, clothing, umbrella, and sunscreen.',
    },
    platform: 'Android',
    repository: 'tenki-no-kotae',
    summary: {
      ja: '数値ではなく「結局どうしたらいいか」だけを出す天気アプリ。昨日との違い・傘・服装が玄関で決まる。',
      en: 'A weather app that shows not numbers, but what to do: how today differs from yesterday, umbrella, and clothing — decided at the door.',
    },
  },
  {
    id: 'wasmdroid',
    name: 'WasmDroid',
    detail: {
      ja: 'WebAssemblyにコンパイルされた本物のLinuxカーネル上で、Android 17（LineageOS 24）をブラウザのタブ内だけで動かします。インストールもクラウド端末も不要で、ページを開いてAPKをドロップするだけで実行できます。',
      en: 'Runs Android 17 (LineageOS 24) entirely inside a browser tab on a real Linux kernel compiled to WebAssembly. No install and no cloud phone — open the page, drop in an APK, and run it.',
    },
    platform: 'Web',
    repository: 'wasmdroid',
    summary: {
      ja: 'ブラウザのタブ内だけでAndroid 17を動かすWebAssembly環境。APKをドロップしてすぐ実行。',
      en: 'Android 17 running entirely in a browser tab via WebAssembly — drop in an APK and run.',
    },
  },
  {
    id: 'termux-baby',
    name: 'Termux Baby',
    detail: {
      ja: '認知負荷を抑えたイージーモードのUX/UIを備えた、初心者向けのTermuxフォークです。コマンドラインに不慣れでも迷わず使い始められます。',
      en: 'A beginner-friendly fork of Termux with a low-cognitive-load Easy Mode UX/UI, designed so newcomers can get started without friction.',
    },
    platform: 'Android',
    repository: 'termux-baby',
    summary: {
      ja: '認知負荷を抑えたイージーモード付きの、初心者向けTermuxフォーク。',
      en: 'Beginner-friendly fork of Termux with a low-cognitive-load Easy Mode UX/UI.',
    },
  },
  {
    id: 'idea-horihori',
    name: 'アイデアホリホリ',
    detail: {
      ja: '思いついたアイデアを1行メモでストックし、AIからの質問に答えながら企画メモへ育てていくアプリです。対応端末ではオンデバイスAI（Gemini Nano / Apple Intelligence）を優先し、端末内だけでも使えます。',
      en: 'Save one-line ideas and grow them into structured project briefs by answering AI-guided questions. Prefers on-device AI (Gemini Nano / Apple Intelligence) on supported devices and works offline for templates and notes.',
    },
    platform: 'Android / iOS',
    repository: 'idea-horihori',
    summary: {
      ja: 'アイデアを1行ストックして、AIの質問に答えながら企画メモに育てるアプリ。',
      en: 'Stock one-line ideas and grow them into project notes by answering AI questions.',
    },
  },
  {
    id: 'aimeter',
    name: 'AIMeter',
    detail: {
      ja: 'メニューバーから、対応するAIツールの利用状況を手早く確認できます。Macのウィジェットにも表示できます。',
      en: 'Check supported AI tools at a glance from the menu bar, or put the information on your Mac desktop with a widget.',
    },
    platform: 'macOS',
    repository: 'AIMeter-public',
    summary: {
      ja: 'AIツールの利用状況を、Macのメニューバーやウィジェットで確認。',
      en: 'Check your AI tool usage from the Mac menu bar or a widget.',
    },
  },
  {
    id: 'imagecrate',
    name: 'ImageCrate',
    detail: {
      ja: 'ページ内の画像を一覧に集め、大きなプレビューで候補を確認してから、使いたい画像だけを保存できます。',
      en: 'Gather images from a page into a grid, inspect the candidates at a larger size, and save the ones you need.',
    },
    platform: 'Chrome / Safari',
    repository: 'ImageCrate-public',
    summary: {
      ja: 'Webページの画像をプレビューし、選んだ画像をまとめて保存。',
      en: 'Preview images on a web page and save the ones you select together.',
    },
  },
  {
    id: 'videoharbor',
    name: 'VideoHarbor',
    detail: {
      ja: '動画を取得できるページではファイルを保存し、必要なシーンだけを残したいときは録画範囲を選べます。使える方法はサイトによって変わります。',
      en: 'Save a video file where supported, or choose a segment to record when you only need a short scene. Available modes depend on the site.',
    },
    platform: 'Chrome / Safari',
    repository: 'VideoHarbor-public',
    summary: {
      ja: 'Webページ上の動画を保存したり、必要な場面だけ録画したりできるブラウザ拡張。',
      en: 'A browser extension for saving video from a page or recording a selected segment.',
    },
  },
  {
    id: 'rabbittracker',
    name: 'RabbitTracker',
    detail: {
      ja: 'チェック式と数値式の習慣を記録できます。達成だけでなく、休んだ日や小さく再開した日も振り返れます。',
      en: 'Track checklists or numeric habits. Look back at rest days and small restarts as well as completions.',
    },
    platform: 'iOS / Android',
    summary: {
      ja: '習慣の小さな達成や休みを記録し、自分のペースで再開するためのアプリ。',
      en: 'Record small wins and rest days, then pick up your habits at your own pace.',
    },
  },
  {
    id: 'modoreta',
    name: 'Modoreta',
    detail: {
      ja: '対象に選んだアプリを開こうとすると、ひと呼吸する画面が現れます。今は開かずに戻るか、5分だけ使うかを自分で選べます。',
      en: 'A brief pause appears when you open an app you have selected. You then choose whether to go back or use it for five minutes.',
    },
    platform: 'Android',
    summary: {
      ja: 'つい開いてしまうアプリの前でひと呼吸。今使うかどうかを自分で選べます。',
      en: 'Take a breath before opening a distracting app and decide whether to use it now.',
    },
  },
  {
    id: 'scriptlet',
    name: 'Scriptlet',
    detail: {
      ja: '書いたJavaScriptを使って、Androidのホーム画面に表示するウィジェットを作れます。',
      en: 'Use a script you write to create a widget that lives on your Android home screen.',
    },
    platform: 'Android',
    repository: 'Scriptlet',
    summary: {
      ja: 'JavaScriptを書いて、Androidのホーム画面で動く自分だけのウィジェットを作る。',
      en: 'Write JavaScript to make your own Android home screen widgets.',
    },
  },
  {
    id: 'kikkake',
    name: 'kikkake',
    detail: {
      ja: '最初に動き出す条件を選び、続けて行う操作を組み合わせます。仕組みを一つずつ組み立てられます。',
      en: 'Start with the condition that triggers an automation and pair it with the action to run. Build one routine at a time.',
    },
    platform: 'Android',
    repository: 'kikkake',
    summary: {
      ja: 'きっかけと動作を選んで、スマホで繰り返す操作を自動化する。',
      en: 'Choose a trigger and an action to automate repeated tasks on your phone.',
    },
  },
  {
    id: 'uroboe',
    name: 'うろぼえ',
    detail: {
      ja: '書き残したメモを、記憶が薄れてきそうな時期に読み返すためのアプリです。',
      en: 'Revisit notes when the ideas they capture are likely to start fading from memory.',
    },
    platform: 'Android',
    repository: 'uroboe',
    summary: {
      ja: '忘却曲線をもとに、忘れそうな頃に自分のメモを見返せる。',
      en: 'Review your notes around the time you are likely to forget them, using a forgetting curve.',
    },
  },
  {
    id: 'face-mbti',
    name: '顔写真 MBTI診断',
    detail: {
      ja: '写真の明るさや色などをブラウザで判定します。結果は写真の写り方によって変わるエンタメ向けです。',
      en: 'The browser reads properties such as brightness and color. The result is for entertainment and changes with how the photo was taken.',
    },
    platform: 'Web',
    repository: 'face-mbti',
    summary: {
      ja: '顔写真の明るさや色味から、MBTI風のタイプを表示するエンタメアプリ。',
      en: 'An entertainment app that uses photo brightness and color to show an MBTI-style result.',
    },
  },
  {
    id: 'qr-ikki-yomi',
    name: 'QR一気よみ',
    detail: {
      ja: '複数あるQRコードを順番に確認したいときに、読み取りを繰り返せるAndroidアプリです。',
      en: 'An Android app for scanning a series of QR codes in one session.',
    },
    platform: 'Android',
    repository: 'qr-ikkiyomi',
    summary: {
      ja: '複数のQRコードを続けて読み取るためのアプリ。',
      en: 'Scan several QR codes in a row.',
    },
  },
  {
    id: 'kagecam',
    name: 'KageCam',
    repository: 'kagecam',
    detail: {
      ja: '写真から影を切り出して、型や調整で不思議な姿に仕上げます。その場の短い音を添えて、影のコレクションに残せます。',
      en: 'Lift a shadow out of a photo, shape it into something eerie, and save it in your collection with a short clip of the sound around you.',
    },
    platform: 'Android',
    summary: {
      ja: '影を撮って、音を添えて。日常のなかにひそむ影を集めるカメラ。',
      en: 'A camera for collecting the shadows hiding in everyday life, with sound.',
    },
  },
  {
    id: 'pdf-no-kotae',
    name: 'PDFのこたえ',
    detail: {
      ja: '前に読んでいた文書が本棚の一番上に並び、続きから読めます。マーカーやメモ、署名、ページの結合・分割・並べ替えまで端末の中で完結します。広告もアカウント登録もなく、通信も行いません。公開はAndroid版から予定しています。',
      en: 'The document you were reading sits at the top of your shelf, ready to continue. Highlights, notes, signatures and page merging, splitting and reordering all happen on the device. No ads, no account and no network access. Android comes first when it is released.',
    },
    platform: 'Android',
    repository: 'pdf-no-kotae',
    summary: {
      ja: '広告なし・登録なしで、端末の中だけで使うPDFリーダー。届いたPDFに署名して、その場で送り返せる。',
      en: 'A PDF reader with no ads or sign-up that keeps your files on the device. Sign a PDF you received and send it straight back.',
    },
  },
  {
    id: 'pixel-watch-connect',
    name: 'Pixel Watch かんたん接続',
    detail: {
      ja: 'Pixel WatchとMacを、Wi-Fiデバッグ（adb）でつなぐツールです。毎回変わる接続ポートを自動で探して接続し、時計の名前やバッテリー、Androidのバージョンを表示します。APKを選んで時計に入れることもできます。GitHubのReleasesで、Developer ID署名とAppleの公証を済ませたアプリを配布しています。',
      en: 'Connects a Pixel Watch to a Mac over wireless debugging (adb). It finds the port that changes each time, connects automatically, and shows the watch name, battery and Android version. You can also choose an APK to install on the watch. A Developer ID–signed, Apple-notarized app is available from GitHub Releases.',
    },
    platform: 'macOS',
    repository: 'pixel-watch-connect',
    summary: {
      ja: 'Pixel WatchとMacを、ポート番号を調べずにつなぐ小さなツール。',
      en: 'A small tool that connects a Pixel Watch to a Mac without looking up port numbers.',
    },
  },
  {
    id: 'yotei-no-kotae',
    name: '予定のこたえ',
    detail: {
      ja: '月のグリッドが主役で、予定はドットではなく名前の文字で読めます。繰り返し予定、複数のリマインダー、祝日、ウィジェット、.icsの読み込み・書き出し、自動バックアップに対応しています。Googleカレンダーとの同期は開発中です。',
      en: 'The month grid comes first, and events show their names instead of dots. It supports repeating events, multiple reminders, holidays, widgets, .ics import and export, and automatic backups. Google Calendar sync is in development.',
    },
    platform: 'Android',
    repository: 'yotei-no-kotae',
    summary: {
      ja: '開いたら3秒で月の見通しがわかる、見やすさ特化のカレンダー。',
      en: 'A calendar built for readability: see your month at a glance within three seconds.',
    },
  },
  {
    id: 'yorunoichimai',
    name: 'よるの1まい',
    detail: {
      ja: '寝る前に30秒〜3分話すと、端末のAIが言い淀みや誤変換を整え、要約と原文を「今日の1枚」にまとめます。話していない内容をAIが足すことはありません。天気と気圧を添えて残し、連続記録や採点はありません。',
      en: 'Talk for 30 seconds to 3 minutes before bed. On-device AI tidies filler words and transcription errors, then keeps a summary and your original words on one card for the day. It never adds things you did not say. Weather and air pressure are noted, with no streaks or scores.',
    },
    platform: 'Android / iOS',
    repository: 'yorunoichimai',
    summary: {
      ja: '書かなくていい。寝る前に声で話すと、今日が1枚に残る音声日記。',
      en: 'No writing needed. Speak before bed and your day is kept on a single card.',
    },
  },
  {
    id: 'mori',
    name: 'mori',
    detail: {
      ja: '安静時の心拍数を自分の基準と比べて確認します。日々のウェルネスを振り返るための参考情報です。',
      en: 'Compare resting heart rate with your personal baseline as a reference for reflecting on daily wellbeing.',
    },
    platform: 'Android / Wear OS / iOS / watchOS',
    summary: {
      ja: '安静時の心拍数を自分の過去の値と比べ、日々の体調を振り返るウェルネスアプリ。',
      en: 'Reflect on your wellbeing by comparing your resting heart rate with your own past readings.',
    },
  },
  {
    id: 'hoshizora-watch',
    name: 'Hoshizora Watch',
    detail: {
      ja: '腕元で今の月相を見たり、次の流星群の時期を確かめたりできます。月明かりの表示は照面率をもとにした目安です。',
      en: 'Check the current Moon phase on your wrist and see when the next meteor shower is due. The moonlight indicator estimates illumination from the Moon’s lit fraction.',
    },
    platform: 'Android / Wear OS / iOS / watchOS',
    summary: {
      ja: '月齢や次の流星群を、スマホや腕時計から確認できる星空時計。',
      en: 'Check the Moon’s age and upcoming meteor showers from a phone or watch.',
    },
  },
  {
    id: 'deeplik',
    name: 'Deeplik',
    detail: {
      ja: 'プロフィールから友だちとつながり、1対1の会話やグループトークを始められるように設計しました。',
      en: 'The app was designed around meeting friends through profiles and talking in private or group conversations.',
    },
    platform: 'iOS / Android',
    status: { ja: '開発休止中', en: 'Development paused' },
    summary: {
      ja: 'プロフィールを共有し、選んだ友だちと個別・グループで話せるアプリ。',
      en: 'Share a profile and talk with friends in one-to-one or group chats.',
    },
  },
  {
    id: 'deeple',
    name: 'Deeple',
    detail: {
      ja: '相手に感じた印象をラベルで伝えると、集まったラベルがその人のプロフィールになっていく交流サービスでした。',
      en: 'Friends could describe their impressions with tags. Over time, the tags they received became part of their profile.',
    },
    status: { ja: '提供終了', en: 'Discontinued' },
    summary: {
      ja: '友だち同士でお互いの印象をラベルにし、そのラベルがプロフィールになるSNS。',
      en: 'A social app where friends tagged their impressions of one another to build profiles.',
    },
  },
];

export const skills: readonly SkillEntry[] = [
  {
    name: 'Concept-driven UX',
    repository: 'concept-driven-ux',
    githubRepository: 'concept-driven-ux-skill',
    detail: {
      ja: 'まず誰にどんな体験を届けるかを定めます。その意図をもとに既存の機能や導線を見直し、全体のバランスを点検して、独立したレビューにかけます。',
      en: 'Define who the experience is for and what it should feel like. Use that intent to evaluate features and flows, check the balance across the app, and prepare an independent review.',
    },
    members: ['concept-driven-ux', 'experience-balance', 'independent-review'],
    summary: {
      ja: 'アプリのコンセプトを軸に、使い方を設計し、体験のバランスや設計の整合性を点検するスキル集。',
      en: 'Skills for designing from a product concept, balancing the experience, and running an independent review.',
    },
  },
  {
    name: 'Mobile Onboarding',
    repository: 'mobile-onboarding',
    githubRepository: 'mobile-onboarding-design-skill',
    detail: {
      ja: '初回起動で覚える操作を絞り、画面ごとに伝えたいことを一つにします。説明を読んで終わる代わりに、手順を試しながらアプリ本編へ進める導線を作ります。',
      en: 'Decide what a first-time user needs to learn and give each screen a single job. Build a short sequence where people can try the key action before entering the app.',
    },
    summary: {
      ja: 'アプリの特徴を読み取り、初めて使う人が操作を覚えられるオンボーディングを設計・実装。',
      en: 'Design and implement onboarding that teaches people how to use a mobile app.',
    },
  },
  {
    name: 'Store Submission Skills',
    repository: 'store-submission-skills',
    githubRepository: 'store-submission-skill',
    detail: {
      ja: '審査前に必要事項を確認し、ストア向けの紹介文・キーワード・スクリーンショットを用意します。提出手順では、ストア側で入力や送信が必要な項目を追えます。',
      en: 'Check review requirements, prepare store descriptions, keywords and screenshots, then follow the submission steps to see what still needs to be entered or sent in the store console.',
    },
    members: [
      'store_review_readiness',
      'store_listing_pack',
      'store_submission_ops',
    ],
    summary: {
      ja: 'アプリストアの審査準備、掲載素材の作成、提出手順を支援する3つのスキル。',
      en: 'Three skills for store review readiness, listing assets, and submission.',
    },
  },
  {
    name: 'Easy i18n',
    repository: 'easy-i18n-skill',
    githubRepository: 'app-i18n-localization-skill',
    detail: {
      ja: '画面の文言を意味のあるキーに置き換え、翻訳カタログを一か所に集めます。原文を更新したら、変更箇所に絞って翻訳を更新できます。',
      en: 'Give UI strings semantic keys and collect them in one translation catalog. When the original changes, update the translations for the affected strings.',
    },
    summary: {
      ja: '翻訳文を1つのICUカタログで管理し、変更した箇所から多言語対応を進めるスキル。',
      en: 'Keep translations in one ICU catalog and translate changed strings as the app evolves.',
    },
  },
  {
    name: 'Simple Glass',
    repository: 'simple-glass-skill',
    githubRepository: 'simple-glass-ui-skill',
    detail: {
      ja: '背景のぼかし、透明度、境界線を組み合わせてガラスの質感を作ります。Webとモバイルの実装例をもとに、背景が変わっても文字や操作が読み取れるように調整します。',
      en: 'Combine background blur, opacity and borders to give a surface a glass finish. Use implementation recipes for web and mobile to keep text and controls legible across backgrounds.',
    },
    summary: {
      ja: '透け感のあるUIを、さまざまなプラットフォームで設計・実装するためのスキル。',
      en: 'Design and implement translucent glass effects across app and web platforms.',
    },
  },
  {
    name: 'Minimal Information Design',
    repository: 'minimal-information-design-skill',
    detail: {
      ja: 'その場で必要な判断と操作を起点に、画面に残す情報を選びます。詳細を必要なときに開けるようにし、伝わる箇所はアイコンや操作自体に任せます。',
      en: 'Start with the decision or action a person needs to make. Keep that information up front, reveal details on demand, and let icons or controls carry meaning where they can.',
    },
    summary: {
      ja: 'アプリの情報量を減らし、文字に頼らずアイコン・図形・操作UIで伝える。分割・折りたたみ・段階表示で、読まなくても直感的に使える設計にするスキル。',
      en: 'A skill to reduce app information load — less text, more icons, shapes and UI, with paging, folding and progressive disclosure so apps feel intuitive without reading.',
    },
  },
  {
    name: 'Material Design 3 UI',
    repository: 'material-design-3-ui-skill',
    detail: {
      ja: '色・文字・形のトークンを定義し、画面幅や状態に合うコンポーネントを選びます。実装後のレビューでも、コントラストや操作領域などを確かめられます。',
      en: 'Define color, type and shape tokens and choose components for each screen size and state. Review details such as contrast and touch targets once the UI is implemented.',
    },
    summary: {
      ja: 'Material Design 3・Material You・アクセシビリティに沿ったUI設計と実装を支援するスキル。',
      en: 'A reusable skill for designing, reviewing, and implementing accessible UI with Material Design 3 and Material You.',
    },
  },
  {
    name: 'Skills Updater',
    repository: 'skills-updater',
    summary: {
      ja: '公開スキルのインストールと更新を、まとめて行うコマンドラインツール。',
      en: 'Install and update the published skills together from the command line.',
    },
    detail: {
      ja: 'スキルを使い始めるときや、新しい版にそろえたいときに使うツールです。対応する環境や実行コマンドはGitHubのREADMEから確認できます。',
      en: 'Use it to get started with the collection or bring installed skills up to date. The GitHub README lists the supported environments and the commands to run.',
    },
  },
  {
    name: 'Yohaku UI Design',
    repository: 'yohaku-ui-design-skill',
    summary: {
      ja: '余白を軸に、温かなグレーの地と白の面、点としての色で構成する引き算のUIデザインスキル。',
      en: 'A subtractive UI design skill built on whitespace, warm gray ground, a single white surface, and color used only as dots.',
    },
    detail: {
      ja: '要素を増やすのではなく削ることで、静かで柔らかなUIを設計します。背景・面・アクセントの役割を厳密に分け、視線が迷わない画面を作ります。',
      en: 'Design quiet, soft interfaces by removing unnecessary elements. Strictly separate ground, surface, and dot accents so every screen stays calm and clear.',
    },
  },
  {
    name: 'Pleasant Motion',
    repository: 'pleasant-motion-skill',
    summary: {
      ja: '意味のある動きとスプリング設計で、触っていて心地よいアニメーションを作るスキル。',
      en: 'An AI-agent skill for meaningful animations with spring recipes, morph rules, motion tokens, and quality checks.',
    },
    detail: {
      ja: '装飾ではなく操作の理解を助ける動きを優先し、閉形式のスプリング設定、モーフルール、モーショントークン、品質ゲートを組み合わせて実装します。',
      en: 'Put meaningful motion first and use closed-form spring recipes, morph rules, motion tokens, and a quality gate to build animations that feel natural.',
    },
  },
  {
    name: 'Agent-Friendly App Design',
    repository: 'agent-friendly-app-design-skill',
    summary: {
      ja: 'AIエージェントがGUIなしで操作・検証できるアプリ（CLI・JSON・MCP）を設計するスキル。',
      en: 'A skill for designing apps that agents can operate and verify without a GUI via CLI, JSON, stable IDs, dry-run, and MCP.',
    },
    detail: {
      ja: '安定したID、構造化JSON出力、dry-run、verifyコマンド、さらにその上に載せるMCPレイヤーまで含めて、エージェントが安全に扱えるアプリ構造を設計します。',
      en: 'Design apps with stable IDs, structured JSON output, dry-run and verify commands, and an MCP layer so agents can operate and test them reliably.',
    },
  },
  {
    name: 'Flowing Light Design',
    repository: 'flowing-light-design-skill',
    summary: {
      ja: '発光グラデーションでAIの状態を伝えるデザイン言語を、アプリ全体へ適用するスキル。',
      en: 'A skill for applying a luminous gradient design language that communicates AI state across an entire app.',
    },
    detail: {
      ja: 'AIの待機・思考・応答といった状態を、柔らかな光のグラデーションと動きで表現し、アプリ全体の視覚表現に統一感を持たせます。',
      en: 'Express AI states such as idle, thinking, and responding with soft luminous gradients and motion for a cohesive app-wide visual language.',
    },
  },
  {
    name: 'Android New App Setup',
    repository: 'android-new-app-setup-skill',
    summary: {
      ja: '新規Androidアプリの初期セットアップ（署名鍵・GitHub・初回ビルド・確認）を進めるスキル。',
      en: 'A skill for initial setup of a new Android app, covering signing keys, repository setup, first build, and final checks.',
    },
    detail: {
      ja: '専用署名鍵の管理、リポジトリ作成、初回ビルド、最終チェックまで、新しいAndroidアプリを立ち上げる際の初期工程を抜け漏れなく進めます。',
      en: 'Walk through dedicated signing key setup, repository creation, first build, and final verification without missing steps when starting a new Android app.',
    },
  },
  {
    name: 'External Reason Motivation Review',
    repository: 'external-reason-motivation-review-skill',
    summary: {
      ja: '「外の理由」でアプリを開くモチベーション維持ができているかを審査するスキル。',
      en: 'A skill that reviews whether an app gives people external reasons to keep returning and using it.',
    },
    detail: {
      ja: 'アプリ内の通知や連続記録に頼るのではなく、日常の出来事や外部のきっかけから自然にアプリを開きたくなる設計になっているかを点検します。',
      en: 'Evaluate whether the product naturally connects to real-world triggers and external reasons to open the app, rather than relying only on internal streaks or reminders.',
    },
  },
];
