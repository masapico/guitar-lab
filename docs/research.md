# 教本の調査メモ

対象: William Leavitt, *A Modern Method for Guitar* Vol.1 / Vol.2(Berklee Press)

## 調査方法と限界

- 出版社・書店・Google Books など、公開されている正規の情報を参照した(2026-12-26)。
- 無断公開されたスキャンは資料として使っていない。検索結果の要約に、非公式アップロードの目次断片が混じることはあった。
- **全章の目次は確認できていない。** 出版社ページには目次がなく、Google Books も断片だけだった。
- そのため、単元の順序と区切りはアプリ側の再構成。各単元は `basis` で「資料で確認」「アプリ側で補足」を区別し、画面にも表示する。

## 確認できたこと

| 内容 | 根拠 |
| --- | --- |
| Vol.1: スケール、旋律、コードとアルペジオ、読譜、伴奏、両手の技術練習、可動フォームによるボイスリーディング | [Hal Leonard](https://www.halleonard.com/product/50449400/a-modern-method-for-guitar--volume-1)、[Berklee Online](https://online.berklee.edu/store/product?product_id=11250&usca_p=t) |
| Vol.1: Rhythm Accompaniment、Rests / Tied Notes / Dotted Notes、A マイナー・D マイナー(第1ポジション)、Reading Studies、Chord Etude No.2 | [Google Books 1986年版](https://books.google.com/books/about/A_Modern_Method_for_Guitar_Volume_1.html?id=kvp2_D9nIuAC)、[1995年版](https://books.google.com/books/about/A_Modern_Method_for_Guitar_Volume_1_Musi.html?id=jNbNC8XavzgC) の目次断片 |
| Vol.1: C・G・Em・F・D・A の各キー、Picking / Dynamic Etude、Speed Study、第2ポジションの 5 つのメジャー・キー、巻末で第4ポジションまで | 検索結果の要約のみ(原ページは未確認。確度は一段低い) |
| Vol.2: 指板全体での旋律・スケール・アルペジオ・コード、音程、ボイシング、即興、リズムギター、デュオ | [Hal Leonard](https://www.halleonard.com/product/50449410/a-modern-method-for-guitar--volume-2)、[Forsyths](https://www.forsyths.co.uk/sheet-music/instruments/guitar-plucked-instruments/guitar/218608-a-modern-method-for-guitar-volume-2-9780793525720.html) |
| 運指タイプ: 1・1A・2・3・4 の 5 型が Vol.1・2 の中心。1 系は 1 の指、4 系は 4 の指のストレッチ、2・3 はストレッチなし。残りの派生型は Vol.3 | 検索結果の要約のみ(解説ページ chordalogy.com ほかは接続できず、原文は未確認) |

## 運指タイプの導出

個々のフレットと指番号は、上の規則から計算している(`src/theory/fingering.ts`)。
第2ポジションの対応は、ストレッチの条件から一意に決まる。

| 型 | 第2ポジションのキー | ストレッチ |
| --- | --- | --- |
| 1 / 1A / 1B / 1C / 1D | C / F / B♭ / E♭ / A♭ | 1 の指 |
| 2 | G | なし |
| 3 | D | なし |
| 4 / 4A / 4B / 4C / 4D | A / E / B / F♯ / D♭ | 4 の指 |

「全音域で音が抜けない」「同じ弦で指が重ならない」「ストレッチの方向が型と一致する」ことを、
メジャー全キー・全ポジションのテストで確認している。マイナーの変化音の運指はアプリ独自の計算で、教本と異なる場合がある。

## 著作権への配慮

譜例・エチュード・デュオ・本文は転載していない。練習譜は乱数と規則から生成し、説明文も書き下ろし。教本そのものの代わりにはならない。
