import './env.js';
import http from 'node:http';
import { Client, Events, GatewayIntentBits, EmbedBuilder, MessageFlags } from 'discord.js';
// Registra os slash commands a cada início
import './deploy-commands.js';
import db from "./db.js";

// Só slash commands: não precisa ler mensagens
const client = new Client({ intents: [GatewayIntentBits.Guilds] });

const TOKEN = process.env.TOKEN;
const BIRTHDAY_CHANNEL_ID = process.env.BIRTHDAY_CHANNEL_ID;
const monthNames = ["", "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

const publicMessages = ["🎉 Pessoal, hoje é o aniversário de {user}! Vamos todos desejar um feliz aniversário! 🥳🎂", "Atenção, galera! Hoje o parabéns vai para o(a) maior resenhudo(a) do servidor: {user}! Bora comemorar!", "Hoje pode até ter bolo, porque o aniversariante {user} não é zoião e divide com a galera! Parabéns, meu nobre!", "Opa, parece que {user} subiu de nível hoje! Parabéns por completar mais uma volta ao sol. 🎈", "Se preparem! A lenda {user} está fazendo aniversário hoje. O servidor está em festa! 🥳", "Por decreto deste canal, fica estabelecido que hoje é o dia oficial de parabenizar {user}! Felicidades!", "Nem é meme: hoje é mesmo o aniversário de {user}! Mandem os parabéns aí, pessoal!"];
const privateMessages = ["🎉 Parabéns, {name}! Tenha um feliz aniversário! 🥳🎂", "E aí, resenhudo(a)! Passando para desejar um feliz aniversário na moral. Que seu dia seja top!", "Feliz aniversário, {name}! A gente sabe que você não é zoião, então que a vida te dê tudo em dobro! Tamo junto!", "Parabéns, {name}! Tá ficando experiente, hein? Que hoje não te faltem bolo e presentes! 🎁", "Feliz dia, {name}! Muita paz, saúde e que a resenha nunca acabe. Parabéns!"];

async function checkBirthdays(client) {
    console.log('⏰ Verificando aniversários do dia...');
    const now = new Date();
    const today_ddmm = `${now.getDate().toString().padStart(2, "0")}-${(now.getMonth() + 1).toString().padStart(2, "0")}`;
    // data local (Brasília), não UTC — senão às 21h a data "vira" e a mensagem sairia de novo
    const today_full = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')}`;
    db.prepare('DELETE FROM sent_messages WHERE date != ?').run(today_full);
    const birthdays = db.prepare(`SELECT name, user_id, image_url FROM birthdays WHERE birthday = ?`).all(today_ddmm);
    if (birthdays.length > 0) {
        const channel = await client.channels.fetch(BIRTHDAY_CHANNEL_ID);
        for (const row of birthdays) {
            const alreadySent = db.prepare('SELECT * FROM sent_messages WHERE user_id = ? AND date = ?').get(row.user_id, today_full);
            if (alreadySent) {
                console.log(`[INFO] Mensagem para ${row.name} já foi enviada hoje. A ignorar.`);
                continue;
            }
            console.log(`🎂 Encontrado aniversariante: ${row.name}. A enviar mensagem...`);
            if (row.user_id) {
                try {
                    const user = await client.users.fetch(row.user_id);
                    const publicMessageTemplate = publicMessages[Math.floor(Math.random() * publicMessages.length)];
                    const privateMessageTemplate = privateMessages[Math.floor(Math.random() * privateMessages.length)];
                    const finalPublicMessage = publicMessageTemplate.replace('{user}', `<@${row.user_id}>`);
                    const finalPrivateMessage = privateMessageTemplate.replace('{name}', `**${row.name}**`);
                    if (row.image_url) {
                        const birthdayEmbed = new EmbedBuilder().setTitle(`Feliz Aniversário, ${row.name}!`).setColor('#FFD700').setImage(row.image_url).setTimestamp();
                        await user.send({ content: finalPrivateMessage, embeds: [birthdayEmbed] });
                        await channel.send({ content: finalPublicMessage, embeds: [birthdayEmbed] });
                    } else {
                        await user.send(finalPrivateMessage);
                        await channel.send(finalPublicMessage);
                    }
                    db.prepare('INSERT INTO sent_messages (user_id, date) VALUES (?, ?)').run(row.user_id, today_full);
                    console.log(`✅ Mensagem para ${row.name} enviada e registada.`);
                } catch (err) {

    if (err.code === 50278) {

        console.log(`⚠️ ${row.name} não possui mais servidor em comum com o bot.`);

        // opcional: remove automaticamente
        db.prepare('DELETE FROM birthdays WHERE user_id = ?').run(row.user_id);

        console.log(`🗑️ ${row.name} removido da base.`);

    } else if (err.code === 50007) {

        console.log(`⚠️ ${row.name} está com a DM fechada.`);

    } else {

        console.error(
            `Falha ao processar aniversário para ${row.name} (ID: ${row.user_id}):`,
            err
        );

    }
}
            }
        }
    } else {
        console.log('✅ Nenhum aniversariante hoje.');
    }
}

client.once(Events.ClientReady, c => {
    console.log(`✅ Bot de aniversários online como ${c.user.tag}`);
    checkBirthdays(c);
});

client.on(Events.InteractionCreate, async interaction => {
    if (!interaction.isChatInputCommand()) return;
    const { commandName } = interaction;

    if (commandName === 'addbirthday') {
        const user = interaction.options.getUser('usuario');
        const dateString = interaction.options.getString('data');
        const imageUrl = interaction.options.getString('imagem');
        const regex = /^(\d{2})\/(\d{2})$/;
        const match = dateString.match(regex);
        if (!match) {
            await interaction.reply({ content: 'Formato de data inválido. Por favor, use `DD/MM`.', flags: MessageFlags.Ephemeral });
            return;
        }
        const day = match[1];
        const month = match[2];
        const date = `${day}-${month}`;
        try {
            db.prepare(`
                INSERT INTO birthdays (name, user_id, birthday, image_url)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(user_id) DO UPDATE SET 
                    birthday = excluded.birthday, 
                    name = excluded.name,
                    image_url = excluded.image_url
            `).run(user.username, user.id, date, imageUrl);
            await interaction.reply({ content: `🎂 Aniversário de **${user.username}** (ID: \`${user.id}\`) registado para ${day}/${month}!`, flags: MessageFlags.Ephemeral });
            checkBirthdays(interaction.client);
        } catch (err) {
            console.error("Erro ao adicionar aniversário:", err);
            await interaction.reply({ content: 'Ocorreu um erro ao registar o aniversário.', flags: MessageFlags.Ephemeral });
        }
    }

    if (commandName === 'addphoto') {
        const user = interaction.options.getUser('usuario');
        const imageUrl = interaction.options.getString('imagem');
        try {
            const result = db.prepare('UPDATE birthdays SET image_url = ? WHERE user_id = ?').run(imageUrl, user.id);
            if (result.changes > 0) {
                await interaction.reply({ content: `🖼️ Foto do aniversário de ${user.username} atualizada com sucesso!`, flags: MessageFlags.Ephemeral });
            } else {
                await interaction.reply({ content: `❌ Não foi possível atualizar a foto. O utilizador ${user.username} não tem um aniversário registado. Use o comando \`/addbirthday\` primeiro.`, flags: MessageFlags.Ephemeral });
            }
        } catch (err) {
            console.error("Erro ao adicionar foto:", err);
            await interaction.reply({ content: 'Ocorreu um erro ao tentar atualizar a foto.', flags: MessageFlags.Ephemeral });
        }
    }

    if (commandName === 'removebirthday') {
        const user = interaction.options.getUser('usuario');
        try {
            const result = db.prepare('DELETE FROM birthdays WHERE user_id = ?').run(user.id);
            if (result.changes > 0) {
                await interaction.reply({ content: `Aniversário de ${user.username} removido com sucesso.`, flags: MessageFlags.Ephemeral });
            } else {
                await interaction.reply({ content: `Nenhum aniversário encontrado para ${user.username}.`, flags: MessageFlags.Ephemeral });
            }
        } catch (err) {
            console.error("Erro ao remover aniversário:", err);
            await interaction.reply({ content: 'Ocorreu um erro ao remover o aniversário.', flags: MessageFlags.Ephemeral });
        }
    }

    if (commandName === 'birthdaylist') {
        const month = interaction.options.getInteger('mes');
        try {
            let query = 'SELECT user_id, name, birthday, image_url FROM birthdays';
            const params = [];
            let responseTitle = '**Lista de Aniversários:**\n';
            if (month) {
                const formattedMonth = month.toString().padStart(2, '0');
                query += ' WHERE birthday LIKE ?';
                params.push(`%-${formattedMonth}`);
                responseTitle = `**Aniversários em ${monthNames[month]}:**\n`;
            }
            query += ' ORDER BY SUBSTR(birthday, 4, 2), SUBSTR(birthday, 1, 2)';
            const birthdays = db.prepare(query).all(params);
            if (birthdays.length === 0) {
                await interaction.reply({ content: month ? `Nenhum aniversário registado para ${monthNames[month]}!` : 'Nenhum aniversário registado ainda!', flags: MessageFlags.Ephemeral });
                return;
            }
            const list = birthdays.map(b => {
                const imageUrlDisplay = b.image_url ? `<${b.image_url}>` : 'Nenhuma';
                return `🎂 **${b.name}** (ID: \`${b.user_id}\`) - ${b.birthday.replace('-', '/')}\n   🖼️ **Imagem:** ${imageUrlDisplay}`;
            }).join('\n\n');
            await interaction.reply({ content: responseTitle + list, flags: MessageFlags.Ephemeral });
        } catch (err) {
            console.error("Erro ao procurar aniversários:", err);
            await interaction.reply({ content: 'Ocorreu um erro ao procurar a lista de aniversários.', flags: MessageFlags.Ephemeral });
        }
    }
    
    if (commandName === 'nextbirthday') {
        try {
            const allBirthdays = db.prepare('SELECT name, birthday FROM birthdays ORDER BY SUBSTR(birthday, 4, 2), SUBSTR(birthday, 1, 2)').all();
            if (allBirthdays.length === 0) {
                await interaction.reply({ content: 'Nenhum aniversário registado para que eu possa verificar.', flags: MessageFlags.Ephemeral });
                return;
            }
            const now = new Date();
            const currentMonth = now.getMonth() + 1;
            const currentDay = now.getDate();
            let nextBirthday = null;
            for (const bday of allBirthdays) {
                const [day, month] = bday.birthday.split('-').map(Number);
                if (month > currentMonth || (month === currentMonth && day >= currentDay)) {
                    nextBirthday = bday;
                    break;
                }
            }
            if (!nextBirthday) {
                nextBirthday = allBirthdays[0];
            }
            await interaction.reply(`🎉 O próximo aniversário é o de **${nextBirthday.name}** no dia **${nextBirthday.birthday.replace('-', '/')}**!`);
        } catch (err) {
            console.error("Erro ao verificar o próximo aniversário:", err);
            await interaction.reply({ content: 'Ocorreu um erro ao tentar encontrar o próximo aniversário.', flags: MessageFlags.Ephemeral });
        }
    }
    
    if (commandName === 'testaniversario') {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        const targetUser = interaction.options.getUser('usuario');
        let userRow;
        try {
            if (targetUser) {
                userRow = db.prepare('SELECT * FROM birthdays WHERE user_id = ?').get(targetUser.id);
            } else {
                userRow = db.prepare('SELECT * FROM birthdays ORDER BY RANDOM() LIMIT 1').get();
            }
            if (!userRow) {
                await interaction.editReply('Nenhum aniversariante encontrado na base de dados para testar. Adicione um primeiro com `/addbirthday`.');
                return;
            }
            const previewEmbed = new EmbedBuilder()
                .setTitle('🎨 Pré-visualização de Aniversário')
                .setColor('#0099ff')
                .setDescription(`Isto é apenas uma prévia. A mensagem real será enviada no dia do aniversário de **${userRow.name}**.`);
            const publicMessageTemplate = publicMessages[Math.floor(Math.random() * publicMessages.length)];
            const finalPublicMessage = publicMessageTemplate.replace('{user}', `<@${userRow.user_id}>`);
            previewEmbed.addFields({ name: 'Mensagem no Canal Público', value: finalPublicMessage });
            const privateMessageTemplate = privateMessages[Math.floor(Math.random() * privateMessages.length)];
            const finalPrivateMessage = privateMessageTemplate.replace('{name}', `**${userRow.name}**`);
            previewEmbed.addFields({ name: 'Mensagem na DM', value: finalPrivateMessage });
            const embedsToSend = [previewEmbed];
            if (userRow.image_url) {
                const birthdayCard = new EmbedBuilder()
                    .setTitle(`(Prévia) Feliz Aniversário, ${userRow.name}!`)
                    .setImage(userRow.image_url)
                    .setColor('#FFD700');
                embedsToSend.push(birthdayCard);
                previewEmbed.addFields({ name: 'Cartão com Imagem', value: 'A imagem de aniversário também será enviada (prévia abaixo).' });
            } else {
                previewEmbed.addFields({ name: 'Cartão com Imagem', value: 'Nenhuma imagem registada para este utilizador.' });
            }
            await interaction.editReply({ embeds: embedsToSend });
        } catch (err) {
            console.error("Erro ao testar aniversário:", err);
            await interaction.editReply('Ocorreu um erro ao tentar gerar a pré-visualização.');
        }
    }
});

// Confere de hora em hora (o registro em sent_messages evita mensagem repetida no mesmo dia).
setInterval(() => checkBirthdays(client).catch(e => console.error('Falha ao verificar aniversários:', e.message)), 60 * 60 * 1000);

// Servidor HTTP mínimo: a hospedagem precisa de uma porta respondendo.
http.createServer((req, res) => {
    const ok = client.isReady();
    res.writeHead(ok ? 200 : 503, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok, bot: client.user?.tag ?? null }));
}).listen(Number(process.env.PORT || 3000), () => console.log(`Health check na porta ${process.env.PORT || 3000}`));

client.login(TOKEN).catch(e => console.error('Falha no login do Discord:', e.message));