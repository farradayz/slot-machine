
const symbols = ["🍒", "🍋", "🍉", "⭐", "7️⃣"];

// Подключение Supabase
const SUPABASE_URL = "https://knmacldhlidookjgieip.supabase.co";
const SUPABASE_KEY = "sb_publishable_OcfvpDsxGupR6Z1qq7h22w_H3Z6bI9C";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// Подключение Telegram
const tg = window.Telegram.WebApp;
tg.ready();
tg.expand();

// Элементы игры
const reels = document.querySelectorAll(".reel");
const spinButton = document.getElementById("spin");
const balanceElement = document.getElementById("balance");

let balance = 0;
let playerLoaded = false;
let isSpinning = false;

const spinCost = 1;

spinButton.disabled = true;
balanceElement.textContent = balance;

// Обновление состояния кнопки
function updateButtonState() {
    spinButton.disabled =
        !playerLoaded ||
        isSpinning ||
        balance < spinCost;
}

// Загрузка профиля игрока
async function loadPlayer() {
    try {
        const initData = tg.initData;

        if (!initData) {
            throw new Error("Открой игру через Telegram");
        }

        const { data, error } =
            await supabaseClient.functions.invoke(
                "hyper-task",
                {
                    body: {
                        initData: initData
                    }
                }
            );

        if (error) throw error;

        if (!data || !data.success || !data.player) {
            throw new Error(
                data?.error || "Ошибка загрузки игрока"
            );
        }

        balance =
            Number(data.player.bonus_balance) +
            Number(data.player.main_balance);

        balanceElement.textContent = balance;

        playerLoaded = true;
        updateButtonState();

        console.log("Игрок загружен:", data.player);

    } catch (error) {
        playerLoaded = false;
        updateButtonState();

        console.error("Ошибка загрузки:", error);

        alert(
            "Не удалось загрузить профиль: " +
            error.message
        );
    }
}

// Случайный символ для анимации барабанов
function randomSymbol() {
    return symbols[
        Math.floor(Math.random() * symbols.length)
    ];
}

// Анимация одного барабана
function spinReel(reel, result, index) {
    return new Promise(resolve => {
        const strip = document.createElement("div");
        strip.className = "reel-strip";

        const startPosition = 1;
        const stopPosition = 29;

        for (let i = 0; i <= stopPosition; i++) {
            const symbol = document.createElement("div");
            symbol.className = "reel-symbol";

            symbol.textContent =
                i === stopPosition
                    ? result
                    : randomSymbol();

            strip.appendChild(symbol);
        }

        reel.replaceChildren(strip);

        strip.style.transition = "none";
        strip.style.transform =
            `translateY(-${startPosition * 85}px)`;

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                const duration = 900 + index * 180;

                strip.style.transition =
                    `transform ${duration}ms cubic-bezier(0.12, 0.75, 0.18, 1)`;

                strip.style.transform =
                    `translateY(-${stopPosition * 85}px)`;

                setTimeout(resolve, duration);
            });
        });
    });
}

// Вращение с серверным сохранением баланса
spinButton.addEventListener("click", async function () {

    if (!playerLoaded || isSpinning) {
        return;
    }

    if (balance < spinCost) {
        alert("Недостаточно звезд!");
        return;
    }

    isSpinning = true;
    updateButtonState();

    try {
        const { data, error } =
            await supabaseClient.functions.invoke(
                "hyper-task",
                {
                    body: {
                        initData: tg.initData,
                        action: "spin"
                    }
                }
            );

        if (error) throw error;

        if (!data || !data.success || !data.player) {
            throw new Error(
                data?.error || "Не удалось выполнить вращение"
            );
        }

        // Результат приходит с сервера
        const results = data.results;

        if (
            !Array.isArray(results) ||
            results.length !== 3
        ) {
            throw new Error("Некорректный результат вращения");
        }

        // Показываем результат на барабанах
        await Promise.all(
            Array.from(reels).map((reel, index) =>
                spinReel(reel, results[index], index)
            )
        );

        // Обновляем баланс из базы данных
        balance =
            Number(data.player.bonus_balance) +
            Number(data.player.main_balance);

        balanceElement.textContent = balance;

        // Сообщения о выигрыше
        const prize = Number(data.prize);

        if (prize === 10) {
            alert("🌟 СУПЕР ДЖЕКПОТ! +10 ⭐");
        } else if (prize === 7) {
            alert("🎰 ДЖЕКПОТ! +7 ⭐");
        } else if (prize === 5) {
            alert("🎉 ТРИ ОДИНАКОВЫХ СИМВОЛА! +5 ⭐");
        } else if (prize === 2) {
            alert("⭐ ПАРА ОДИНАКОВЫХ СИМВОЛОВ! +2 ⭐");
        }

        console.log("Вращение сохранено:", {
            results: results,
            prize: prize,
            player: data.player
        });

    } catch (error) {
        console.error("Ошибка вращения:", error);

        alert(
            "Не удалось выполнить вращение: " +
            error.message
        );

        // Повторно загружаем баланс из базы
        await loadPlayer();

    } finally {
        isSpinning = false;
        updateButtonState();
    }
});

// Открытие и закрытие правил
const rulesButton = document.getElementById("rulesButton");
const rulesModal = document.getElementById("rulesModal");
const closeRules = document.getElementById("closeRules");

rulesButton.addEventListener("click", () => {
    rulesModal.classList.add("active");
});

closeRules.addEventListener("click", () => {
    rulesModal.classList.remove("active");
});

rulesModal.addEventListener("click", (event) => {
    if (event.target === rulesModal) {
        rulesModal.classList.remove("active");
    }
});

// Загружаем профиль при запуске игры
loadPlayer();
