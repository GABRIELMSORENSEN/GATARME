# Validação da versão 1.1.0

Verificação em 11/12/2026, com emulador Android 14. **Esta versão ainda não foi testada no celular físico do usuário**, que não estava conectado por ADB durante a atualização.

## Resultado

- `python scripts/test.py`: **2.134 asserções aprovadas** do motor de recorrência. Inclui dois empregos 12×36, continuação noturna, término exato à meia-noite, antecipação do alarme sem alterar a cor do plantão, exceções, mudanças de mês/ano, horários por dia, eventos únicos, eventos distantes e repetição anual em 29/02, inclusive a passagem de 2096 para 2104.
- `python tests/device_agenda.py --serial emulator-5554 --output <pasta>`: **21 verificações aprovadas** na WebView instalada, usando a ponte nativa real. Criar/editar/excluir, cancelar exclusão, persistência após reiniciar o processo, rejeição de dados inválidos, agenda anual, notas sem alarme e preservação dos eventos ao alterar tema ou escala.
- Após excluir uma das duas escalas, o `AlarmManager` manteve somente os dois agendamentos esperados: a escala restante e o evento anual. Excluir um evento adiado também retirou sua soneca.
- Evento único disparou às 22:52:56 UTC, sem próxima repetição. O Android registrou áudio e vídeo ativos. Evento anual disparou às 22:53:13 UTC e agendou a próxima ocorrência para 11/12/2027 **antes** de iniciar o áudio.
- Excluir um evento que estava tocando encerrou o `AlarmService` e limpou o estado de alarme ativo. O gesto de arrastar continuou funcionando.
- Foto PNG, vídeo MP4 e som WAV foram importados pelo seletor de documentos do Android. Com Wi-Fi e dados desligados no emulador, a foto carregou e o vídeo avançou na reprodução sem erro. A resposta de mídia parcial retornou HTTP 206 com os 20 bytes solicitados.
- Calendário e formulário de evento verificados com largura de 320 CSS pixels, sem rolagem horizontal. Interface inspecionada também na largura padrão de 412 pixels.
- `assembleDebug assembleRelease lintDebug`: aprovado, zero erros de lint. Permanecem avisos de APIs depreciadas e permissões deliberadas do despertador.
- A atualização preservou dados da instalação anterior. O APK release foi instalado e extraído novamente do emulador: o SHA-256 coincide com o arquivo preparado para distribuição.
- Após reinicializar o emulador com a release instalada, o receptor `LOCKED_BOOT_COMPLETED` restaurou os quatro alarmes esperados: dois trabalhos, um evento anual e um evento único futuro.
- Na release, o teste de 15 segundos iniciou áudio com o app em segundo plano. Sem a permissão de sobreposição, apareceu a notificação; depois de concedê-la pela tela de configurações do Android, `RingActivity` abriu sobre a tela inicial e o arrasto encerrou o serviço de alarme.

## Artefato

- Pacote: `com.gatarme.app`
- Versão: `1.1.0`, código `3`
- Android mínimo: 8.1 (API 27)
- APK: `GATARME-v1.1.0.apk`
- SHA-256: `a2e80ecee2433f0c6658d71ccee082263131efcc694712bf447856f0ccfb3def`
- Certificado SHA-256: `730907454ec2a7afa165a2c06d61022402411edb37f7d6232806f7a607682453` (mesma chave das versões anteriores).

Instale por cima da versão anterior, sem desinstalar. Dados de demonstração usados nos testes não são incluídos no APK.

## Limites

Os testes de reprodução verificam o estado do Android; não medem o som físico do alto-falante. Não houve nova validação de semanas de uso, Doze profundo ou restrições específicas da bateria Samsung. Use **Proteção → Testar alarme em 15 segundos** no próprio aparelho. A validação antiga permanece em [VALIDACAO.md](VALIDACAO.md) e não deve ser confundida com testes desta versão.
