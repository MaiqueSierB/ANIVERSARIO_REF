# Bot de aniversários do Regresso (Analversario)

Manda o parabéns no Discord (canal + privado) no dia do aniversário, no horário de Brasília.
O bot de WhatsApp lê o mesmo cadastro e posta no grupo a partir das 9h.

## Comandos

| Comando | O que faz |
|---|---|
| `/addbirthday` | Cadastra o aniversário (DD/MM) de alguém |
| `/addphoto` | Foto que vai junto com o parabéns |
| `/removebirthday` | Remove o cadastro |
| `/birthdaylist` | Lista os aniversários |
| `/nextbirthday` | Próximo aniversariante |
| `/testaniversario` | Prévia da mensagem |

Confere de hora em hora; a tabela `sent_messages` evita parabéns repetido no mesmo dia.

## Configuração

Segredos em `/home/u243267678/domains/mrbnexus.com.br/.aniversario.env` (ou `.env` local):
`TOKEN`, `CLIENT_ID`, `GUILD_ID`, `BIRTHDAY_CHANNEL_ID`. Opcionais: `DB_PATH`, `TZ` (padrão America/Sao_Paulo).
