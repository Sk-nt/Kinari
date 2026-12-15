# 同期（Firebase）の準備

Ledger は、Google アカウントでログインすると、タスク・プロジェクト・ステータス・タグ・ノートをほかの端末とそろえます。
保存先は自分の Firebase プロジェクト（無料の Spark プラン）です。次の手順は最初に 1 回だけ行います。

## 1. Firebase プロジェクトを作る

1. https://console.firebase.google.com/ を開き、「プロジェクトを追加」。名前は何でもよい（例：ledger）。Google アナリティクスは不要。
2. プロジェクトの概要で「</>」（ウェブ）を押してアプリを登録する。名前は ledger など。Firebase Hosting は不要。
3. 表示された `firebaseConfig` のうち、次の 4 つを控える：`apiKey`・`authDomain`・`projectId`・`appId`。

## 2. Google ログインを有効にする

1. 「Authentication」→「始める」→「Sign-in method」→「Google」を有効にして保存。
2. 「Authentication」→「設定」→「承認済みドメイン」に `sk-nt.github.io` を追加。

## 3. Firestore を作り、ルールを入れる

1. 「Firestore Database」→「データベースを作成」。場所は `asia-northeast1`（東京）など。「本番環境モード」で始める。
2. 「ルール」タブに、リポジトリの [`firestore.rules`](../firestore.rules) の内容を貼り付けて「公開」。
   - これで、ログインした人は自分のデータだけを読み書きできる。ほかの人のデータは見えない。
   - 自分以外がログインして場所を使うことも防ぐなら、条件に `&& request.auth.token.email == '自分のアドレス'` を足す。

## 4. GitHub に接続先を登録する

GitHub のリポジトリ（Sk-nt/Ledger）→「Settings」→「Secrets and variables」→「Actions」→「Variables」タブ →「New repository variable」で、次の 4 つを登録する。

| 名前                        | 値           |
| --------------------------- | ------------ |
| `VITE_FIREBASE_API_KEY`     | `apiKey`     |
| `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `VITE_FIREBASE_PROJECT_ID`  | `projectId`  |
| `VITE_FIREBASE_APP_ID`      | `appId`      |

- これらはブラウザに配られる公開の識別子で、パスワードではない（データはログインと手順 3 のルールで守る）。それでもリポジトリのファイルには書かない。
- 登録したら「Actions」→「CI」→「Run workflow」で作り直すと、公開版の「設定」→「同期」に「Google でログイン」が出る。

## 使い方

- 「設定」→「同期」→「Google でログイン」。
- 最初の端末では、この端末のデータがクラウドへ上がる。2 台目以降は、その端末が空ならクラウドのデータを受け取る。両方にデータがあるときは、どちらを残すかを聞く（残さなかった方は消えるので、心配なら先にバックアップを書き出す）。
- オフラインでも使える。つながったら、まとめて送る。
- 同じタスクを 2 台でほぼ同時に変えたときは、あとから届いた方が残る。
