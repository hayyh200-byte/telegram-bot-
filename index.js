const { Telegraf, Markup } = require("telegraf");
const fs = require("fs");

// ВСТАВЬ СВОЙ ТОКЕН СЮДА:
const bot = new Telegraf("7986279474:AAH9Ot8RirMaqGjJi7o5sJdV5K2NLJgdRZ4");

// Ссылка на твой профиль для связи
const ADMIN_LINK = "https://t.me/davidzykiSS";
const ADMIN_USERNAME = "davidzykiSS";

// Курсы для расчета (1 звезда = 1.3649 руб)
const STAR_PRICE_RUB = 1.3649;

// База данных в памяти бота
const userProfiles = {};

function generateRandomId() {
    return Math.floor(100000 + Math.random() * 900000);
}

function getUserProfile(username) {
    if (!userProfiles[username]) {
        userProfiles[username] = {
            id: generateRandomId(),
            discount: 0,
            orders: 0,
            balance: 0,
            currentOrder: null
        };
    }
    return userProfiles[username];
}

// Ранги для профиля
function getUserRank(orders) {
    if (orders >= 50) return "Легенда Магазина 💎";
    if (orders >= 15) return "VIP Покупатель 👑";
    if (orders >= 5) return "Постоянный клиент ⚡";
    return "Новичок 🍼";
}

// Главный текст приветствия
const WELCOME_TEXT = 
    "━━━━━━━━━━━━━━━━━━━━\n" +
    "🔥 *РАД ТЕБЯ ВИДЕТЬ!* 👑\n" +
    "Залетай, тут все свои!\n" +
    "━━━━━━━━━━━━━━━━━━━━\n\n" +
    "🚀 Доставка со скоростью света\n" +
    "💎 Цены — просто сказка\n" +
    "🤫 Админу на вкусняшки (и на нервные клетки)\n\n" +
    "🎯 *ВРЕМЯ КРУТЫХ СКИДОК И КВЕСТОВ!* 🩸\n\n" +
    "⬇️ Кликай по кнопкам ниже, закупайся, а если что-то пойдет не так — поддержка всегда на связи, мы мирные! 👇";

// Главное меню
function getMainMenu() {
    return Markup.inlineKeyboard([
        [Markup.button.callback("🎮 Каталог Brawl Stars", "menu_brawl")],
        [Markup.button.callback("🔹 Услуги Telegram", "menu_tg")],
        [Markup.button.callback("🎁 Халява & Розыгрыши", "btn_giveaway"), Markup.button.callback("ℹ️ Помощь / FAQ", "btn_faq")],
        [Markup.button.callback("👤 Профиль", "btn_profile"), Markup.button.callback("🆘 Поддержка", "btn_support")]
    ]);
}

// Универсальная функция для обновления интерфейса (сохраняет фото, если оно есть)
async function safeMenuUpdate(ctx, text, keyboard) {
    try {
        await ctx.editMessageCaption(text, { parse_mode: "Markdown", ...keyboard });
    } catch (e) {
        try {
            await ctx.editMessageText(text, { parse_mode: "Markdown", ...keyboard });
        } catch (err) {
            try { await ctx.deleteMessage(); } catch (delErr) {}
            await ctx.reply(text, { parse_mode: "Markdown", ...keyboard });
        }
    }
}

// Меню выбора способов оплаты с красивым чеком
function getPaymentKeyboard(orderDescription) {
    const textUsdt = encodeURIComponent(`Привет! Хочу приобрести: ${orderDescription}.\nСпособ оплаты: USDT TON (без комиссии)`);
    const textRfc = encodeURIComponent(`Привет! Хочу приобрести: ${orderDescription}.\nСпособ оплаты: РФ карта`);
    const textTon = encodeURIComponent(`Привет! Хочу приобрести: ${orderDescription}.\nСпособ оплаты: TON (без комиссии)`);
    const textCrypto = encodeURIComponent(`Привет! Хочу приобрести: ${orderDescription}.\nСпособ оплаты: CryptoBot (+3% комиссия)`);
    const textSbp = encodeURIComponent(`Привет! Хочу приобрести: ${orderDescription}.\nСпособ оплаты: СБП рубли (+6% комиссия)`);
    const textOtherCrypto = encodeURIComponent(`Привет! Хочу приобрести: ${orderDescription}.\nСпособ оплаты: Другая крипта (+0.6% комиссия)`);

    return Markup.inlineKeyboard([
        [Markup.button.url("💳 USDT TON (без комиссии)", `https://t.me/${ADMIN_USERNAME}?text=${textUsdt}`)],
        [Markup.button.url("💳 РФ карта", `https://t.me/${ADMIN_USERNAME}?text=${textRfc}`)],
        [Markup.button.url("💎 TON (без комиссии)", `https://t.me/${ADMIN_USERNAME}?text=${textTon}`)],
        [Markup.button.url("🤖 CryptoBot (3% комиссия)", `https://t.me/${ADMIN_USERNAME}?text=${textCrypto}`)],
        [Markup.button.url("📲 СБП рубли (6% комиссия)", `https://t.me/${ADMIN_USERNAME}?text=${textSbp}`)],
        [Markup.button.url("🪙 Другая крипта (0.6% комиссия)", `https://t.me/${ADMIN_USERNAME}?text=${textOtherCrypto}`)],
        [Markup.button.callback("⬅️ Отмена", "to_main")]
    ]);
}

