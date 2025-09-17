// api/feedback.js (ИСПРАВЛЕННАЯ ВЕРСИЯ)

const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000; // Render сам предоставит порт

// Middleware для обработки JSON и CORS
app.use(express.json());
app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }
    next();
});

// Наш маршрут, который будет принимать репорты
app.post('/api/feedback', async (request, response) => {
    const WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL;

    if (!WEBHOOK_URL) {
        return response.status(500).json({ message: 'Webhook URL not configured on the server.' });
    }

    try {
        const reportData = request.body;
        if (!reportData || !reportData.message) {
            return response.status(400).json({ message: 'Missing required feedback data.' });
        }

        const embed = {
            title: `📝 Новый репорт от пользователя!`,
            color: 15844367, // Желтый цвет
            fields: [
                { name: "Сервер", value: reportData.server || 'Не указан', inline: true },
                { name: "Никнейм", value: reportData.nickname || 'Не указан', inline: true },
                { name: "Уровень адм.", value: reportData.level || 'Не указан', inline: true },
                { name: "Сообщение", value: "```\n" + reportData.message + "\n```", inline: false }
            ],
            footer: { text: `Arizona Helper Feedback` },
            timestamp: new Date().toISOString()
        };

        // --- ИСПРАВЛЕНИЕ ЗДЕСЬ ---
        // Добавляем дополнительные поля, если они были переданы из расширения

        if (reportData.vk && reportData.vk.trim() !== '') {
            embed.fields.push({ name: "VK для связи", value: reportData.vk, inline: false });
        }

        if (reportData.discord && reportData.discord.trim() !== '') {
            embed.fields.push({ name: "Discord для связи", value: reportData.discord, inline: false });
        }
        
        if (reportData.attachment && reportData.attachment.trim() !== '') {
            // Проверяем, является ли вложение изображением, чтобы красиво его отобразить
            const imageUrl = reportData.attachment.trim();
            const isImage = /\.(jpeg|jpg|gif|png)$/i.test(imageUrl);

            if (isImage) {
                embed.image = { url: imageUrl };
            } else {
                embed.fields.push({ name: "🔗 Вложение", value: imageUrl, inline: false });
            }
        }
        // --- КОНЕЦ ИСПРАВЛЕНИЯ ---

        const discordResponse = await fetch(WEBHOOK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ embeds: [embed] }),
        });

        if (!discordResponse.ok) {
            const errorBody = await discordResponse.text();
            console.error('Discord API Error:', errorBody);
            return response.status(502).json({ message: 'Error sending message to Discord.' });
        }

        return response.status(200).json({ success: true });
    } catch (error) {
        console.error('Internal Server Error:', error);
        return response.status(500).json({ message: 'An internal server error occurred.' });
    }
});

// Запускаем сервер
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
