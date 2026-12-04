// ⭐Firebaseの設定⭐
// Firebaseの機能を読み込む

    import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
    import { getDatabase, ref, push, set, onValue, remove, get} 
    from "https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js";
    import { firebaseConfig } from "./firebase-config.js";
    import { analyzeMyPieces } from "./gemini.js";


    // Initialize Firebase
    const app = initializeApp(firebaseConfig);
    const db = getDatabase(app);
    const dbRef = ref(db,"mypocket001");

    // ⭐AI分析結果の保存先⭐
    const latestAnalysisRef = ref(db, "latestAnalysis");

    // ⭐新しいAI分析が完了したかを管理する⭐
    let hasNewAnalysis = false;

    // ⭐AI分析用のマイピースを保存する配列⭐
    let myPieces = [];

// 最初はログイン画面だけ表示させる
$("#mypage").hide();
$("#input-page").hide();
$("#records-page").hide();
$("#analysis-page").hide();


// ⭐ログイン画面⭐
// ログイン判定
$("#login-btn").on("click",function(){

    // 入力されたIDとパスワードを取得
    const loginId = $("#login-id").val();
    const password = $("#login-password").val();

    // ログイン情報の判定
    if(loginId === "test" && password === "pass2026"){

        // ログイン成功
        $("#login-error").text("");
        // ログイン画面を非表示にして、マイページを表示する
        $("#login-page").hide();
        $("#mypage").show();
    
    } else {

        // ログイン失敗
        $("#login-error").text("IDまたはパスワードが違います。");
    }
});

// ⭐マイページ⭐
// ログアウト動作
$("#logout-btn").on("click",function(){
    // マイページを非表示にして、ログイン画面に戻る
    $("#mypage").hide();
    $("#login-page").show();
    
    // IDとパスワードを空にする
    $("#login-id").val("");
    $("#login-password").val("");
})

// 入力画面に移動する
$("#go-input-btn").on("click",function(){
    // マイページを非表示にして、入力画面を表示させる
    $("#mypage").hide();
    $("#input-page").show();
})

// 入力内容を記録する
$("#save-btn").on("click",async function(){

      // 入力欄から値を取得する
    const event = $("#event").val();
    const emotion = $("#emotion").val();
    const reason = $("#reason").val();
    const value = $("#value").val();

      // すべて空欄で保存しようとしたときの挙動
    if(
        event.trim() === "" &&
        emotion.trim() === "" &&
        reason.trim() === "" &&
        value.trim() === ""
    ){
        alert("どれか1つは入力してね！");
        return;
    }

    
    // 複数の入力内容を１つのオブジェクトにまとめる
    const record = {
        id: Date.now(),
        createdAt: new Date().toISOString(),
        event: event,
        emotion: emotion,
        reason: reason,
        value: value
    };

    // Firebaseに保存する
    try {
        // 新しい記録の保存場所を作る
        const newPostRef = push(dbRef);
        // Firebaseに記録を保存する
        await set(newPostRef, record);
        alert("マイポケットに仕舞いました！");
    


    // 保存した後、入力欄をクリアする
    $("#event").val("");
    $("#emotion").val("");
    $("#reason").val("");
    $("#value").val("");

    } catch(error){
        console.error(error);
        alert("保存に失敗しました。")
    }

});



// 入力画面からマイページへ戻る
$("#input-back-btn").on("click", function() {

    $("#input-page").hide();
    $("#mypage").show();

});




// 記録/閲覧画面に移動する
$("#go-records-btn").on("click",function(){
    // マイページを非表示にして、記録/閲覧画面を表示させる
    $("#mypage").hide();
    $("#records-page").show();
})


