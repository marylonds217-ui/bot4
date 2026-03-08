const { Client, GatewayIntentBits, ActivityType } = require('discord.js');
const { joinVoiceChannel, VoiceConnectionStatus, enterState } = require('@discordjs/voice');
const sodium = require('libsodium-wrappers');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildVoiceStates,
    ]
});

client.on('ready', async () => {
    // التأكد من جاهزية مكتبة التشفير قبل أي محاولة اتصال
    await sodium.ready;
    
    console.log(`✅ Logged in as ${client.user.tag}`);

    // تثبيت الحالة (Streaming)
    client.user.setActivity('Sienna AI This Frist', {
        type: ActivityType.Streaming,
        url: 'https://twitch.tv/discord'
    });

    const voiceChannelId = "1322676437903474791"; // آيدي الروم

    const connectToChannel = async () => {
        try {
            const channel = await client.channels.fetch(voiceChannelId);
            if (!channel) return console.error("❌ Channel not found!");

            const connection = joinVoiceChannel({
                channelId: channel.id,
                guildId: channel.guild.id,
                adapterCreator: channel.guild.voiceAdapterCreator,
                group: client.user.id, // لمنع تضارب البوتات
            });

            connection.on(VoiceConnectionStatus.Disconnected, async () => {
                try {
                    await Promise.race([
                        enterState(connection, VoiceConnectionStatus.Signalling, 5000),
                        enterState(connection, VoiceConnectionStatus.Connecting, 5000),
                    ]);
                } catch (e) {
                    console.log(`⚠️ ${client.user.tag} disconnected. reconnecting...`);
                    setTimeout(connectToChannel, 5000);
                }
            });

            // معالجة أخطاء الشبكة لمنع الكراش
            connection.on('error', (error) => {
                console.error(`🔴 Voice Connection Error (${client.user.tag}):`, error.message);
                if (error.message.includes('encryption')) {
                    setTimeout(connectToChannel, 10000);
                }
            });

            console.log(`🎙️ ${client.user.tag} is now locking in: ${channel.name}`);
        } catch (error) {
            console.error(`❌ Error for ${client.user.tag}:`, error.message);
        }
    };

    connectToChannel();
});

client.login(process.env.TOKEN);