// Старт бота
bot.start(async (ctx) => {
    const photoPath = "./shop.jpg";
    try {
        if (fs.existsSync(photoPath)) {
            await ctx.replyWithPhoto({ source: photoPath }, {
                caption: WELCOME_TEXT,
                parse_mode: "Markdown",
                ...getMainMenu()
            });
        } else {
            await ctx.reply(WELCOME_TEXT, { parse_mode: "Markdown", ...getMainMenu() });
        }
    } catch (e) {
        await ctx.reply(WELCOME_TEXT, { parse_mode: "Markdown", ...getMainMenu() });
    }
});

// Кнопка возврата на главную (теперь обновляет текст под фото, а не удаляет его)
bot.action("to_main", async (ctx) => {
    try { await ctx.answerCbQuery(); } catch (e) {}
    await safeMenuUpdate(ctx, WELCOME_TEXT, getMainMenu());
});

// ==========================================
// РАЗДЕЛ: BRAWL STARS
// ==========================================

bot.action("menu_brawl", async (ctx) => {
    try { await ctx.answerCbQuery(); } catch (e) {}
    await safeMenuUpdate(ctx, "⚡︎──────────────────⚡︎\n🎮 *Раздел Brawl Stars. Выберите категорию товара:*\n⚡︎──────────────────⚡︎", 
        Markup.inlineKeyboard([
            [Markup.button.callback("🎫 Бравл Пасс", "brawl_cat_pass")],
            [Markup.button.callback("💎 Гемы", "brawl_cat_gems")],
            [Markup.button.callback("🔥 Акции", "brawl_cat_offers")],
            [Markup.button.callback("⬅️ Назад в меню", "to_main")]
        ])
    );
});

bot.action("brawl_cat_pass", async (ctx) => {
    try { await ctx.answerCbQuery(); } catch (e) {}
    await safeMenuUpdate(ctx, "🎫 *Выберите тип Brawl Pass:*", 
        Markup.inlineKeyboard([
            [Markup.button.callback("🟢 Brawl Pass — 650₽", "item_bp")],
            [Markup.button.callback("🟡 Brawl Pass Plus — 849₽", "item_bpp")],
            [Markup.button.callback("⚡ Улучшение до Plus — 490₽", "item_up")],
            [Markup.button.callback("⬅️ Назад", "menu_brawl")]
        ])
    );
});

bot.action(["item_bp", "item_bpp", "item_up"], async (ctx) => {
    try { await ctx.answerCbQuery(); } catch (e) {}
    const username = ctx.from.username ? `@${ctx.from.username}` : "Пользователь";
    const prof = getUserProfile(username);
    
    let item = "", price = "";
    if (ctx.callbackQuery.data === "item_bp") { item = "Brawl Pass"; price = "650₽"; }
    else if (ctx.callbackQuery.data === "item_bpp") { item = "Brawl Pass Plus"; price = "849₽"; }
    else { item = "Улучшение до Plus"; price = "490₽"; }

    prof.currentOrder = `${item} за ${price}`;

    const invoiceText = 
        `┌───────────────────┐\n` +
        `🧾  *СЧЕТ НА ОПЛАТУ* \n` +
        `├───────────────────┤\n` +
        `📦 *Товар:* ${item}\n` +
        `💵 *К оплате:* ${price}\n` +
        `👤 *Клиент:* ${username}\n` +
        `└───────────────────┘\n\n` +
        `⚠️ Выберите удобный способ оплаты. Бот перенаправит вас к продавцу с готовым шаблоном сообщения:`;

    await safeMenuUpdate(ctx, invoiceText, getPaymentKeyboard(prof.currentOrder));
});

