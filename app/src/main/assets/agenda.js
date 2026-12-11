let eventDraft = null;
const safeColor = c => /^#[0-9a-f]{6}$/i.test(c || "") ? c : "#ff304f";
const prettyDay = d => new Date(d + "T12:00:00").toLocaleDateString("pt-BR", {day:"numeric", month:"long", year:"numeric"});
const intervalTime = value => `${value.slice(8,10)}/${value.slice(5,7)} às ${value.slice(11,16)}`;

function askDelete(title, detail, action) {
  $("#confirmTitle").textContent = title;
  $("#confirmText").textContent = detail;
  $("#confirmDelete").onclick = () => {
    if (action()) { $("#confirmation").close(); refresh(); }
  };
  $("#confirmation").showModal();
}

function calendar() {
  const m = dateISO(new Date(month.getFullYear(), month.getMonth(), 1)).slice(0,7);
  const cells = JSON.parse(Native.calendar(m));
  const first = (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7;
  return `<div class="eyebrow">PLANTÕES E MOMENTOS IMPORTANTES</div><h1>Sua agenda.</h1>
    <p>Toque em um dia para ver os horários ou guardar um evento.</p>
    <div class="row calendar-head"><button aria-label="Mês anterior" onclick="moveMonth(-1)">‹</button><h2>${month.toLocaleDateString("pt-BR", {month:"long",year:"numeric"})}</h2><button aria-label="Próximo mês" onclick="moveMonth(1)">›</button></div>
    <div class="grid">${names.map(n => `<div class="weekday">${n}</div>`).join("")}${"<div></div>".repeat(first)}${cells.map(c => {
      const marks = c.jobs.map(id => {
        const j = data.jobs.find(j => j.id === id);
        const continued = !c.shifts.some(s => s.id === id && !s.continuation);
        return `<i aria-hidden="true" class="mark ${continued ? "continued" : ""}" style="--mark:${safeColor(j?.color)}"></i>`;
      }).join("") + c.events.map(id => `<i aria-hidden="true" class="mark event-mark" style="--mark:${safeColor(data.events.find(e => e.id === id)?.color)}"></i>`).join("");
      return `<button class="day ${c.date === dateISO(new Date()) ? "today" : ""}" aria-label="${prettyDay(c.date)}: ${c.jobs.length} trabalho(s), ${c.events.length} evento(s)" onclick="day('${c.date}')">${+c.date.slice(-2)}<div class="marks">${marks}</div></button>`;
    }).join("")}</div>
    <div class="legend">${data.jobs.map(j => `<span style="--job:${safeColor(j.color)}"><i class="dot"></i>${esc(j.name)}${j.enabled ? "" : " · alarme pausado"}</span>`).join("")}</div>
    <div class="hint marker-key"><span><i class="mark"></i> Início do plantão</span><span><i class="mark continued"></i> Continuação</span><span><i class="mark event-mark"></i> Evento</span><p>As cores seguem o horário de trabalho, mesmo quando o alarme toca antes. Um plantão noturno pode ocupar dois dias.</p></div>
    <button class="secondary" onclick="month=new Date();render();day(dateISO(new Date()))">Abrir o dia de hoje</button>
    <div class="section"><h2>Próximos eventos</h2>${upcomingEvents()}</div>`;
}

function moveMonth(n) {
  month = new Date(month.getFullYear(), month.getMonth() + n, 1);
  render();
}

function upcomingEvents() {
  const upcoming = data.events.filter(e => e.occurrence > 0).sort((a,b) => a.occurrence - b.occurrence).slice(0,8);
  return upcoming.length ? upcoming.map(e => `<button class="event-summary" style="--job:${safeColor(e.color)}" onclick="day('${dateISO(new Date(e.occurrence))}')"><span><strong>${esc(e.name)}</strong><small>${fmt(e.occurrence,{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"})} · ${e.mode === "yearly" ? "Todo ano" : "Uma vez"}</small>${e.countdown ? `<small data-countdown="${e.occurrence}">${countdownText(e.occurrence)}</small>` : ""}</span><span aria-hidden="true">↗</span></button>`).join("") : '<p class="empty">Sua agenda está livre. Escolha uma data para adicionar algo.</p>';
}

function day(date) {
  selectedDay = date;
  const c = JSON.parse(Native.calendar(date.slice(0,7))).find(c => c.date === date);
  if (!c) return;
  $("#dayContent").innerHTML = `<div class="row"><div><div class="eyebrow">AGENDA DO DIA</div><h2 class="day-title">${prettyDay(date)}</h2></div><button class="tiny" onclick="closeDay()" aria-label="Fechar agenda do dia">Fechar ✕</button></div>
    <p>O que você quer adicionar?</p><div class="quick-add"><button onclick="editEvent(null,'note')">✎<span>Nota</span></button><button onclick="editEvent(null,'photo')">▧<span>Foto</span></button><button onclick="editEvent(null,'video')">▷<span>Vídeo</span></button><button onclick="editEvent(null,'timer')">◷<span>Timer</span></button></div>
    <h3 class="section">Plantões</h3>${c.shifts.length ? c.shifts.map(s => {
      const j = data.jobs.find(j => j.id === s.id);
      return `<article class="card job" style="--job:${safeColor(j.color)}"><div class="eyebrow shift-label">${s.continuation ? "CONTINUA DO DIA ANTERIOR" : "COMEÇA NESTE DIA"}</div><h3>${esc(j.name)}</h3><p class="shift-hours">${intervalTime(s.start)} → ${intervalTime(s.end)}</p><div class="sub">${esc(describe(j))}${j.enabled ? "" : " · alarme pausado"}</div><button class="tiny" onclick="closeDay();edit('${j.id}')">Editar escala ↗</button></article>`;
    }).join("") : '<p class="empty compact">Sem plantão neste dia.</p>'}
    <h3 class="section">Eventos e anotações</h3>${c.events.length ? c.events.map(id => eventCard(data.events.find(e => e.id === id), date)).join("") : '<p class="empty compact">Nenhum evento. Adicione uma lembrança, compromisso ou contagem regressiva.</p>'}`;
  if (!$("#dayDialog").open) $("#dayDialog").showModal();
}

function closeDay() { $("#dayDialog").close(); refresh(); }

function countdownText(target) {
  const seconds = Math.max(0, Math.ceil((target - Date.now()) / 1000));
  if (!seconds) return "Horário alcançado";
  const days = Math.floor(seconds / 86400);
  return `${days ? days + "d " : ""}${String(Math.floor(seconds % 86400 / 3600)).padStart(2,"0")}:${String(Math.floor(seconds % 3600 / 60)).padStart(2,"0")}:${String(seconds % 60).padStart(2,"0")} restantes`;
}

function mediaUrl(file) { return "https://app.gatarme.local/media/" + encodeURIComponent(file); }
function eventCard(e, date) {
  const target = new Date(date + "T" + e.start).getTime();
  return `<article class="card job event-card" style="--job:${safeColor(e.color)}"><div class="row"><h3>${esc(e.name)}</h3><button class="tiny" onclick="editEvent('${e.id}')">Editar ↗</button></div><div class="sub">${esc(e.start)} · ${e.mode === "yearly" ? "Repete todo ano" : "Apenas nesta data"} · ${e.reminder ? (e.enabled === false ? "Alarme pausado" : "Com alarme") : "Sem alarme"}</div>${e.note ? `<p class="event-note">${esc(e.note)}</p>` : ""}${e.countdown ? `<div class="countdown" data-countdown="${target}">${countdownText(target)}</div>` : ""}${e.photo ? `<img class="event-media" src="${mediaUrl(e.photo)}" alt="${esc(e.photoName || 'Foto do evento')}" loading="lazy">` : ""}${e.video ? `<video class="event-media" src="${mediaUrl(e.video)}" controls playsinline preload="metadata" aria-label="Vídeo do evento"></video>` : ""}</article>`;
}

function editEvent(id, type = "note") {
  const old = data.events.find(e => e.id === id);
  const soon = new Date(Date.now() + 3600000);
  eventDraft = structuredClone(old || {
    id:"e" + Date.now() + Math.random().toString(36).slice(2,7), kind:"event", name:"", note:"",
    anchor:selectedDay || dateISO(new Date()), start:dateISO(soon) === selectedDay ? dateISOTime(soon) : "09:00",
    mode:"once", enabled:true, reminder:type === "timer", countdown:type === "timer",
    color:"#b18aff", photo:"", video:"", audio:"", snooze:5, vibrate:true
  });
  const e = eventDraft;
  $("#eventForm").innerHTML = `<div class="row"><div><div class="eyebrow">GUARDE ESTE DIA</div><h1>${old ? "Editar" : "Novo"} evento</h1></div><button class="tiny" onclick="closeEvent()">Fechar ✕</button></div>
    <label for="eventName">Título</label><input id="eventName" maxlength="100" placeholder="Aniversário, consulta, viagem…" value="${esc(e.name)}">
    <div class="cols"><div><label for="eventDate">Data</label><input type="date" id="eventDate" value="${e.anchor}"></div><div><label for="eventTime">Horário</label><input type="time" id="eventTime" value="${e.start}"></div></div>
    <label for="eventRepeat">Repetição</label><select id="eventRepeat"><option value="once" ${e.mode === "once" ? "selected" : ""}>Uma vez · somente nesta data</option><option value="yearly" ${e.mode === "yearly" ? "selected" : ""}>Todo ano · no mesmo dia e mês</option></select>
    <label for="eventNote">Sua nota</label><textarea id="eventNote" maxlength="4000" rows="4" placeholder="Detalhes que você quer lembrar…">${esc(e.note)}</textarea>
    <div class="cols"><div><label for="eventColor">Cor do evento</label><input type="color" id="eventColor" value="${safeColor(e.color)}"></div><div><label for="eventSnooze">Soneca (minutos)</label><input type="number" id="eventSnooze" min="1" max="60" value="${e.snooze || 5}"></div></div>
    <label class="check-row"><input type="checkbox" id="eventReminder" ${e.reminder ? "checked" : ""}> Tocar alarme no horário</label>
    <label class="check-row"><input type="checkbox" id="eventCountdown" ${e.countdown ? "checked" : ""}> Timer: contagem regressiva até esta data</label>
    <div class="sub">O timer aparece na agenda. Para tocar ao terminar, ative também o alarme. Eventos em 29/02 repetem apenas em anos bissextos.</div>
    <h3 class="section">Fotos, vídeo e som</h3><div class="cols"><button class="secondary" onclick="Native.media('image')">▧ Adicionar foto</button><button class="secondary" onclick="Native.media('video')">▷ Adicionar vídeo</button></div><button class="secondary" onclick="Native.media('audio')">♫ Escolher som do alarme</button>
    <div id="eventAttachments"></div><div class="hint">Os arquivos são copiados para o app e ficam disponíveis offline. No alarme, o vídeo ou a foto será o fundo; o som escolhido toca separadamente.</div>
    <button class="primary" onclick="saveEvent()">Salvar evento</button>${old ? '<button class="danger" onclick="removeEvent()">Excluir evento</button>' : ''}`;
  eventAttachments();
  $("#eventEditor").showModal();
  if (type === "photo") Native.media("image");
  if (type === "video") Native.media("video");
}

function dateISOTime(d) { return `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`; }
function eventAttachments() {
  $("#eventAttachments").innerHTML = ["photo","video","audio"].filter(k => eventDraft[k]).map(k => `<div class="attachment"><span>${esc(eventDraft[k + "Name"] || {photo:"Foto",video:"Vídeo",audio:"Som"}[k])}</span><button class="tiny" aria-label="Remover ${k === 'photo' ? 'foto' : k === 'video' ? 'vídeo' : 'som'}" onclick="eventDraft['${k}']='';eventDraft['${k}Name']='';eventAttachments()">Remover</button></div>`).join("");
}
function eventMedia(o) {
  const key = o.kind === "image" ? "photo" : o.kind;
  eventDraft[key] = o.file;
  eventDraft[key + "Name"] = o.name;
  eventAttachments();
  toast("Arquivo importado. Salve o evento para aplicar.");
}
function closeEvent() {
  $("#eventEditor").close(); eventDraft = null; refresh();
  if ($("#dayDialog").open) day(selectedDay);
}
function saveEvent() {
  try {
    const e = eventDraft;
    e.name = $("#eventName").value.trim(); e.note = $("#eventNote").value.trim();
    e.anchor = $("#eventDate").value; e.start = $("#eventTime").value;
    e.mode = $("#eventRepeat").value; e.color = $("#eventColor").value;
    e.reminder = $("#eventReminder").checked; e.countdown = $("#eventCountdown").checked;
    e.snooze = +$("#eventSnooze").value; e.enabled = true;
    if (!e.name || !e.anchor || !e.start) throw Error("Preencha título, data e horário.");
    if (e.anchor.slice(0,4) < "1900" || e.anchor.slice(0,4) > "9999") throw Error("Escolha uma data entre 1900 e 9999.");
    if (!Number.isInteger(e.snooze) || e.snooze < 1 || e.snooze > 60) throw Error("Soneca deve ter entre 1 e 60 minutos.");
    if (e.reminder && e.mode === "once" && new Date(e.anchor + "T" + e.start).getTime() <= Date.now()) throw Error("Para tocar um alarme, escolha um horário futuro ou desmarque o alarme.");
    const result = Native.save(JSON.stringify({jobs:data.jobs, theme:data.theme, events:[...data.events.filter(x => x.id !== e.id), e]}));
    if (result !== "ok") throw Error(result);
    selectedDay = e.anchor;
    month = new Date(e.anchor + "T12:00:00");
    closeEvent(); toast("Evento salvo na agenda.");
  } catch (error) { toast(error.message); }
}
function removeEvent() {
  const id = eventDraft.id;
  askDelete("Excluir este evento?", eventDraft.mode === "yearly" ? "O evento e todos os próximos lembretes anuais serão excluídos." : "A anotação e o alarme deste evento serão excluídos.", () => {
    const result = Native.save(JSON.stringify({jobs:data.jobs, theme:data.theme, events:data.events.filter(e => e.id !== id)}));
    if (result !== "ok") { toast(result); return false; }
    closeEvent(); return true;
  });
}

setInterval(() => {
  document.querySelectorAll("[data-countdown]").forEach(el => el.textContent = countdownText(+el.dataset.countdown));
}, 1000);
$("#eventEditor").addEventListener("cancel", e => { e.preventDefault(); closeEvent(); });
$("#dayDialog").addEventListener("cancel", e => { e.preventDefault(); closeDay(); });
$("#editor").addEventListener("cancel", e => { e.preventDefault(); closeEditor(); });
