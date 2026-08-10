/* =========================================================
   ELEMENTOS PRINCIPAIS
========================================================= */

const callCard =
    document.getElementById("callCard");

const callAudio =
    document.getElementById("callAudio");

const notificationAudio =
    document.getElementById("notificationAudio");

const roarAudio =
    document.getElementById("roarAudio");

const ramielAudio =
    document.getElementById("ramielAudio");

const acceptCall =
    document.getElementById("acceptCall");

const callCountdown =
    document.getElementById("callCountdown");

const callProgress =
    document.getElementById("callProgress");

const discordNotifications =
    document.getElementById("discordNotifications");

const belugaDoom =
    document.getElementById("belugaDoom");

const doomCountdown =
    document.getElementById("doomCountdown");

const belugaFinal =
    document.getElementById("belugaFinal");

const belugaGame =
    document.getElementById("belugaGame");

const callTargets =
    document.getElementById("callTargets");

const gameScore =
    document.getElementById("gameScore");

const gameMisses =
    document.getElementById("gameMisses");

const gameCombo =
    document.getElementById("gameCombo");

const gameProgress =
    document.getElementById("gameProgress");

const gameMessage =
    document.getElementById("gameMessage");

const gameResult =
    document.getElementById("gameResult");

const gameResultTitle =
    document.getElementById("gameResultTitle");

const gameResultText =
    document.getElementById("gameResultText");

const screenShutdown =
    document.getElementById("screenShutdown");


/* =========================================================
   ESTADO GLOBAL
========================================================= */

let callTimer = null;
let callStartedAt = 0;

let doomTimer = null;

let callAccepted = false;
let eventCancelled = false;


/* =========================================================
   CONTROLE DAS MENSAGENS DO BELUGA
========================================================= */

let belugaMessageTimer = null;
let belugaMessageCount = 0;


/* =========================================================
   ESTADO DO MINIGAME
========================================================= */

let gameRunning = false;

let gameScoreValue = 0;
let gameMissesValue = 0;
let gameComboValue = 0;

let gameStartTime = 0;
let gameDuration = 30000;

let gameSpawnTimer = null;
let gameProgressTimer = null;
let gameEndTimer = null;

let activeTargets = new Set();

let failureLevel = 0;


/* =========================================================
   CONFIGURAÇÕES DO MINIGAME
   DEIXADO MAIS FÁCIL
========================================================= */

/*
   Antes:
   15 acertos

   Agora:
   12 acertos
*/

const GAME_REQUIRED_SCORE = 12;


/*
   Antes:
   5 erros

   Agora:
   7 erros
*/

const GAME_MAX_MISSES = 7;


/*
   Antes:
   950ms

   Agora:
   1500ms

   Cada chamada fica muito mais tempo
   disponível para ser atendida.
*/

const TARGET_LIFETIME = 1500;


/*
   As chamadas aparecem mais devagar.
*/

const MIN_SPAWN_DELAY = 500;

const MAX_SPAWN_DELAY = 900;


/* =========================================================
   DESBLOQUEIO DE ÁUDIO
========================================================= */

let audioUnlocked = false;


async function unlockAudio() {

    if (audioUnlocked) {
        return;
    }


    const audios = [
        callAudio,
        notificationAudio,
        roarAudio,
        ramielAudio
    ];


    for (const audio of audios) {

        if (!audio) {
            continue;
        }


        try {

            audio.muted = true;

            await audio.play();

            audio.pause();

            audio.currentTime = 0;

            audio.muted = false;

        } catch (error) {

            audio.muted = false;

        }

    }


    audioUnlocked = true;

}


/*
   Primeira interação do usuário
   desbloqueia os áudios.
*/

document.addEventListener(
    "pointerdown",
    unlockAudio,
    {
        passive: true
    }
);


document.addEventListener(
    "keydown",
    unlockAudio
);


/* =========================================================
   FUNÇÃO DE SOM
========================================================= */