bot.action("brawl_cat_gems", async (ctx) => {
    try { await ctx.answerCbQuery(); } catch (e) {}
    await safeMenuUpdate(ctx, "💎 *Выберите количество гемов:*", 
        Markup.inlineKeyboard([
            [Markup.button.callback("💎 30 Гемов — 200₽", "gem_30")],
            [Markup.button.callback("💎 80 Гемов — 470₽", "gem_80")],
            [Markup.button.callback("💎 170 Гемов — 939₽", "gem_170")],
            [Markup.button.callback("💎 360 Гемов — 1899₽", "gem_360")],
            [Markup.button.callback("💎 950 Гемов — 4600₽", "gem_950")],
            [Markup.button.callback("💎 2000 Гемов — 8299₽", "gem_2000")],
            [Markup.button.callback("⬅️ Назад", "menu_brawl")]
        ])
    );
});

bot.action("brawl_cat_offers", async (ctx) => {
    try { await ctx.answerCbQuery(); } catch (e) {}
    await safeMenuUpdate(ctx, "🔥 *Актуальные акции и спец-предложения:*\n\nВ данный момент индивидуальные акции рассчитываются лично через администратора. Нажмите кнопку ниже, чтобы узнать цену вашей акции.", 
        Markup.inlineKeyboard([
            [Markup.button.callback("💬 Узнать про акции", "btn_support")],
            [Markup.button.callback("⬅️ Назад", "menu_brawl")]
        ])
    );
});

// ==========================================
// РАЗДЕЛ: TELEGRAM
// ==========================================

bot.action("menu_tg", async (ctx) => {
    try { await ctx.answerCbQuery(); } catch (e) {}
    await safeMenuUpdate(ctx, "🔹 *Раздел Telegram. Что вас интересует?*", 
        Markup.inlineKeyboard([
            [Markup.button.callback("⭐ Telegram Stars (Звезды)", "tg_stars")],
            [Markup.button.callback("👑 Telegram Premium", "tg_premium")],
            [Markup.button.callback("⬅️ Назад", "to_main")]
        ])
    );
});

bot.action("tg_stars", async (ctx) => {
    try { await ctx.answerCbQuery(); } catch (e) {}
    await safeMenuUpdate(ctx, "⭐ *Telegram Stars*\n\nВы хотите купить себе или подарить другу?", 
        Markup.inlineKeyboard([
            [Markup.button.callback("🛒 Купить себе", "stars_buy_self")],
            [Markup.button.callback("🎁 Подарить другу", "stars_buy_friend")],
            [Markup.button.callback("⬅️ Назад", "menu_tg")]
        ])
    );
});

bot.action(["stars_buy_self", "stars_buy_friend"], async (ctx) => {
    try { await ctx.answerCbQuery(); } catch (e) {}
    const username = ctx.from.username ? `@${ctx.from.username}` : "Пользователь";
    const prof = getUserProfile(username);
    const type = ctx.callbackQuery.data === "stars_buy_self" ? "себе" : "другу";
    prof.currentOrder = { type: "stars", target: type };

    await ctx.reply("✍️ *Введите количество Telegram Stars, которое хотите приобрести (Минимум: 50):*", { parse_mode: "Markdown" });
});

bot.on("text", async (ctx) => {
    const username = ctx.from.username ? `@${ctx.from.username}` : "Пользователь";
    const prof = getUserProfile(username);

    if (prof.currentOrder && prof.currentOrder.type === "stars") {
        const amount = parseInt(ctx.message.text);

        if (isNaN(amount) || amount < 50) {
            return await ctx.reply("❌ Пожалуйста, введите корректное число. Минимальное количество для заказа — 50 звезд.");
        }

        const finalPrice = (amount * STAR_PRICE_RUB).toFixed(2);
        const orderText = `${amount} Telegram Stars (${prof.currentOrder.target})`;
        prof.currentOrder = `${orderText} за ${finalPrice}₽`;

        const invoiceText = 
            `┌───────────────────┐\n` +
            `🧾  *СЧЕТ НА ОПЛАТУ* \n` +
            `├───────────────────┤\n` +
            `📦 *Товар:* ${amount} Stars\n` +
            `🎯 *Кому:* Покупка ${prof.currentOrder.includes("себе") ? "себе" : "другу"}\n` +
            `💵 *К оплате:* ${finalPrice} рублей\n` +
            `└───────────────────┘\n\n` +
            `Выберите удобный способ оплаты ниже:`;

        await ctx.reply(invoiceText, { parse_mode: "Markdown", ...getPaymentKeyboard(prof.currentOrder) });
    }
});

