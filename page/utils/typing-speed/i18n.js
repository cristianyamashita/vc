const translations = {
  en: {
    title: 'Typing Speed', mode: 'Counting mode', line: 'By line', recent: 'Recent', total: 'Total',
    help: 'Help', language: 'Language', theme: 'Toggle theme', close: 'Close',
    minute: 'Per minute', second: 'Per second', count: 'Keystrokes', duration: 'Duration',
    shortMinute: 'Per min', shortSecond: 'Per sec',
    text: 'Text', currentLine: 'Line {n}', last: 'Last', inputs: 'keystrokes', limit: 'Number of recent keystrokes',
    wrap: 'Word wrap', clear: 'Clear', placeholder: 'Type or paste text here…',
    countHelp: 'Each character, including a space, counts once. Pasting counts once, even across multiple lines. Enter starts a new line. Deleting adds no keystrokes.',
    rateHelp: 'Speed is based on the average time between keystrokes. The second keystroke gives the first reading. One keystroke every second means 60 per minute.',
    lineHelp: 'The top figures cover the line at the cursor. The side panel shows every line. A paste counts on the line where it starts. Word wrap only changes the display.',
    recentHelp: 'Choose at least 2 keystrokes. The default is 10. If you have typed fewer, the average uses all available keystrokes.',
    totalHelp: 'Measures the time from the first keystroke to the last, including pauses in between. Switching modes keeps the same session.',
    saveHelp: 'Clear resets the text and counters. Reloading keeps only your settings.'
  },
  pt: {
    title: 'Ritmo de digitação', mode: 'Modo de contagem', line: 'Por linha', recent: 'Recentes', total: 'Total',
    help: 'Ajuda', language: 'Idioma', theme: 'Alternar tema', close: 'Fechar',
    minute: 'Por minuto', second: 'Por segundo', count: 'Digitações', duration: 'Duração',
    shortMinute: 'Por min', shortSecond: 'Por seg',
    text: 'Texto', currentLine: 'Linha {n}', last: 'Últimas', inputs: 'digitações', limit: 'Quantidade de digitações recentes',
    wrap: 'Quebra automática', clear: 'Limpar', placeholder: 'Digite ou cole o texto aqui…',
    countHelp: 'Cada caractere, inclusive o espaço, conta uma vez. Colar conta uma única vez, mesmo com várias linhas. Enter separa as linhas. Apagar não soma digitações.',
    rateHelp: 'O ritmo usa o tempo médio entre digitações. A velocidade aparece a partir da segunda digitação. Uma digitação a cada segundo equivale a 60 por minuto.',
    lineHelp: 'Os valores no topo são da linha do cursor. O painel lateral mostra todas as linhas. A colagem conta na linha em que começa. A quebra automática só muda a exibição.',
    recentHelp: 'Escolha quantas digitações recentes usar na média. O mínimo é 2 e o padrão é 10. Enquanto houver menos, a média usa todas as disponíveis.',
    totalHelp: 'Mede da primeira à última digitação, incluindo as pausas entre elas. Trocar de modo mantém o histórico da sessão.',
    saveHelp: 'Limpar apaga o texto e zera os contadores. Ao recarregar a página, só as opções são mantidas.'
  },
  ja: {
    title: 'タイピング速度', mode: '集計モード', line: '行ごと', recent: '直近', total: '全体',
    help: 'ヘルプ', language: '言語', theme: 'テーマを切り替える', close: '閉じる',
    minute: '1分あたり', second: '1秒あたり', count: '入力回数', duration: '経過時間',
    shortMinute: '回/分', shortSecond: '回/秒',
    text: 'テキスト', currentLine: '{n}行目', last: '直近', inputs: '回', limit: '集計する直近の入力回数',
    wrap: '自動折り返し', clear: 'クリア', placeholder: 'ここに入力または貼り付け…',
    countHelp: 'スペースを含め、1文字を1回と数えます。複数行を貼り付けても1回です。Enterは改行のみで、削除も回数に含みません。',
    rateHelp: '入力の平均間隔から速度を求めます。2回目の入力から速度が表示されます。1秒ごとに1回入力すると、1分あたり60回です。',
    lineHelp: '上部にはカーソルのある行、右側には各行の値が表示されます。貼り付けは開始行で数えます。自動折り返しは表示だけを変えます。',
    recentHelp: '直近の何回を集計するか指定します。最小は2回、初期値は10回です。指定回数に達するまでは、それまでの全入力を使います。',
    totalHelp: '最初の入力から最後の入力まで、途中の休憩も含めて計測します。モードを切り替えても入力履歴は保持されます。',
    saveHelp: 'クリアするとテキストと計測値が消えます。ページの再読み込み後は設定だけが残ります。'
  }
};
