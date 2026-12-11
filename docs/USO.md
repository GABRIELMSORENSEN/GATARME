# Guia rápido

## Criar os dois empregos

1. Abra **Alarmes → Adicionar escala**.
2. Dê um nome ao trabalho e escolha a cor.
3. Escolha **12×36**. Informe a data do primeiro plantão e o início real dele.
4. Em **Toques**, informe quantos minutos antes quer acordar: `60` significa uma hora antes. `60, 30` cria dois toques. `0` toca no início e valores negativos tocam depois.
5. Salve. Repita para o segundo emprego usando a data e o horário dele.

A escala permanece ligada depois de desligar cada toque. Só a chave da escala pausa todos os próximos alarmes.

## Escalas semanais e revezamento

**Dias fixos da semana:** selecione os dias. Em “Exceções e horários por dia”, preencha horários diferentes de início quando necessário; o campo vazio usa o horário principal.

**Sequência personalizada:** `111100` significa quatro dias trabalhando e dois de folga. A sequência começa na data inicial e se repete.

**Revezamento:** preencha `07:00, 07:00, 19:00, 19:00, -, -`. São dois plantões diurnos, dois noturnos e duas folgas. Esse campo substitui a sequência 1/0. O horário de despertar acompanha o início de cada turno.

## Som, YouTube e tela

Em **Editar → Som e YouTube**, escolha um áudio pelo seletor do Android. O arquivo é copiado para o app; mover ou apagar o original não interrompe o acesso. Limite: 200 MB por arquivo. A reprodução depende dos formatos aceitos pelo Android.

Para YouTube, abra a seleção, pesquise ou cole um link, abra o vídeo e toque em **Usar este vídeo no alarme**. Salve a escala. Também é possível colar o link diretamente no formulário. É uma reprodução online do player oficial; anúncios, restrições de incorporação, idade, região e bloqueio de autoplay podem impedir ou atrasar o início. Na tela bloqueada, toca o som local. Desbloqueie para abrir o player. O áudio de reserva retorna se o player parar de informar reprodução.

Em **Tela do alarme e soneca**, escolha uma foto ou um vídeo. Vídeos de fundo são reproduzidos sem som para não competir com o alarme. A mensagem e a soneca são configuradas por trabalho.

## Calendário

Cada ponto representa a cor de um trabalho. Plantões noturnos podem aparecer também no dia seguinte. Dois pontos indicam sobreposição de plantões, não necessariamente dois alarmes naquele dia. A escala pausada continua visível no calendário, com a indicação de pausa na legenda.

## Proteção no Samsung

- Autorize notificações e alarmes em tela cheia.
- Libere uso de bateria sem restrições.
- Em Ajustes → Assistência do aparelho → Bateria → Limites de uso em segundo plano → Aplicativos nunca suspensos, adicione GATARME.
- Confira o volume **do alarme**, não apenas o volume de mídia.
- Configure seu modo Não perturbe para permitir alarmes. O acesso é opcional e o app não desliga seu Não perturbe automaticamente.
- Faça o teste em 15 segundos, bloqueie a tela, confira o som e desligue o toque.

Não use “Forçar parada”. Se usar, reabra o GATARME. Desinstalar ou limpar os dados apaga escalas e mídias importadas. O aplicativo não restaura dados pela nuvem.


## Agenda: notas, fotos, vídeos e timers (1.1.0)

1. Abra **Calendário** e toque na data desejada.
2. Escolha **Nota**, **Foto**, **Vídeo** ou **Timer**. Todos abrem o mesmo evento e podem ser combinados.
3. Preencha título, data e horário. Escolha **Uma vez** ou **Todo ano**.
4. Escreva sua nota e, se quiser, importe foto, vídeo e som pelo seletor do Android (até 200 MB por arquivo).
5. Marque **Tocar alarme no horário** para receber o lembrete mesmo com o app fechado. Sem essa opção, o evento é apenas uma anotação.
6. Marque **Timer** para mostrar a contagem regressiva na agenda. Para tocar quando acabar, marque também o alarme.
7. Toque em **Salvar evento**. Para editar ou excluir, abra o dia e use **Editar** no cartão do evento.

Os eventos anuais repetem no mesmo dia e mês a partir da data inicial. 29 de fevereiro fica restrito a anos bissextos. Eventos únicos permanecem como histórico depois do horário, sem repetir o alarme. Notas sem alarme também podem ser guardadas em datas passadas.

Fotos e vídeos ficam visíveis no cartão do dia. No alarme, o vídeo é usado como fundo se houver; caso contrário, a foto. O áudio do alarme é separado do vídeo. Arquivos ficam no armazenamento do app: desinstalar ou limpar os dados também remove sua agenda e suas mídias.

### Como ler as cores dos plantões

- **Círculo cheio:** um plantão daquele trabalho começa neste dia.
- **Círculo vazado:** o plantão começou antes e ainda ocupa parte deste dia.
- **Quadrado:** evento da agenda, usando a cor escolhida no evento.

Toque no dia para conferir as datas e horários completos de início e término. Se um plantão acabar exatamente à meia-noite, o dia seguinte não recebe sua marca. Alarmes antecipados não mudam a cor para o dia anterior. Escalas pausadas continuam visíveis como jornada, com a indicação de alarme pausado.

### Excluir uma escala

Em **Alarmes → Editar → Excluir esta escala**, confirme **Excluir** na caixa do próprio app. Os próximos alarmes e sonecas desse trabalho são cancelados; os outros trabalhos e a agenda permanecem. **Cancelar** mantém a escala intacta.