function playSound(audio, volume = 1) {

    if (!audio) {
        return;
    }


    try {

        audio.pause();

        audio.currentTime = 0;

        audio.volume = volume;

        const promise =
            audio.play();


        if (promise) {

            promise.catch(() => {

                console.warn(
                    "Áudio bloqueado pelo navegador."
                );

            });

        }

    } catch (error) {

        console.warn(
            "Erro ao tocar áudio:",
            error
        );

    }

}


/* =========================================================
   CHAMADA INICIAL DO BELUGA
========================================================= */

function startBelugaCall() {

    if (eventCancelled) {
        return;
    }


    callAccepted = false;


    callCard.classList.remove(
        "hidden"
    );


    callCountdown.textContent =
        "7";


    callProgress.style.width =
        "100%";


    /*
       Toca o áudio da chamada.
    */

    playSound(
        callAudio,
        .8
    );


    callStartedAt =
        performance.now();


    /*
       Começa a contagem baseada
       em tempo real.
    */

    callTimer =
        requestAnimationFrame(
            updateCall
        );


    /*
       Exatamente 7 segundos.
    */

    setTimeout(() => {

        if (
            !callAccepted &&
            !eventCancelled
        ) {

            finishCallWithoutAnswer();

        }

    }, 7000);

}


/* =========================================================
   CONTADOR DA CHAMADA
========================================================= */

function updateCall(now) {

    if (
        callAccepted ||
        eventCancelled
    ) {

        return;

    }


    const elapsed =
        now - callStartedAt;


    const remaining =
        Math.max(
            0,
            7000 - elapsed
        );


    const seconds =
        Math.ceil(
            remaining / 1000
        );


    callCountdown.textContent =
        seconds;


    const percentage =
        Math.max(
            0,
            (remaining / 7000) * 100
        );


    callProgress.style.width =
        percentage + "%";


    if (remaining > 0) {

        callTimer =
            requestAnimationFrame(
                updateCall
            );

    }

}


/* =========================================================
   ACEITAR A PRIMEIRA CHAMADA
========================================================= */

acceptCall.addEventListener(
    "click",
    acceptBelugaCall
);


function acceptBelugaCall() {

    if (
        callAccepted ||
        eventCancelled
    ) {

        return;

    }


    callAccepted = true;

    eventCancelled = true;


    /*
       Cancela a contagem.
    */

    cancelAnimationFrame(
        callTimer
    );


    /*
       Cancela as mensagens caso
       alguma já tenha sido criada.
    */

    stopBelugaMessages();


    /*
       Para o áudio da chamada.
    */

    callAudio.pause();

    callAudio.currentTime = 0;


    /*
       Remove o card.
    */

    callCard.classList.add(
        "call-accepted"
    );


    setTimeout(() => {

        callCard.classList.add(
            "hidden"
        );

    }, 500);


    /*
       Mostra confirmação.
    */

    showAcceptedNotification();

}


/* =========================================================
   NOTIFICAÇÃO DE CHAMADA ATENDIDA
========================================================= */

function showAcceptedNotification() {

    if (!discordNotifications) {
        return;
    }


    const notification =
        document.createElement("div");


    notification.className =
        "discord-notification accepted";


    notification.innerHTML = `
        <img
            src="images.png"
            alt="Beluga"
        >

        <div>
            <strong>Beluga</strong>

            <span>
                Chamada atendida ✓
            </span>
        </div>
    `;


    discordNotifications.appendChild(
        notification
    );


    setTimeout(() => {

        notification.classList.add(
            "notification-hide"
        );

    }, 2500);


    setTimeout(() => {

        notification.remove();

    }, 3200);

}


/* =========================================================
   MENSAGENS DO BELUGA
========================================================= */