// ⭐記録/閲覧画面⭐
// Firebaseからデータを取得する
onValue(dbRef, function(snapshot){

    // Firebaseのデータを取得
    const data = snapshot.val();

    // データを配列に変換する
    const records = Object.entries(data || {});

    // 日時の新しい順に並び替える
    records.sort(function(a,b){
        return new Date(b[1].createdAt) - new Date(a[1].createdAt);
    });


    // ⭐AI分析用にマイピースをまとめる⭐
    myPieces = records.map(function(item){

    const record = item[1];

    return {
        event: record.event || "",
        emotion: record.emotion || "",
        reason: record.reason || "",
        value: record.value || ""
    };

    });


    // ⭐蓄積したマイピースの件数を更新する⭐
    $("#piece-count").text(myPieces.length);

    // 表示中の記録を一度消す
    $("#records-list").empty();

    // 記録がない場合
    if(records.length === 0){

        $("#records-list").text("まだマイピースはありません。");

    } else {

        // 記録を新しい順に表示する
        for(let i = 0; i < records.length; i++){

            const key = records[i][0];
            const record = records[i][1];

            // 記録日時を読みやすい形にする
            const date = new Date(record.createdAt).toLocaleString("ja-JP");

            // 記録カードを作る
            const card = $("<div>").addClass("record-card");

            // 記録日時を追加
            card.append($("<h3>").text(date));

           // ⭐4つの回答を項目ごとに表示する⭐
            card.append(
                $("<div>").addClass("record-item")
                    .append($("<h4>").text("出来事"))
                    .append($("<p>").text(record.event || "未記入"))
            );

            card.append(
                $("<div>").addClass("record-item")
                    .append($("<h4>").text("感情"))
                    .append($("<p>").text(record.emotion || "未記入"))
            );

            card.append(
                $("<div>").addClass("record-item")
                    .append($("<h4>").text("理由"))
                    .append($("<p>").text(record.reason || "未記入"))
            );

            card.append(
                $("<div>").addClass("record-item")
                    .append($("<h4>").text("価値観"))
                    .append($("<p>").text(record.value || "未記入"))
            );

    // ⭐削除ボタンを作成する
    const deleteBtn = $("<button>")
        .text("このマイピースを削除する")
        .addClass("delete-btn");

    // ⭐削除ボタンをクリックしたときの処理
    deleteBtn.on("click", async function(){

        // 削除するか確認する
        const answer = confirm("このマイピースを削除しますか？");

        // キャンセルした場合
        if (!answer){
            return;
        }

        try {
            // Firebaseから対象の記録を削除する
            await remove(ref(db, "mypocket001/" + key));

        } catch(error){
            console.error(error);
            alert("削除に失敗しました。");
        }

    });

    // 作成した削除ボタンをカードに追加
    card.append(deleteBtn);

    // 完成したカードを画面に追加
    $("#records-list").append(card);


        }
    }

}, function(error){

    // AI分析用のデータを空にする
    myPieces = [];

    $("#piece-count").text("―");

    console.error(error);

    $("#records-list").text("記録を読み込めませんでした。");

});



// 記録/閲覧画面からマイページへ戻る
$("#records-back-btn").on("click", function() {

    $("#records-page").hide();
    $("#mypage").show();

});


// ⭐AI分析画面⭐

    // マイページからAI分析画面に移動する
    $("#go-analysis-btn").on("click", function(){

        $("#mypage").hide();
        $("#analysis-page").show();

        // 蓄積したマイピースの件数を表示する
        $("#piece-count").text(myPieces.length);

    });

    // AI分析画面からマイページへ戻る
    $("#analysis-back-btn").on("click", function(){

        $("#analysis-page").hide();
        $("#mypage").show();

    });


// ⭐AI分析結果を画面に表示する関数⭐
function displayAnalysis(result, isNewAnalysis = true){

    displayCandidates(
        "strengths-list", result.strengths, isNewAnalysis
    );

    displayCandidates(
        "values-list", result.values, isNewAnalysis
    );

    displayCandidates(
        "purposes-list", result.purposes, isNewAnalysis
    );

}