bot.action("tg_premium", async (ctx) => {
    try { await ctx.answerCbQuery(); } catch (e) {}
    await safeMenuUpdate(ctx, "👑 *Telegram Premium*\n\nВы хотите купить подписку себе или подарить другу?", 
        Markup.inlineKeyboard([
            [Markup.button.callback("🛒 Купить себе", "prem_self")],
            [Markup.button.callback("🎁 Подарить другу", "prem_friend")],
            [Markup.button.callback("⬅️ Назад", "menu_tg")]
        ])
    );
});

bot.action(["prem_self", "prem_friend"], async (ctx) => {
    try { await ctx.answerCbQuery(); } catch (e) {}
    const target = ctx.callbackQuery.data === "prem_self" ? "себе" : "другу";
    await safeMenuUpdate(ctx, `👑 *Выберите период Telegram Premium (${target}):*`, 
        Markup.inlineKeyboard([
            [Markup.button.callback("🗓 3 месяца — 13$", `prem_choice_${target}_3m`)],
            [Markup.button.callback("🗓 6 месяцев — 18$", `prem_choice_${target}_6m`)],
            [Markup.button.callback("🗓 12 месяцев — 32$", `prem_choice_${target}_12m`)],
            [Markup.button.callback("⬅️ Назад", "tg_premium")]
        ])
    );
});

// ==========================================
// ХАЛЯВА И FAQ
// ==========================================

bot.action("btn_giveaway", async (ctx) => {
    try { await ctx.answerCbQuery(); } catch (e) {}
    const giveawayText = 
        `🎁 *РАЗДЕЛ ХАЛЯВЫ И РОЗЫГРЫШЕЙ* 🎁\n` +
        `───────────────────\n` +
        `Мы регулярно радуем наших покупателей бесплатными гемами, Бравл Пассами и подписками Telegram Premium!\n\n` +
        `📢 Следить за всей актуальной халявой, раздачами и крутыми розыгрышами вы можете в нашем официальном телеграм-канале: @davidzykishop\n\n` +
        `Включайте уведомления, чтобы не пропустить новые конкурсы! 🔥`;

    await safeMenuUpdate(ctx, giveawayText, 
        Markup.inlineKeyboard([
            [Markup.button.url("📢 Перейти в ТГК", "https://t.me/davidzykishop")],
            [Markup.button.callback("⬅️ В главное меню", "to_main")]
        ])
    );
});

bot.action("btn_faq", async (ctx) => {
    try { await ctx.answerCbQuery(); } catch (e) {}
    const faqText = 
        `ℹ️ *ОТВЕТЫ НА ПОПУЛЯРНЫЕ ВОПРОСЫ (FAQ)*\n` +
        `───────────────────\n` +
        `❓ *Каковы гарантии, что меня не обманут?*\n` +
        `— Мы работаем честно и открыто, дорожим своей репутацией. Отзывы довольных ребят можно запросить напрямую в поддержке.\n\n` +
        `❓ *Как происходит начисление гемов / Бравл Пасса?*\n` +
        `— Донат отправляется официально. Для большинства товаров нам понадобится ваш Supercell ID. Это абсолютно безопасно, мы не крадем аккаунты.\n\n` +
        `❓ *Предоставляются ли гарантии выхода из профиля?*\n` +
        `— *Да, обязательно!* Сразу после успешного выполнения вашего заказа администратор высылает вам скриншот или видеозапись, подтверждающую полный выход из вашего игрового аккаунта. 🔒\n\n` +
        `❓ *Какое время ожидания выполнения заказа?*\n` +
        `— Обычно доставка занимает от 5 до 30 минут с момента оплаты, если администратор на связи.\n\n` +
        `❓ *Что делать, если я случайно ошибся в данных?*\n` +
        `— Срочно напишите в нашу службу поддержки, пока заказ не ушел в обработку!`;

    await safeMenuUpdate(ctx, faqText, 
        Markup.inlineKeyboard([
            [Markup.button.callback("⬅️ В главное меню", "to_main")]
        ])
    );
});

// ==========================================
// ОБРАБОТЧИК СЛУЖЕБНЫХ КНОПОК
// ==========================================