function startBelugaMessages() {

    if (eventCancelled) {
        return;
    }


    /*
       Evita iniciar duas sequências
       ao mesmo tempo.
    */

    stopBelugaMessages();


    belugaMessageCount = 0;


    const messages = [

        "ATENDE AÍ",

        "BELUGA ESTÁ TE CHAMANDO",

        "POR QUE VOCÊ NÃO ATENDEU?",

        "ATENDE A CHAMADA",

        "BELUGA ESTÁ ESPERANDO",

        "ATENDE",

        "VOCÊ ESTÁ ME IGNORANDO?",

        "ATENDE A CHAMADA AGORA",

        "📞 BELUGA ESTÁ CHAMANDO",

        "ATENDE AÍ!!!",

        "VOCÊ NÃO VAI ESCAPAR",

        "ATENDE O BELUGA",

        "POR FAVOR ATENDE",

        "ATENDE LOGO",

        "BELUGA QUER FALAR COM VOCÊ"

    ];


    function sendMessage() {

        if (eventCancelled) {

            stopBelugaMessages();

            return;

        }


        if (!discordNotifications) {
            return;
        }


        const message =
            messages[
                belugaMessageCount %
                messages.length
            ];


        belugaMessageCount++;


        /*
           Cria a notificação.
        */

        const notification =
            document.createElement("div");


        notification.className =
            "discord-notification beluga-message";


        notification.innerHTML = `
            <img
                src="images.png"
                alt="Beluga"
            >

            <div class="beluga-message-content">

                <strong>
                    Beluga
                </strong>

                <span>
                    ${message}
                </span>

            </div>
        `;


        /*
           Adiciona no canto da tela.
        */

        discordNotifications.appendChild(
            notification
        );


        /*
           Som individual de cada mensagem.
        */

        playSound(
            notificationAudio,
            .75
        );


        /*
           Faz a mensagem desaparecer
           suavemente.
        */

        setTimeout(() => {

            if (
                notification &&
                notification.parentNode
            ) {

                notification.classList.add(
                    "notification-hide"
                );

            }

        }, 2800);


        setTimeout(() => {

            if (
                notification &&
                notification.parentNode
            ) {

                notification.remove();

            }

        }, 3500);


        /*
           Próxima mensagem.

           850ms entre mensagens.
        */

        belugaMessageTimer =
            setTimeout(
                sendMessage,
                850
            );

    }


    /*
       Primeira mensagem imediatamente.
    */

    sendMessage();

}


/* =========================================================
   PARAR MENSAGENS
========================================================= */

function stopBelugaMessages() {

    if (belugaMessageTimer) {

        clearTimeout(
            belugaMessageTimer
        );

        belugaMessageTimer =
            null;

    }

}


/* =========================================================
   CHAMADA NÃO ATENDIDA
========================================================= */

function finishCallWithoutAnswer() {

    if (
        callAccepted ||
        eventCancelled
    ) {

        return;

    }


    cancelAnimationFrame(
        callTimer
    );


    /*
       Para o áudio da chamada.
    */

    callAudio.pause();

    callAudio.currentTime =
        0;


    callCountdown.textContent =
        "0";


    callProgress.style.width =
        "0%";


    callCard.classList.add(
        "call-ending"
    );


    /*
       =====================================================
       IMPORTANTE

       As mensagens começam exatamente aqui,
       quando a primeira chamada termina sem
       ser atendida.
       =====================================================
    */

    startBelugaMessages();


    /*
       Remove o card.
    */

    setTimeout(() => {

        callCard.classList.add(
            "hidden"
        );


        callCard.classList.remove(
            "call-ending"
        );


        /*
           Depois começa a espera EXATA
           de 5 segundos.
        */

        startFiveSecondWait();

    }, 200);

}


/* =========================================================
   ESPERA EXATA DE 5 SEGUNDOS
========================================================= */

function startFiveSecondWait() {

    if (eventCancelled) {
        return;
    }


    const waitStart =
        performance.now();


    function updateWait(now) {

        if (eventCancelled) {
            return;
        }


        const elapsed =
            now - waitStart;


        if (elapsed >= 5000) {

            startDoomEvent();

            return;

        }


        requestAnimationFrame(
            updateWait
        );

    }


    requestAnimationFrame(
        updateWait
    );

}


/* =========================================================
   EVENTO DA TELA PRETA
========================================================= */