// ⭐候補を表示・選択する関数⭐
function displayCandidates(listId, candidates, isNewAnalysis){

    const list = $("#" + listId);

    // 前回の候補を消す
    list.empty();

    // 保存済みメッセージの表示欄を取得する
    const savedBox = $("#" + listId + "-saved-box");

    // 編集欄を取得する
    const editBox = $("#" + listId + "-edit-box");

    // ⭐候補の表示・非表示を切り替える⭐
    if(
        !isNewAnalysis &&
        savedBox.data("hasSavedMessage") &&
        editBox.css("display") === "none"
    ){

        list.hide();

    } else {

        list.show();

    }

        // 候補がない場合
        if(candidates.length === 0){
        list.text("今回は候補を見つけられませんでした。");
        }


    // 候補を1つずつ表示する
    for(let i = 0; i < candidates.length; i++){

        const radio = $("<input>")
            .attr("type", "radio")
            .attr("name", listId)
            .val(candidates[i]);

        const label = $("<label>")
            .append(radio)
            .append($("<span>").text(candidates[i]));

    // 候補を選択したときの処理
    radio.on("change", function(){

        const message = $(this).val();

        // 選択した文章を編集欄に入力する
        $("#" + listId + "-edit")
            .val(message)
            .data("originalCandidate", message);

        // 保存済みメッセージを非表示にする
        $("#" + listId + "-saved-box").hide();

        // 編集欄を表示する
        $("#" + listId + "-edit-box").show();

    });

        list.append(
            $("<div>")
                .addClass("analysis-candidate")
                .append(label)
        );

    }

    // ⭐今は選ばないという選択肢⭐
    const skipRadio = $("<input>")
        .attr("type", "radio")
        .attr("name", listId);

    skipRadio.on("change", function(){

    // 編集欄を空にする
    $("#" + listId + "-edit").val("");

    // 編集欄を非表示にする
    $("#" + listId + "-edit-box").hide();

    // 保存済みメッセージがあれば再表示する
    const savedBox = $("#" + listId + "-saved-box");

    if(savedBox.data("hasSavedMessage")){

    savedBox.show();

    // ⭐AIの選択肢を非表示にする⭐
    list.hide();

    }

    });

    list.append(
        $("<div>").append(
            $("<label>")
                .append(skipRadio)
                .append($("<span>").text("今は選ばない"))
        )
    );

}