bot.on("callback_query", async (ctx, next) => {
    const data = ctx.callbackQuery.data;
    if (!data) return next();

    if (data.startsWith("prem_choice_")) {
        try { await ctx.answerCbQuery(); } catch (e) {}
        const username = ctx.from.username ? `@${ctx.from.username}` : "Пользователь";
        const prof = getUserProfile(username);
        
        const parts = data.split("_"); 
        const target = parts[2] === "self" ? "себе" : "другу";
        let months = "3 месяца", price = "13$";

        if (parts[3] === "6m") { months = "6 месяцев"; price = "18$"; }
        else if (parts[3] === "12m") { months = "12 месяцев"; price = "32$"; }

        prof.currentOrder = `TG Premium на ${months} (${target}) за ${price}`;

        const invoiceText = 
            `┌───────────────────┐\n` +
            `🧾  *СЧЕТ НА ОПЛАТУ* \n` +
            `├───────────────────┤\n` +
            `📦 *Товар:* TG Premium (${months})\n` +
            `🎯 *Кому:* Покупка ${target}\n` +
            `💵 *К оплате:* ${price}\n` +
            `└───────────────────┘\n\n` +
            `Выберите удобный способ оплаты:`;

        return await safeMenuUpdate(ctx, invoiceText, getPaymentKeyboard(prof.currentOrder));
    }

    if (data.startsWith("gem_")) {
        try { await ctx.answerCbQuery(); } catch (e) {}
        const username = ctx.from.username ? `@${ctx.from.username}` : "Пользователь";
        const prof = getUserProfile(username);

        const count = data.split("_")[1];
        let price = "0₽";

        if (count === "30") price = "200₽";
        else if (count === "80") price = "470₽";
        else if (count === "170") price = "939₽";
        else if (count === "360") price = "1899₽";
        else if (count === "950") price = "4600₽";
        else if (count === "2000") price = "8299₽";

        prof.currentOrder = `${count} гемов Brawl Stars за ${price}`;

        const invoiceText = 
            `┌───────────────────┐\n` +
            `🧾  *СЧЕТ НА ОПЛАТУ* \n` +
            `├───────────────────┤\n` +
            `📦 *Товар:* ${count} гемов BS\n` +
            `💵 *К оплате:* ${price}\n` +
            `👤 *Клиент:* ${username}\n` +
            `└───────────────────┘\n\n` +
            `Выберите удобный способ оплаты:`;

        return await safeMenuUpdate(ctx, invoiceText, getPaymentKeyboard(prof.currentOrder));
    }
    
    return next();
});

// ==========================================
// ПРОФИЛЬ И ПОДДЕРЖКА
// ==========================================

bot.action("btn_profile", async (ctx) => {
    try { await ctx.answerCbQuery(); } catch (e) {}
    const username = ctx.from.username ? `@${ctx.from.username}` : "Пользователь";
    const prof = getUserProfile(username);
    const rank = getUserRank(prof.orders);

    const profileText = 
        `⚡︎──────────────────⚡︎\n` +
        `👤 *${username}, ЛИЧНЫЙ КАБИНЕТ*\n` +
        `⚡︎──────────────────⚡︎\n\n` +
        `🪪 *Твой ID:* \`${prof.id}\` *(нажми, чтобы скопировать)*\n\n` +
        `🏅 *Твой Ранг:* _${rank}_\n` +
        `🔥 *Личная скидка:* _${prof.discount}%_\n` +
        `🛍 *Кол-во заказов:* _${prof.orders}_\n\n` +
        `💰 *Баланс:* \`${prof.balance} ₽\``;

    await safeMenuUpdate(ctx, profileText, 
        Markup.inlineKeyboard([
            [Markup.button.callback("📜 История заказов", "btn_history")],
            [Markup.button.callback("⬅️ Назад в меню", "to_main")]
        ])
    );
});

bot.action("btn_history", async (ctx) => {
    try { await ctx.answerCbQuery(); } catch (e) {}
    await safeMenuUpdate(ctx, "📜 *Твоя история заказов пуста.*\n\nСделай свой первый заказ прямо сейчас!", 
        Markup.inlineKeyboard([
            [Markup.button.callback("⬅️ Назад в профиль", "btn_profile")]
        ])
    );
});

bot.action("btn_support", async (ctx) => {
    try { await ctx.answerCbQuery(); } catch (e) {}
    const textSupport = encodeURIComponent("Привет! Мне нужна помощь по работе бота / покупке товара.");
    await safeMenuUpdate(ctx, "🆘 *Поддержка*\n\nЕсли у вас возникли вопросы или проблемы с оплатой, нажмите кнопку ниже, чтобы связаться с администратором.", 
        Markup.inlineKeyboard([
            [Markup.button.url("💬 Написать в поддержку", `https://t.me/${ADMIN_USERNAME}?text=${textSupport}`)],
            [Markup.button.callback("⬅️ Назад в меню", "to_main")]
        ])
    );
});

bot.launch();
console.log("Бот со всеми красивыми фишками и новыми разделами запущен!");