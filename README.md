# MIDNIGHT 400 GT

失踪した兄から届いた招待状を手に、真夜中の湾岸で400 mの加速を競う日本語の3Dレースゲームです。全6章のストーリーとフリー走行を収録。12台それぞれのエンジン曲線を見ながら、クラッチとアクセルで発進を決め、ギアをつないでいきます。

![湾岸のレース画面](docs/Race.jpg)

## 起動

WebGL対応のブラウザとPython 3を使います。リポジトリには約700 MBの車両データとゲーム素材が含まれます。Git LFSやMeshyのAPIキーは不要です。

```sh
git clone https://github.com/Sinme52/midnight-400.git
cd midnight-400
python3 -m http.server 8000 --bind 127.0.0.1
```

[ゲームを開く](http://127.0.0.1:8000/) と最終調整版で起動します。右上の **設定 → 車両モデル** で4段階を切り替えられます。切り替え時はメニューに戻ります。保存済みのチューニングと戦績は同じブラウザ・同じURLのホストとポートで共有します。

**ガレージ → 3Dビュー** を開き、左右の矢印で車種を選んでください。車をドラッグすると360度回転します。切り替えは3Dビューとレース中の自車・対戦車に反映されます。車種一覧のサムネイルは共通です。

## 車両の4バージョン

**[車種別にGLB・Blenderファイル・参考画像を開く](docs/models.md)**

各フォルダに同じファイル名で12車種を収録しています。右端のリンクは上記のローカルサーバー起動後に使えます。

| 版 | 内容 | ゲームで確認 |
| --- | --- | --- |
| [01 初期3D](models/01-original) | Three.jsの生成コードと、そこから書き出した閲覧・編集用のGLB | [初期3D](http://127.0.0.1:8000/?model=01-original) |
| [02 Blender調整](models/02-blender) | Meshy導入前の造形。Blenderの編集データとゲーム用GLB | [Blender](http://127.0.0.1:8000/?model=02-blender) |
| [03 Meshy AI](models/03-meshy) | Meshyの生成原本、参考画像、車輪・灯火類を分けたゲーム用GLBと編集データ | [Meshy AI](http://127.0.0.1:8000/?model=03-meshy) |
| [04 最終調整](models/04-final) | 車種ごとにボディのうねりを抑えた最終版。編集データとゲーム用GLB | [最終調整](http://127.0.0.1:8000/?model=04-final) |

### KAGURA GT-R の比較

同じガレージ、同じカメラ位置で撮影したゲーム画面です。画像をクリックすると拡大できます。

| 01 初期3D | 02 Blender調整 |
| --- | --- |
| ![初期3D](docs/01-original.jpg) | ![Blender調整](docs/02-blender.jpg) |
| **03 Meshy AI** | **04 最終調整** |
| ![Meshy AI](docs/03-meshy.jpg) | ![最終調整](docs/04-final.jpg) |

### 各版のデータ

- **初期3D** は [models.js](models/01-original/models.js) からリアルタイムに生成します。保存用GLBはホイールアーチを形状に変換し、独自の反射シェーダーを標準材質で近似しています。発光のにじみや路面の影などはゲーム側で描画します。[revised.js](models/01-original/revised.js) は後のデザイン改良版です。
- **Blender調整** のKAGURA GT-Rは [Phase 1のスタジオシーン](models/02-blender/Kagura-Race.blend) から車体と可動部をまとめてゲーム用に書き出しました。初期のスタジオ試作も [studies](models/02-blender/studies) に保存しています。
- **Meshy AI** の [source](models/03-meshy/source) に生成直後のGLB原本12台、[References](models/03-meshy/References) に各車の参考画像があります。ゲームではその一つ上の階層の走行対応版を使います。
- **最終調整** の補正方法は [車種別の仕上げ](docs/finish.md) に記載しています。

![12車種](docs/Lineup.jpg)

## 操作とチューニング

| 操作 | キー |
| --- | --- |
| アクセル | W または ↑。Shiftと同時押しで半開 |
| クラッチ | Space を押し続ける |
| シフトアップ / ダウン | D / A または → / ← |
| 追走カメラの切り替え | C |
| ポーズ | Esc または P |

1速でSpaceを押し続けるとカウントが始まります。Wで回転を上げ、緑の合図でSpaceを離して発進します。回転計が緑の帯に入ったらSpaceを押し、Dで変速してからSpaceを離します。設定でクラッチアシストをオンにすると、アクセル長押しで自動発進できます。タッチ操作にも対応しています。

チューニングではレース報酬でパーツを購入できます。ギア比、最終減速比、過給圧または出力補正、発進回転数は無料で変更できます。「設定を適用」で確定してください。シフトガイドは次のギアと現在のギアの駆動力が逆転する回転数やリミッターから計算します。

## オフライン版と編集

- `python3 tools/pack.py` で最終調整版を `dist/MIDNIGHT-400.html` にまとめます。生成後はこの1ファイルを直接開いて遊べます。ルートの `index.html` をサーバーなしで直接開く場合は初期3Dになります。
- `python3 tools/verify.py` で車種の対応、GLBの構造と重複、編集ファイルの有無を検査できます。
- Blender 4.3.2で編集した車両は、該当の `.blend` を開いて [tools/rebuild.py](tools/rebuild.py) を実行すると同じ場所のGLBを上書きします。事前に変更を保存してください。単体HTMLは編集後に再生成してください。
- 02のKAGURA GT-Rには撮影用シーンから車体を抽出する専用処理があります。リポジトリのルートで次のコマンドを実行すると、この車のGLBだけを再生成します。塗装やガラスの材質はゲーム向けに近似します。

```sh
blender -b models/02-blender/Kagura-Race.blend --python-exit-code 1 --python tools/export_phase1.py
```

走行計算は [motor.js](motor.js)、物語とメニューは [ui.js](ui.js)、レース進行と音声は [race.js](race.js)、車両読み込みは [fleet.js](fleet.js)、道路と街並みは [drive3d.js](drive3d.js) と [district.js](district.js) にあります。ルートの [models.js](models.js) は描画の共通処理とGLB読み込み失敗時の代替モデルを提供します。

Three.js r160、Lucide、Barlow、Barlow Condensed、Noto Sans JPのライセンスは [assets](assets) に同梱しています。