function startDoomEvent() {

    if (eventCancelled) {
        return;
    }


    belugaDoom.classList.remove(
        "hidden"
    );


    belugaFinal.classList.add(
        "hidden"
    );


    doomCountdown.classList.remove(
        "hidden"
    );


    doomCountdown.textContent =
        "7";


    let number = 7;


    doomCountdown.classList.add(
        "doom-number-enter"
    );


    doomTimer =
        setInterval(() => {

            number--;


            if (number <= 0) {

                clearInterval(
                    doomTimer
                );


                doomCountdown.textContent =
                    "";


                startFinalBeluga();


                return;

            }


            doomCountdown.textContent =
                number;


            doomCountdown.classList.remove(
                "doom-number-enter"
            );


            void doomCountdown.offsetWidth;


            doomCountdown.classList.add(
                "doom-number-enter"
            );


        }, 1000);

}


/* =========================================================
   BELUGA GIGANTE
========================================================= */

function startFinalBeluga() {

    if (eventCancelled) {
        return;
    }


    doomCountdown.classList.add(
        "hidden"
    );


    belugaFinal.classList.remove(
        "hidden"
    );


    /*
       O roar fica em LOOP.
    */

    roarAudio.loop = true;

    roarAudio.volume = .85;


    playSound(
        roarAudio,
        .85
    );


    /*
       Pequena pausa dramática antes
       de começar o minigame.
    */

    setTimeout(() => {

        if (!eventCancelled) {

            startBelugaGame();

        }

    }, 1800);

}


/* =========================================================
   INICIAR MINIGAME
========================================================= */

function startBelugaGame() {

    if (eventCancelled) {
        return;
    }


    belugaDoom.classList.add(
        "hidden"
    );


    belugaGame.classList.remove(
        "hidden"
    );


    gameRunning = true;


    gameScoreValue = 0;

    gameMissesValue = 0;

    gameComboValue = 0;

    failureLevel = 0;


    activeTargets.clear();


    /*
       Atualiza a interface.
    */

    gameScore.textContent =
        "0";


    gameMisses.textContent =
        "0";


    gameCombo.textContent =
        "0";


    gameProgress.style.width =
        "100%";


    gameResult.classList.add(
        "hidden"
    );


    gameMessage.textContent =
        "ATENDA!";


    /*
       Remove qualquer filtro residual.
    */

    belugaGame.style.filter =
        "none";


    belugaGame.classList.remove(
        "game-failing"
    );


    /*
       Início do minigame.
    */

    gameStartTime =
        performance.now();


    /*
       Tempo total do minigame:
       30 segundos.
    */

    gameEndTimer =
        setTimeout(() => {

            finishGame();

        }, gameDuration);


    /*
       Começa a gerar chamadas.
    */

    scheduleNextTarget();


    /*
       Começa barra de progresso.
    */

    gameProgressTimer =
        requestAnimationFrame(
            updateGameProgress
        );

}


/* =========================================================
   PROGRESSO DO MINIGAME
========================================================= */

function updateGameProgress(now) {

    if (!gameRunning) {
        return;
    }


    const elapsed =
        now - gameStartTime;


    const remaining =
        Math.max(
            0,
            gameDuration - elapsed
        );


    const percentage =
        (
            remaining /
            gameDuration
        ) * 100;


    gameProgress.style.width =
        percentage + "%";


    if (remaining > 0) {

        gameProgressTimer =
            requestAnimationFrame(
                updateGameProgress
            );

    }

}


/* =========================================================
   AGENDAR PRÓXIMA CHAMADA
========================================================= */

function scheduleNextTarget() {

    if (!gameRunning) {
        return;
    }


    /*
       Chamadas aparecem mais devagar.
    */

    const delay =
        MIN_SPAWN_DELAY +
        Math.random() *
        (
            MAX_SPAWN_DELAY -
            MIN_SPAWN_DELAY
        );


    gameSpawnTimer =
        setTimeout(() => {

            spawnCallTarget();

            scheduleNextTarget();

        }, delay);

}


