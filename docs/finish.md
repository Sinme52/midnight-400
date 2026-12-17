## 車種ごとの仕上げ

| 車種 | 仕上げ | 三角形数 | ファイル名 |
|---|---|---:|---|
| KAGURA GT-R | 角を残す補正 | 72,849 | Kagura-Race |
| AKANE R7 | 全体補正 | 63,315 | AKANE-R7 |
| HAYATE Si | 角を残す補正 | 63,547 | HAYATE-Si |
| RAIDEN STI | 角を残す補正 | 63,792 | RAIDEN-STI |
| SHION S15 | パネル別補正 | 63,172 | SHION-S15 |
| IBUKI Z | 全体補正 | 63,071 | IBUKI-Z |
| KAGURA R-X | パネル別補正 | 64,111 | KAGURA-R-X |
| VANDAL 440 | 角を残す補正 | 63,240 | VANDAL-440 |
| NAGI RS | 全体補正 | 63,692 | NAGI-RS |
| KURENAI V | 角を残す補正 | 63,371 | KURENAI-V |
| OROCHI RZ | 全体補正 | 63,867 | OROCHI-RZ |
| VIPERA V10 | 角を残す補正 | 62,983 | VIPERA-V10 |

全体補正ではルーフを含む広い面を整えます。角を残す補正では隣接面の角度から稜線を検出し、補正を弱めています。SHION S15とKAGURA R-Xは前後の角やサイドの折れ線を残し、ドアと屋根の広い面を優先して整えました。もとの形状に由来する小さなうねりは一部残ります。

## 編集する

[models/04-final](../models/04-final) 内の同名の .blend はBlender 4.3.2の編集データ、.glb はゲーム用です。画像はファイル内に収録しています。Blenderでは＋Yが前、＋Zが上で、単位はメートルです。Shell が補正した車体です。車輪4個、ブレーキ、灯火類は独立したオブジェクトです。車輪の回転やライトの点灯はゲームが制御します。

![車体の仕上げ](Final.jpg)