// ⭐編集・保存機能を作成する関数⭐
function setupMessageEditor(listId, field, title){

    const list = $("#" + listId);

    // Firebaseの保存先を指定する
    const messageRef = ref(db, "currentSelf/" + field);

    // 保存済みのメッセージを保持する
    let savedMessage = null;


    // ⭐文章の編集欄を作成する⭐
    const editArea = $("<textarea>")
        .attr("id", listId + "-edit")
        .attr("rows", 3)
        .addClass("analysis-edit");

    const editBox = $("<div>")
        .attr("id", listId + "-edit-box")
        .addClass("analysis-edit-box");

    // 保存ボタンを作成する
    const saveBtn = $("<button>")
        .attr("type", "button")
        .text("保存する")
        .addClass("message-save-btn");

    editBox.append(
        $("<p>").text("自分の言葉に編集する")
    );

    editBox.append(editArea);
    editBox.append(saveBtn);

    // 最初は編集欄を非表示にする
    editBox.hide();


    // ⭐保存済みメッセージの表示欄を作成する⭐
    const savedBox = $("<div>")
        .attr("id", listId + "-saved-box")
        .addClass("saved-message-box");

    const savedText = $("<p>")
        .addClass("saved-message-text");

    // 編集ボタンを作成する
    const editBtn = $("<button>")
        .attr("type", "button")
        .text("編集する")
        .addClass("message-edit-btn");

        savedBox.append(
            $("<h4>").text(title)
        );

        savedBox.append(savedText);
        savedBox.append(editBtn);

    // 最初は非表示にする
    savedBox.hide();

    // 編集欄と保存済み表示欄を画面に追加する
    list.after(editBox, savedBox);


    // ⭐保存ボタンを押したときの処理⭐
    saveBtn.on("click", async function(){

        const message = editArea.val().trim();

        // 空欄の場合は保存しない
        if(message === ""){
            alert("メッセージを入力してね！");
            return;
        }

        // 保存するデータをまとめる
        const messageData = {
            originalCandidate: editArea.data("originalCandidate") || "",
            text: message,
            updatedAt: new Date().toISOString()
        };

        // 保存中の二重操作を防止する
        saveBtn.prop("disabled", true);
        editArea.prop("disabled", true);
        editBtn.prop("disabled", true);
        $("#analyze-btn").prop("disabled", true);
        list.find("input").prop("disabled", true);

        // ⭐他の項目も操作できないようにする⭐
        $("#analysis-results").prop("inert", true);

       try {

        // Firebaseに保存する
        await set(messageRef, messageData);

        // 編集欄を閉じる
        editBox.hide();

        // ⭐AIの選択肢を非表示にする⭐
        list.hide();

        // 保存済みメッセージを表示する
        savedText.text(message);
        savedBox.show();

        // 候補の選択状態を解除する
        list.find("input").prop("checked", false);

        alert("今の自分の言葉として保存しました！");

        } catch(error){

        console.error(error);
        alert("保存に失敗しました。");

        } finally {

            saveBtn.prop("disabled", false);
            editArea.prop("disabled", false);
            editBtn.prop("disabled", false);
            $("#analyze-btn").prop("disabled", false);
            list.find("input").prop("disabled", false);

            // ⭐他の項目も再び操作できるようにする⭐
            $("#analysis-results").prop("inert", false);

        }

    });


    // ⭐編集ボタンを押したときの処理⭐
    editBtn.on("click", function(){

        if(!savedMessage){
            return;
        }

        // 保存済みの文章を編集欄に入力する
        editArea.val(savedMessage.text);

        // 元のAI候補も引き継ぐ
        editArea.data(
            "originalCandidate",
            savedMessage.originalCandidate || ""
        );

        // 候補の選択状態を解除する
        list.find("input").prop("checked", false);

        // 保存済みメッセージを非表示にする
        savedBox.hide();

        // ⭐AIの選択肢を再表示する⭐
        list.show();

        // 編集欄を表示する
        editBox.show();

        });


// ⭐Firebaseから保存済みメッセージを取得する⭐
onValue(messageRef, function(snapshot){

    savedMessage = snapshot.val();

    // 保存済みデータの有無を保持する
    savedBox.data("hasSavedMessage", Boolean(savedMessage));

    if(savedMessage){

        // 保存済みの文章を表示する
        savedText.text(savedMessage.text);

        // ⭐マイページにも保存済みの文章を表示する⭐
        $("#mypage-" + field).text(savedMessage.text);

        // 編集中でなければ表示する
        if(editBox.css("display") === "none"){
            savedBox.show();
            list.hide();
        }

    } else {

        savedBox.hide();
        list.show();

        // ⭐まだ保存されていない場合の表示⭐
        $("#mypage-" + field).text("まだ保存されていません。");

    }

}, function(error){

    savedMessage = null;
    savedBox.data("hasSavedMessage", false);
    savedBox.hide();

    // ⭐読み込みに失敗した場合の表示⭐
    $("#mypage-" + field).text("読み込めませんでした。");

    console.error(error);

});

}


        // ⭐3種類の編集・保存機能を準備する⭐
        setupMessageEditor(
            "strengths-list",
            "strengths",
            "いまの自分の強み"
        );

        setupMessageEditor(
            "values-list",
            "values",
            "いまの自分の価値観・大事にしていること"
        );

        setupMessageEditor(
            "purposes-list",
            "purposes",
            "いまの自分から未来に向けたスローガン（個人パーパス）"
        );

        // ⭐Firebaseから前回のAI分析結果を復元する⭐
        async function restoreLatestAnalysis(){

    try {

        // Firebaseから前回の分析結果を取得する
        const snapshot = await get(latestAnalysisRef);

        const data = snapshot.val();

        // 保存された分析結果がない場合
        // または新しい分析がすでに完了している場合
        if(!data || hasNewAnalysis){
            return;
        }

        // 保存された候補を配列として取得する
        const result = {
            strengths: restoreCandidates(data.strengths),
            values: restoreCandidates(data.values),
            purposes: restoreCandidates(data.purposes)
        };

        // 前回の分析結果を復元する
        displayAnalysis(result, false);

        console.log("前回のAI分析結果を復元しました。");

    } catch(error){

        console.error(error);

    }

}


// ⭐保存された候補の形式を確認する関数⭐
function restoreCandidates(candidates){

    if(!Array.isArray(candidates)){
        return [];
    }

    return candidates.filter(function(item){

        return typeof item === "string" &&
               item.trim() !== "";

    }).slice(0, 3);

}


// ⭐アプリ起動時に前回の分析結果を復元する⭐
restoreLatestAnalysis();

// ⭐AI分析の処理状況を画面に表示する関数⭐
function showAnalysisStatus(message, state = "info"){

    $("#analysis-status")
        .text(message)
        .attr("data-state", state);

}