/* =========================================================
   CRIAR ALVO
========================================================= */

function spawnCallTarget() {

    if (!gameRunning) {
        return;
    }


    const target =
        document.createElement(
            "div"
        );


    target.className =
        "call-target";


    /*
       Mantém os alvos longe das
       extremidades da tela.
    */

    const marginX =
        Math.min(
            140,
            window.innerWidth * .14
        );


    const marginY =
        Math.min(
            170,
            window.innerHeight * .17
        );


    const x =
        marginX +
        Math.random() *
        (
            window.innerWidth -
            marginX * 2
        );


    const y =
        marginY +
        Math.random() *
        (
            window.innerHeight -
            marginY * 2
        );


    target.style.left =
        x + "px";


    target.style.top =
        y + "px";


    callTargets.appendChild(
        target
    );


    activeTargets.add(
        target
    );


    /*
       Cada alvo dura 1,5 segundo.
    */

    const timeout =
        setTimeout(() => {

            if (
                activeTargets.has(
                    target
                )
            ) {

                missTarget(
                    target
                );

            }

        }, TARGET_LIFETIME);


    target.dataset.timeout =
        timeout;


    target.addEventListener(
        "pointerdown",
        (event) => {

            event.preventDefault();

            hitTarget(
                target
            );

        }
    );

}


/* =========================================================
   ACERTO DE CHAMADA
========================================================= */

function hitTarget(target) {

    if (!gameRunning) {
        return;
    }


    if (
        !activeTargets.has(
            target
        )
    ) {

        return;

    }


    activeTargets.delete(
        target
    );


    clearTimeout(
        Number(
            target.dataset.timeout
        )
    );


    target.classList.add(
        "target-hit"
    );


    gameScoreValue++;

    gameComboValue++;


    gameScore.textContent =
        gameScoreValue;


    gameCombo.textContent =
        gameComboValue;


    /*
       Efeito visual.
    */

    createHitEffect(
        target
    );


    setTimeout(() => {

        target.remove();

    }, 120);


    /*
       12 acertos = vitória.
    */

    if (
        gameScoreValue >=
        GAME_REQUIRED_SCORE
    ) {

        finishGame(
            true
        );

    }

}


/* =========================================================
   ERRO / CHAMADA PERDIDA
========================================================= */

function missTarget(target) {

    if (!gameRunning) {
        return;
    }


    activeTargets.delete(
        target
    );


    clearTimeout(
        Number(
            target.dataset.timeout
        )
    );


    target.classList.add(
        "target-missed"
    );


    gameMissesValue++;

    gameComboValue = 0;


    gameMisses.textContent =
        gameMissesValue;


    gameCombo.textContent =
        "0";


    /*
       Aumenta um pouco o efeito
       negativo a cada erro.
    */

    failureLevel++;


    belugaGame.style.filter =
        `
        invert(${failureLevel * 0.05})
        hue-rotate(${failureLevel * 8}deg)
        `;


    belugaGame.classList.add(
        "game-failing"
    );


    setTimeout(() => {

        target.remove();

    }, 150);


    /*
       7 erros = derrota.
    */

    if (
        gameMissesValue >=
        GAME_MAX_MISSES
    ) {

        finishGame(
            false
        );

    }

}


/* =========================================================
   EFEITO DE ACERTO
========================================================= */

function createHitEffect(target) {

    const rect =
        target.getBoundingClientRect();


    const effect =
        document.createElement(
            "div"
        );


    effect.style.position =
        "fixed";


    effect.style.left =
        (
            rect.left +
            rect.width / 2
        ) + "px";


    effect.style.top =
        (
            rect.top +
            rect.height / 2
        ) + "px";


    effect.style.width =
        "40px";


    effect.style.height =
        "40px";


    effect.style.border =
        "4px solid #00ff99";


    effect.style.borderRadius =
        "50%";


    effect.style.transform =
        "translate(-50%,-50%)";


    effect.style.zIndex =
        "1000";


    effect.style.pointerEvents =
        "none";


    effect.style.boxShadow =
        "0 0 30px #00ff99";


    effect.style.animation =
        "hitExplosion .4s ease-out forwards";


    document.body.appendChild(
        effect
    );


    setTimeout(() => {

        effect.remove();

    }, 450);

}


