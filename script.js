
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

const reels = document.querySelectorAll(".reel");
const spinButton = document.getElementById("spin");
const balanceElement = document.getElementById("balance");


let balance = 0;
spinButton.disabled = true;

async function loadPlayer() {
    try {
        const initData = tg.initData;

        if (!initData) {
            throw new Error("Открой игру через Telegram");
        }

const response = await fetch(
    `${SUPABASE_URL}/functions/v1/hyper-task`,
    {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "apikey": SUPABASE_KEY
        },
        body: JSON.stringify({ initData })
    }
);

const data = await response.json();

if (!response.ok) {
    throw new Error(data.error || data.message || `Ошибка HTTP ${response.status}`);
}

        if (!data || !data.success) {
            throw new Error(data?.error || "Ошибка загрузки игрока");
        }

        balance = data.player.bonus_balance + data.player.main_balance;

        balanceElement.textContent = balance;

        updateButtonState();

        console.log("Игрок загружен:", data.player);

    } catch (error) {
        console.error("Ошибка загрузки:", error);
        alert("Не удалось загрузить профиль: " + error.message);
    }
}

const spinCost = 1;
const winPrize = 7;
const superJackpotPrize = 10;
const starBonusPrize = 3;
const winChance = 0.10;

balanceElement.textContent = balance;

function updateButtonState() {
    spinButton.disabled = balance < spinCost;
}

function randomSymbol() {
    return symbols[Math.floor(Math.random() * symbols.length)];
}

function getSpinResult() {
    const totalWinChance = randomChance(3, 12);

    const chances = [
        { symbol: "⭐", chance: 0.05, type: "triple" },
        { symbol: "7️⃣", chance: 0.10, type: "triple" },
        { symbol: "🍒", chance: 0.15, type: "triple" },
        { symbol: "🍋", chance: 0.15, type: "triple" },
        { symbol: "🍉", chance: 0.15, type: "triple" },
        { symbol: null, chance: 0.40, type: "pair" }
    ];

    const roll = Math.random() * 100;

    if (roll < totalWinChance) {
        let resultRoll = Math.random();
        let cumulative = 0;

        for (const item of chances) {
            cumulative += item.chance;

            if (resultRoll < cumulative) {
                if (item.type === "triple") {
                    return [item.symbol, item.symbol, item.symbol];
                }

                const symbol = symbols[
                    Math.floor(Math.random() * symbols.length)
                ];

                const otherSymbols = symbols.filter(s => s !== symbol);
                const thirdSymbol = otherSymbols[
                    Math.floor(Math.random() * otherSymbols.length)
                ];

                const result = [symbol, symbol, thirdSymbol];

                return result.sort(() => Math.random() - 0.5);
            }
        }
    }

    const result = [];

    while (result.length < 3) {
        const symbol = symbols[
            Math.floor(Math.random() * symbols.length)
        ];

        if (!result.includes(symbol)) {
            result.push(symbol);
        }
    }

    return result;
}

function randomChance(min, max) {
    return Math.random() * (max - min) + min;
}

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
                i === stopPosition ? result : randomSymbol();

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

// Запуск игры
spinButton.addEventListener("click", async function () {

    if (balance < spinCost) {
        alert("Недостаточно звезд!");
        return;
    }

    balance -= spinCost;
    balanceElement.textContent = balance;

    spinButton.disabled = true;


    const results = getSpinResult();

    // Запускаем все барабаны одновременно
    await Promise.all(
        Array.from(reels).map((reel, index) =>
            spinReel(reel, results[index], index)
        )
    );


    // Проверяем выигрыш
    const isSuperJackpot = results.every(s => s === "⭐");

    const isJackpot = results.every(s => s === "7️⃣");

    const isFruitWin =
        results.every(s => s === "🍒") ||
        results.every(s => s === "🍋") ||
        results.every(s => s === "🍉");

    const hasPair =
        results[0] === results[1] ||
        results[0] === results[2] ||
        results[1] === results[2];

    if (isSuperJackpot) {
        balance += 10;
        alert("🌟 СУПЕР ДЖЕКПОТ! +10 ⭐");

    } else if (isJackpot) {
        balance += 7;
        alert("🎰 ДЖЕКПОТ! +7 ⭐");

    } else if (isFruitWin) {
        balance += 5;
        alert("🎉 ТРИ ОДИНАКОВЫХ СИМВОЛА! +5 ⭐");

    } else if (hasPair) {
        balance += 2;
        alert("⭐ ПАРА ОДИНАКОВЫХ СИМВОЛОВ! +2 ⭐");
    }

    balanceElement.textContent = balance;

    updateButtonState();
});

updateButtonState();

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

// Загружаем игрока при запуске игры
loadPlayer();