// ⭐503エラーが発生した場合にAI分析を再試行する⭐
async function analyzeWithRetry(myPieces){

    // 最大3回まで分析を試みる
    for(let i = 0; i < 3; i++){

        try {

            // ⭐現在の分析回数を画面に表示する⭐
            showAnalysisStatus(
                "マイピースを読み解いています。" +
                "（" + (i + 1) + "回目／最大3回）",
                "info"
            );

            // Geminiに分析を依頼する
            return await analyzeMyPieces(myPieces);

        } catch(error){

            // 503以外のエラー、または3回目の失敗
            if(error.status !== 503 || i === 2){

                throw error;

            }

            // 1回目の失敗後は10秒、2回目は20秒待つ
            const waitTime = 10000 * (2 ** i);

            // コンソールに再試行の状況を表示する
            console.log(
                "AIが混み合っています。" +
                (waitTime / 1000) +
                "秒後に再試行します。"
            );

            // ⭐再試行の状況を画面にも表示する⭐
            showAnalysisStatus(
                "AIが混み合っています。" +
                (waitTime / 1000) +
                "秒後に自動で再試行します。" +
                "（" + (i + 2) + "回目／最大3回）",
                "retry"
            );

            // 指定した時間だけ待機する
            await new Promise(function(resolve){

                setTimeout(resolve, waitTime);

            });

        }

    }

}


// ⭐AI分析ボタンを押したときの処理⭐
$("#analyze-btn").on("click", async function(){

    // マイピースがない場合
    if(myPieces.length === 0){

        alert("まずはマイピースを仕舞ってね！");
        return;

    }

    // 分析ボタンを取得する
    const analyzeBtn = $("#analyze-btn");

    // ボタンの元の文章を保持する
    const originalText = analyzeBtn.text();

        // 分析中はボタンを押せないようにする
        analyzeBtn.prop("disabled", true);

        // ⭐分析中は候補の選択・編集・保存もできないようにする⭐
        $("#analysis-results").prop("inert", true);

        // 分析中のメッセージを表示する
        analyzeBtn.text("マイピースを読み解いています…");

          try {

        // 再試行機能を使ってマイピースを分析する
        const result = await analyzeWithRetry(myPieces);

        // 新しいAI分析が完了したことを記録する
        hasNewAnalysis = true;

        // AIの分析結果を画面に表示する
        displayAnalysis(result);

       // ⭐AI分析結果をFirebaseに保存する⭐
        try {

            showAnalysisStatus(
                "分析が完了しました。候補を保存しています。",
                "info"
            );

            await set(latestAnalysisRef, {

                strengths: result.strengths,
                values: result.values,
                purposes: result.purposes,
                analyzedAt: new Date().toISOString()

            });

            console.log("AI分析結果を保存しました。");

            // ⭐分析成功のメッセージ⭐
            showAnalysisStatus(
                "新しい分析結果が届きました。" +
                "自分にしっくりくる言葉を探してみよう。",
                "success"
            );

            } catch(saveError){

                console.error(saveError);

                showAnalysisStatus(
                    "分析はできましたが、候補の保存に失敗しました。",
                    "error"
                );

            }

    } catch(error){

        // エラーの詳細をコンソールに表示する
        console.error(error);

    // ⭐エラーの原因に応じてメッセージを変更する⭐

let message;

if(error.status === 503){

    message =
        "現在AIが混み合っています。" +
        "時間をおいてお試しください。";

} else if(error.status === 429){

    message =
        "AIの利用上限に達しました。" +
        "時間をおいてお試しください。";

} else if(error.status === 401 || error.status === 403){

    message = "AIの接続設定に問題があります。";

} else if(error.status === 404){

    message = "AIモデルの設定に問題があります。";

} else if(error.status === 400){

    message = "AIへの送信設定に問題があります。";

} else if(
    error instanceof SyntaxError ||
    error.code === "INVALID_FORMAT"
){

    message =
        "AIの回答を正しく読み取れませんでした。" +
        "再度お試しください。";

} else if(error.code === "TIMEOUT"){

    message =
        "AIからの回答に時間がかかっています。" +
        "時間をおいて、もう一度お試しください。";

} else if(error.code === "NETWORK_ERROR"){

    message =
        "通信に失敗しました。" +
        "通信環境を確認してください。";

} else {

    message =
        "分析に失敗しました。" +
        "再度お試しください。";

}

// ⭐エラーの内容を画面に表示する⭐
showAnalysisStatus(
    message + " 保存済みの自分の言葉は変更されていません。",
    "error"
);

    } finally {

    // 分析ボタンを再び押せるようにする
    analyzeBtn.prop("disabled", false);

    // ⭐候補の選択・編集・保存を再び可能にする⭐
    $("#analysis-results").prop("inert", false);

    // ボタンの文章を元に戻す
    analyzeBtn.text(originalText);

    }

});