/* =========================================================
   FINAL DO MINIGAME
========================================================= */

function finishGame(
    success = false
) {

    if (!gameRunning) {
        return;
    }


    gameRunning = false;


    clearTimeout(
        gameSpawnTimer
    );


    clearTimeout(
        gameEndTimer
    );


    cancelAnimationFrame(
        gameProgressTimer
    );


    /*
       Remove todas as chamadas.
    */

    activeTargets.forEach(
        target => {

            clearTimeout(
                Number(
                    target.dataset.timeout
                )
            );


            target.remove();

        }
    );


    activeTargets.clear();


    if (success) {

        winGame();

    } else {

        loseGame();

    }

}


/* =========================================================
   VITÓRIA
========================================================= */

function winGame() {

    belugaGame.classList.remove(
        "game-failing"
    );


    belugaGame.style.filter =
        "none";


    gameMessage.textContent =
        "VOCÊ ATENDEU TODAS!";


    gameResultTitle.textContent =
        "SUCESSO";


    gameResultTitle.style.color =
        "#55ff9d";


    gameResultText.textContent =
        "A realidade voltou ao normal.";


    gameResult.classList.remove(
        "hidden"
    );


    /*
       Roar continua por mais alguns
       segundos durante a vitória.
    */

    setTimeout(() => {

        roarAudio.pause();

        roarAudio.currentTime =
            0;


        gameResult.classList.add(
            "hidden"
        );


        belugaGame.classList.add(
            "game-success"
        );


        setTimeout(() => {

            belugaGame.classList.add(
                "hidden"
            );


            document.body.style.filter =
                "none";


        }, 1800);


    }, 2500);

}


/* =========================================================
   DERROTA
========================================================= */

function loseGame() {

    /*
       Mensagem de derrota.
    */

    gameMessage.textContent =
        "VOCÊ NÃO CONSEGUIU";


    belugaGame.classList.add(
        "game-failing"
    );


    /*
       Começa o efeito negativo.
    */

    let negative = 0;


    const negativeTimer =
        setInterval(() => {

            negative += 0.12;


            belugaGame.style.filter =
                `
                invert(${negative})
                hue-rotate(${negative * 180}deg)
                contrast(${1 + negative})
                saturate(${1 + negative * 2})
                `;


            if (negative >= 1) {

                clearInterval(
                    negativeTimer
                );


                setTimeout(
                    shutdownPage,
                    700
                );

            }

        }, 120);

}


/* =========================================================
   FECHAMENTO VISUAL DA PÁGINA
========================================================= */

function shutdownPage() {

    /*
       Para o roar.
    */

    roarAudio.pause();

    roarAudio.currentTime =
        0;


    /*
       Toca o áudio final.
    */

    playSound(
        ramielAudio,
        .95
    );


    /*
       Mostra tela de encerramento.
    */

    screenShutdown.classList.remove(
        "hidden"
    );


    /*
       Depois do efeito, substitui
       o conteúdo visual da página.

       window.close() não é usado porque
       navegadores normalmente bloqueiam o
       fechamento de abas abertas diretamente
       pelo usuário.
    */

    setTimeout(() => {

        document.body.innerHTML = `

            <div
                style="
                    position:fixed;
                    inset:0;
                    background:#000;
                    color:#222;
                    display:flex;
                    align-items:center;
                    justify-content:center;
                    font-family:monospace;
                    font-size:11px;
                "
            >
            </div>

        `;


        document.title =
            "Conexão encerrada";


    }, 2600);

}


/* =========================================================
   INICIALIZAÇÃO
========================================================= */

/*
   A página começa normalmente.

   Depois de 3,5 segundos,
   começa a primeira chamada.
*/

setTimeout(() => {

    if (!eventCancelled) {

        startBelugaCall();

    }

}, 3500);