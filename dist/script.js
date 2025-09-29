/* ======= JS Mejorado: Ventanas, Taskbar, Browser y E.V.A. (chat en "tiempo real") ======= */

const folders = document.querySelectorAll('.folder');
const taskbarApps = document.getElementById('taskbar-apps');
const clock = document.getElementById('clock');
let zIndexCounter = 20;

// Guardar ventanas abiertas: openWindows[id] = { win: DOMElement, taskBtn: DOMElement }
const openWindows = {};

// Reloj
setInterval(() => {
  const now = new Date();
  clock.textContent = now.toLocaleTimeString();
}, 1000);

// --------------------------------------------------
// createWindow(id, title, icon, contentHTML, isBrowser, isAI)
// --------------------------------------------------
function createWindow(id, title, icon, contentHTML = '', isBrowser = false, isAI = false) {
  // Si ya existe, lo traemos al frente y lo mostramos
  if (openWindows[id]) {
    const { win } = openWindows[id];
    win.classList.remove('hidden');
    win.style.zIndex = ++zIndexCounter;
    return openWindows[id].win;
  }

  // Crear ventana desde template
  const tpl = document.getElementById('tpl-window');
  const node = tpl.content.firstElementChild.cloneNode(true);
  const titleEl = node.querySelector('.window-title');
  const contentEl = node.querySelector('.window-content');

  titleEl.textContent = title;

  // Contenido especial para browser y AI
  if (isBrowser) {
    contentEl.innerHTML = `
      <div class="browser-bar">
        <div class="browser-tab">MillsTech Labs</div>
        <div class="browser-address">http://millstech-labs.local</div>
        <div style="display:flex;gap:6px">
          <button title="Atrás">◀</button><button title="Adelante">▶</button><button title="Recargar">⟳</button>
        </div>
      </div>
      <div style="padding:14px;">
        <div style="font-size:28px">🔒</div>
        <div style="font-weight:700;margin-top:6px">Acceso denegado</div>
        <div style="opacity:.8;margin-top:6px">El Navegador de MillsTech Labs requiere credenciales.</div>
      </div>
    `;
  } else if (isAI) {
    contentEl.innerHTML = `
      <div style="display:flex;flex-direction:column;height:100%">
        <div class="eva-messages" id="eva-messages"></div>
        <div class="eva-input">
          <input id="eva-input" placeholder="Escribí a E.V.A. (ej: abrir silk, abrir navegador)" />
          <button id="eva-send">Enviar</button>
        </div>
      </div>
    `;
  } else {
    // contenidoHTML puede ser string con markup
    contentEl.innerHTML = contentHTML;
  }

  // Establecer posición por defecto (ligeramente aleatoria para no apilar)
  node.style.left = (80 + Math.floor(Math.random() * 40)) + 'px';
  node.style.top  = (80 + Math.floor(Math.random() * 40)) + 'px';
  node.style.zIndex = ++zIndexCounter;

  document.body.appendChild(node);

  // Crear botón en taskbar (icono)
  const taskBtn = document.createElement('div');
  taskBtn.className = 'taskbar-app';
  taskBtn.textContent = icon || '▦';
  taskbarApps.appendChild(taskBtn);

  // Guardar referencia
  openWindows[id] = { win: node, taskBtn };

  // Eventos: taskbar button togglear visibilidad y traer al frente
  taskBtn.addEventListener('click', () => {
    if (node.classList.contains('hidden')) {
      node.classList.remove('hidden');
      node.style.zIndex = ++zIndexCounter;
      taskBtn.classList.add('active');
    } else {
      node.classList.add('hidden');
      taskBtn.classList.remove('active');
    }
  });

  // Activar / focus al click en la ventana
  node.addEventListener('mousedown', () => {
    node.style.zIndex = ++zIndexCounter;
    // marcar active en taskbar
    Object.values(openWindows).forEach(o => o.taskBtn.classList.remove('active'));
    taskBtn.classList.add('active');
  });

  // Conectar botones (min, max, close)
  const minBtn = node.querySelector('.min-btn');
  const maxBtn = node.querySelector('.max-btn');
  const closeBtn = node.querySelector('.close-btn');
  const header = node.querySelector('.window-header');

  // store prev state for restore
  let isMax = false;
  let prev = {};

  minBtn.addEventListener('click', () => {
    node.classList.add('hidden');
    taskBtn.classList.remove('active');
  });

  maxBtn.addEventListener('click', () => {
    if (!isMax) {
      prev = { left: node.offsetLeft, top: node.offsetTop, width: node.offsetWidth, height: node.offsetHeight };
      node.style.left = '0px';
      node.style.top = '0px';
      node.style.width = '100vw';
      node.style.height = 'calc(100vh - 40px)';
      isMax = true;
      maxBtn.textContent = '🗗';
      node.style.zIndex = ++zIndexCounter;
    } else {
      node.style.left = prev.left + 'px';
      node.style.top = prev.top + 'px';
      node.style.width = prev.width + 'px';
      node.style.height = prev.height + 'px';
      isMax = false;
      maxBtn.textContent = '🗖';
      node.style.zIndex = ++zIndexCounter;
    }
  });

  closeBtn.addEventListener('click', () => {
    // remover ventana y taskbar icon
    node.remove();
    taskBtn.remove();
    delete openWindows[id];
  });

  // Drag por header (con límites: no subir por encima del top y no cubrir taskbar)
  header.addEventListener('mousedown', (ev) => {
    let startX = ev.clientX, startY = ev.clientY;
    const startLeft = node.offsetLeft, startTop = node.offsetTop;
    node.style.zIndex = ++zIndexCounter;

    function move(e2) {
      const nx = Math.max(0, Math.min(window.innerWidth - node.offsetWidth, startLeft + (e2.clientX - startX)));
      const ny = Math.max(0, Math.min(window.innerHeight - node.offsetHeight - 40, startTop + (e2.clientY - startY)));
      node.style.left = nx + 'px';
      node.style.top = ny + 'px';
    }
    function up() { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); }
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', up);
  });

  // Resize desde todos los bordes (handles .resize)
  node.querySelectorAll('.resize').forEach(handle => {
    handle.addEventListener('mousedown', (ev) => {
      ev.stopPropagation(); ev.preventDefault();
      const dir = handle.dataset.dir;
      const startX = ev.clientX, startY = ev.clientY;
      const startW = node.offsetWidth, startH = node.offsetHeight, startL = node.offsetLeft, startT = node.offsetTop;

      function resizing(e2) {
        let dx = e2.clientX - startX, dy = e2.clientY - startY;
        let newW = startW, newH = startH, newL = startL, newT = startT;

        if (dir.includes('e')) newW = Math.max(200, startW + dx);
        if (dir.includes('s')) newH = Math.max(120, startH + dy);
        if (dir.includes('w')) { newW = Math.max(200, startW - dx); newL = startL + dx; }
        if (dir.includes('n')) { newH = Math.max(120, startH - dy); newT = startT + dy; }

        // límites
        if (newL < 0) newL = 0;
        if (newT < 0) newT = 0;
        if (newL + newW > window.innerWidth) newW = window.innerWidth - newL;
        if (newT + newH > window.innerHeight - 40) newH = window.innerHeight - 40 - newT;

        node.style.width = newW + 'px';
        node.style.height = newH + 'px';
        node.style.left = newL + 'px';
        node.style.top = newT + 'px';
      }

      function stop() { document.removeEventListener('mousemove', resizing); document.removeEventListener('mouseup', stop); }
      document.addEventListener('mousemove', resizing);
      document.addEventListener('mouseup', stop);
    });
  });

  // Si es E.V.A, inicializamos chat
  if (isAI) initEva(node);

  return node;
}

// --------------------------------------------------
// Abrir carpetas/apps (usando data-key para id único)
// --------------------------------------------------
folders.forEach(folder => {
  folder.addEventListener('click', () => {
    const key = folder.dataset.key || ('app-' + Date.now());
    const isBrowser = folder.dataset.app === 'browser';
    const isEva = folder.dataset.app === 'eva';
    const isSilk = folder.dataset.folder === 'silk';
    const locked = folder.dataset.locked === 'true';

    if (locked) {
      // Generar id único para windows de acceso denegado si no queremos bloquear la llave
      // pero el usuario pidió que no se puedan abrir duplicadas: usamos key+':locked' así tampoco se duplica
      createWindow(key + ':locked', 'Acceso denegado', '🚫', `<div style="padding:12px">⚠️ Permiso denegado.</div>`);
      return;
    }

    if (isBrowser) {
      createWindow('browser', 'Navegador de MillsTech Labs', '⌬', '', true, false);
      return;
    }
    if (isEva) {
      createWindow('eva', 'E.V.A.', '🤖', '', false, true);
      return;
    }
    if (isSilk) {
      // contenido con lista de archivos (al hacer click se abren ventanas individuales)
      const content = `
        <div style="padding:8px">
          <div class="file">📄 Silkra-02.txt</div>
          <div class="file">📄 Silkra-03.txt</div>
          <div class="file">📄 Silkra-04.txt</div>
        </div>
      `;
      createWindow('silk', 'Proyecto SILK', '📂', content, false, false);
      return;
    }

    // por defecto: abrir con id = key
    createWindow(key, folder.querySelector('span')?.textContent || 'App', '▦', `<div style="padding:12px">Contenido de ${folder.querySelector('span')?.textContent || 'app'}</div>`);
  });
});

// --------------------------------------------------
// Abrir archivos de Proyecto SILK
// --------------------------------------------------
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('file')) {
    const fileName = e.target.textContent.trim();
    if (fileName.includes('Silkra-02')) {
      const text = `⌬ 𝗥𝗘𝗚𝗜𝗦𝗧𝗥𝗢𝗦 • 𝗦•𝗜•𝗟•𝗞 ⌬
░▒▓ █ MÓDULO DESBLOQUEADO: 𝗦𝗜𝗟𝗞𝗥𝗔-02 █ ▓▒░
▸ Tipo de Araña Modificada: Atrax Robustus – Araña de tela de embudo australiana.
▸ Categoría de Poder: Neuroelectrica.
▸ Efecto de Mordida: Descargas bioeléctricas que anulan reflejos, sentidos y coordinación motora del objetivo (duración típica: 3–12 s).
─────────────── ◈ ───────────────
▸ Descripción Detallada: Nanoenzimas neuroactivas generan una sobrecarga en los canales iónicos de las neuronas, provocando parálisis instantánea. Posee capacidad de sincronizar pulsos con otras unidades Silkra para ataques en enjambre.
▸ Cambios Físicos: Exoesqueleto con brillo metálico azulado, patas más largas y recubiertas de microfibras conductoras, glándulas productoras de seda luminiscente, ojos secundarios ampliados para visión térmica.
▸ Comportamiento: Altamente territorial, agresiva, inteligencia táctica básica. Prefiere cazar en manada, evita enfrentamientos prolongados.
─────────────── ◈ ───────────────
▸ ⚠ Debilidades: Alta vulnerabilidad a agua, campos magnéticos potentes y cambios bruscos de temperatura.
▸ Ubicación Registrada: 476 5th Ave, New York, NY 10018, Estados Unidos
▸Estado Actual: Activo — Movimiento detectado / Señales bioeléctricas en aumento. Rastreadores sincronizados y transmisores E.V.A. emitiendo telemetría en tiempo real.
▸ Notas del Laboratorio: Difícil de contener. Requiere calibración diaria de glándulas eléctricas. Solo manipulable con guantes de polímero aislante de nivel V.
▸ Extra: Utiliza impulsos eléctricos para "comunicarse" con otras Silkra. Se ha observado la creación de patrones lumínicos en superficies como sistema de marcaje territorial.
▸ Interacciones Confirmadas: Paralizó a dos guardias durante 4,8 segundos en coordinación con Silkra-05. Contención restaurada sin víctimas mortales.
▸ Nivel de Amenaza (E.V.A.): ██████▒▒▒▒ 70%`;
      createWindow('silkra-02', 'Silkra-02.txt', '📄', `<pre style="white-space:pre-wrap;margin:0">${escapeHtml(text)}</pre>`);
    } else if (fileName.includes('Silkra-03')) {
      createWindow('silkra-03', 'Silkra-03.txt', '📄', `<pre style="white-space:pre-wrap;margin:0">Silkra-03: (vacío por ahora)</pre>`);
    } else if (fileName.includes('Silkra-04')) {
      createWindow('silkra-04', 'Silkra-04.txt', '📄', `<pre style="white-space:pre-wrap;margin:0">Silkra-04: (vacío por ahora)</pre>`);
    }
  }
});

// --------------------------------------------------
// Helper: escapeHtml para mostrar texto crudo en <pre>
// --------------------------------------------------
function escapeHtml(s) {
  return String(s)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;');
}

// --------------------------------------------------
// E.V.A: inicializador y motor de respuestas simples
// --------------------------------------------------
function initEva(windowNode) {
  const msgs = windowNode.querySelector('#eva-messages');
  const input = windowNode.querySelector('#eva-input');
  const send = windowNode.querySelector('#eva-send');

  // Mensaje de bienvenida automatizado
  pushEvaMessage('eva', 'Hola — soy E.V.A., asistente de MillsTech Labs. Escribí algo o pedime que abra carpetas (ej: "abrir silk" o "abrir navegador").');

  send.addEventListener('click', () => {
    const text = input.value.trim();
    if (!text) return;
    pushEvaMessage('user', text);
    input.value = '';
    evaReply(text);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      send.click();
    }
  });

  // Lleva el focus al input cuando la ventana se abre
  setTimeout(()=> input.focus(), 200);

  // push message (user/eva)
  function pushEvaMessage(who, text) {
    const el = document.createElement('div');
    el.className = 'msg ' + (who === 'user' ? 'user' : 'eva');
    el.textContent = text;
    msgs.appendChild(el);
    msgs.scrollTop = msgs.scrollHeight;
  }

  // Simular "escribiendo..." y luego respuesta
  function evaReply(userText) {
    // Mostrar typing indicator
    const typing = document.createElement('div');
    typing.className = 'msg eva';
    typing.textContent = 'E.V.A. está escribiendo';
    msgs.appendChild(typing);
    msgs.scrollTop = msgs.scrollHeight;

    // Decide respuesta según palabras clave (simple NLP)
    const txt = userText.toLowerCase();

    let reply = "Lo siento, no entendí. Podés pedirme 'abrir silk', 'abrir navegador' o 'abrir finanzas'.";

    if (txt.includes('abrir silk') || txt.includes('proyecto silk')) {
      reply = "Abriendo Proyecto SILK...";
      // simular retardo y abrir
      setTimeout(()=> {
        createWindow('silk', 'Proyecto SILK', '📂', `
          <div style="padding:8px">
            <div class="file">📄 Silkra-02.txt</div>
            <div class="file">📄 Silkra-03.txt</div>
            <div class="file">📄 Silkra-04.txt</div>
          </div>
        `);
      }, 900);
    } else if (txt.includes('abrir navegador') || txt.includes('browser')) {
      reply = "Abriendo Navegador de MillsTech Labs (modo seguro)...";
      setTimeout(()=> createWindow('browser','Navegador de MillsTech Labs','⌬','',true), 900);
    } else if (txt.includes('abrir finanzas') || txt.includes('finanzas')) {
      reply = "Permiso denegado: acceso a Finanza restringido.";
    } else if (txt.includes('silkra-02') || txt.includes('silkra 02')) {
      reply = "Abriendo Silkra-02.txt...";
      setTimeout(()=> createWindow('silkra-02','Silkra-02.txt','📄', `<pre style="white-space:pre-wrap;margin:0">${escapeHtml('...') }</pre>`), 800);
    } else if (txt.includes('hola') || txt.includes('buenas')) {
      reply = "Hola. ¿En qué puedo ayudarte hoy?";
    } else if (txt.includes('ayuda')) {
      reply = "Puedo abrir carpetas, mostrar archivos o ejecutar comandos simples: 'abrir silk', 'abrir navegador', 'abrir finanzas'.";
    }

    // Simulación de "tecleando" progresiva:  velocidad y tiempo varían según longitud
    const typingTime = Math.min(1200 + reply.length * 20, 2500);
    let shown = false;
    const tTimer = setTimeout(() => {
      // quitar indicador typing
      typing.remove();
      pushEvaMessage('eva', reply);
      shown = true;
    }, typingTime);

    // Si se cierra la ventana antes, limpiar
    windowNode.addEventListener('remove', () => {
      clearTimeout(tTimer);
      if (!shown) typing.remove();
    });
  }
}

/* ===========================
   Fin del JS
   =========================== */
// EJEMPLO CON FETCH (requiere clave API)
async function evaReply(userText) {
  pushEvaMessage('eva','E.V.A. está escribiendo...');
  const response = await fetch('https://api.openai.com/v1/chat/completions',{
    method:'POST',
    headers:{
      'Content-Type':'application/json',
      'Authorization':'Bearer TU_API_KEY_AQUI'
    },
    body: JSON.stringify({
      model:'gpt-4',
      messages:[{role:'user', content:userText}]
    })
  });
  const data = await response.json();
  const reply = data.choices[0].message.content;
  // quitar mensaje "escribiendo" y mostrar reply
  const typing = document.querySelector('.msg.eva:last-child');
  if(typing) typing.remove();
  pushEvaMessage('eva',reply);
}
// --- Variables globales ---
const startBtn = document.getElementById('start-btn');
const startMenu = document.getElementById('start-menu');
const desktop = document.getElementById('desktop');
let notifications = [];
let themes = ['dark','light']; // ejemplo
let currentTheme = 'dark';

// --- Inicio ---
startBtn.addEventListener('click',()=>{
  startMenu.classList.toggle('hidden');
});

// Abrir apps desde Inicio
document.querySelectorAll('#start-menu .start-app').forEach(el=>{
  el.addEventListener('click',()=>{
    const app = el.dataset.app;
    if(app==='browser') createWindow('browser','Navegador de MillsTech Labs','⌬','',true);
    if(app==='eva') createWindow('eva','E.V.A','🤖','',false,true);
    if(app==='calculator') createWindow('calc','Calculadora','🖩','',false,false);
    if(app==='terminal') createWindow('terminal','Terminal','💻','',false,false);
    if(app==='settings') alert('Configuración - aun en desarrollo');
    startMenu.classList.add('hidden');
  });
});

// --- Notificaciones ---
function pushNotification(msg, time=3000){
  const notif = document.createElement('div');
  notif.classList.add('notification');
  notif.textContent = msg;
  document.body.appendChild(notif);
  setTimeout(()=>notif.remove(),time);
}

// --- Mini-aplicaciones ---
function createMiniAppWindow(id,title,icon){
  if(openWindows[id]) return; // evita duplicados
  const win = document.createElement('div');
  win.classList.add('window');
  win.style.top='100px';
  win.style.left='100px';
  win.style.zIndex = zIndexCounter++;

  // contenido básico
  let content='';
  if(id==='calc'){
    content=`<div style="display:flex;flex-direction:column;gap:6px">
      <input type="text" id="calc-input" placeholder="0" style="padding:6px;border-radius:4px;border:none;font-size:16px">
      <button id="calc-btn">Calcular</button>
    </div>`;
  }
  if(id==='terminal'){
    content=`<div style="height:200px;overflow:auto;background:#000;color:#0ff;padding:6px;font-family: monospace;">Terminal simulado. Usa comandos: help, ls, status</div>
      <input id="term-input" style="width:100%;padding:6px;border-radius:4px;margin-top:4px;background:#111;color:#0ff;border:none;font-family:monospace">`;
  }

  win.innerHTML=`
    <div class="window-header">
      <span>${title}</span>
      <div class="window-controls">
        <button class="min-btn">🗕</button>
        <button class="max-btn">🗖</button>
        <button class="close-btn">✕</button>
      </div>
    </div>
    <div class="window-content">${content}</div>
  `;
  document.body.appendChild(win);
  addWindowEvents(win,icon,id); // reutiliza tu función existente
  openWindows[id]=win;
}

// --- Eventos carpetas existentes ---
folders.forEach(folder=>{
  folder.addEventListener('click',()=>{
    const key = folder.dataset.key;
    if(folder.dataset.app==='calculator') createMiniAppWindow('calc','Calculadora','🖩');
    else if(folder.dataset.app==='terminal') createMiniAppWindow('terminal','Terminal','💻');
    else if(folder.dataset.app==='browser') createWindow('browser','Navegador de MillsTech Labs','⌬','',true);
    else if(folder.dataset.app==='eva') createWindow('eva','E.V.A','🤖','',false,true);
    else if(folder.dataset.locked==='true') pushNotification('⚠ Carpeta bloqueada');
    else if(folder.dataset.folder==='silk'){
      const content=`<div class="file">📄 Silkra-02.txt</div>`;
      createWindow('silk','Proyecto SILK','📂',content);
    }
  });
});

// --- Persistencia (ejemplo simple) ---
window.addEventListener('beforeunload',()=>{
  const state={};
  Object.keys(openWindows).forEach(id=>{
    const w=openWindows[id];
    state[id]={top:w.offsetTop,left:w.offsetLeft,width:w.offsetWidth,height:w.offsetHeight};
  });
  localStorage.setItem('windowsState',JSON.stringify(state));
});

window.addEventListener('load',()=>{
  const state=JSON.parse(localStorage.getItem('windowsState')||'{}');
  Object.keys(state).forEach(id=>{
    const s=state[id];
    const w=createWindow(id,id,'📂','Restaurada desde estado');
    w.style.top=s.top+'px';
    w.style.left=s.left+'px';
    w.style.width=s.width+'px';
    w.style.height=s.height+'px';
  });
});
function createBrowserWindow() {
  const id = "browser";
  if (openWindows[id]) {
    openWindows[id].style.zIndex = zIndexCounter++;
    return;
  }

  const windowBox = document.createElement("div");
  windowBox.classList.add("window");
  windowBox.style.top = "100px";
  windowBox.style.left = "100px";
  windowBox.style.zIndex = zIndexCounter++;

  windowBox.innerHTML = `
    <div class="window-header">
      <span>Navegador de MillsTech Labs</span>
      <div class="window-controls">
        <button class="min-btn">🗕</button>
        <button class="max-btn">🗖</button>
        <button class="close-btn">✕</button>
      </div>
    </div>
    <div class="window-content">
      <div class="browser-bar">
        <button id="back-btn">◀</button>
        <button id="forward-btn">▶</button>
        <button id="reload-btn">⟳</button>
        <input type="text" id="address-bar" placeholder="http://millstech-labs.nav">
      </div>
      <div id="browser-display" style="padding:10px; font-family: monospace; white-space: pre-wrap; color:#dff;">
        🚫 Acceso denegado.<br>El Navegador de MillsTech Labs está bloqueado por seguridad.
      </div>
    </div>
  `;

  document.body.appendChild(windowBox);
  addWindowEvents(windowBox, "⌬", id); // reutiliza la función de ventanas

  openWindows[id] = windowBox;

  const backBtn = windowBox.querySelector("#back-btn");
  const forwardBtn = windowBox.querySelector("#forward-btn");
  const reloadBtn = windowBox.querySelector("#reload-btn");
  const addressBar = windowBox.querySelector("#address-bar");
  const display = windowBox.querySelector("#browser-display");

  // Historia de navegación ficticia
  let history = ["http://millstech-labs.nav"];
  let current = 0;

  function loadURL(url) {
    history = history.slice(0, current + 1); // cortar historia adelante
    history.push(url);
    current++;
    display.innerHTML = `🚫 Acceso denegado.<br>No se puede acceder a: ${url}`;
    addressBar.value = url;
  }

  backBtn.addEventListener("click", () => {
    if (current > 0) {
      current--;
      display.innerHTML = `🚫 Acceso denegado.<br>No se puede acceder a: ${history[current]}`;
      addressBar.value = history[current];
    }
  });

  forwardBtn.addEventListener("click", () => {
    if (current < history.length - 1) {
      current++;
      display.innerHTML = `🚫 Acceso denegado.<br>No se puede acceder a: ${history[current]}`;
      addressBar.value = history[current];
    }
  });

  reloadBtn.addEventListener("click", () => {
    display.innerHTML = `🚫 Acceso denegado.<br>No se puede acceder a: ${history[current]}`;
  });

  addressBar.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      loadURL(addressBar.value);
    }
  });
}
if(folder.dataset.app==='browser') createBrowserWindow();
function createBrowserWindow() {
  const id = "browser";
  if (openWindows[id]) {
    openWindows[id].style.zIndex = zIndexCounter++;
    return;
  }

  const windowBox = document.createElement("div");
  windowBox.classList.add("window");
  windowBox.style.top = "100px";
  windowBox.style.left = "100px";
  windowBox.style.zIndex = zIndexCounter++;

  windowBox.innerHTML = `
    <div class="window-header">
      <span>Navegador de MillsTech Labs</span>
      <div class="window-controls">
        <button class="min-btn">🗕</button>
        <button class="max-btn">🗖</button>
        <button class="close-btn">✕</button>
      </div>
    </div>
    <div class="window-content">
      <div class="browser-bar">
        <button id="back-btn">◀</button>
        <button id="forward-btn">▶</button>
        <button id="reload-btn">⟳</button>
        <input type="text" id="address-bar" placeholder="https://">
      </div>
      <iframe id="browser-frame" src="https://example.com" style="width:100%; height:calc(100% - 50px); border:none;"></iframe>
    </div>
  `;

  document.body.appendChild(windowBox);
  addWindowEvents(windowBox, "⌬", id); // reutiliza la función de ventanas

  openWindows[id] = windowBox;

  const backBtn = windowBox.querySelector("#back-btn");
  const forwardBtn = windowBox.querySelector("#forward-btn");
  const reloadBtn = windowBox.querySelector("#reload-btn");
  const addressBar = windowBox.querySelector("#address-bar");
  const frame = windowBox.querySelector("#browser-frame");

  // Historia simple
  let history = ["https://example.com"];
  let current = 0;

  function loadURL(url) {
    if (!url.startsWith("http")) url = "https://" + url;
    frame.src = url;
    addressBar.value = url;

    history = history.slice(0, current + 1);
    history.push(url);
    current++;
  }

  backBtn.addEventListener("click", () => {
    if (current > 0) {
      current--;
      frame.src = history[current];
      addressBar.value = history[current];
    }
  });

  forwardBtn.addEventListener("click", () => {
    if (current < history.length - 1) {
      current++;
      frame.src = history[current];
      addressBar.value = history[current];
    }
  });

  reloadBtn.addEventListener("click", () => {
    frame.src = history[current];
  });

  addressBar.addEventListener("keypress", (e) => {
    if (e.key === "Enter") loadURL(addressBar.value);
  });
}
if(fileName.includes("Silkra-02")) {
  const win = createWindow("silkra-02", "Silkra-02.txt", "📄", `
⌬ 𝗥𝗘𝗚𝗜𝗦𝗧𝗥𝗢𝗦 • 𝗦•𝗜•𝗟•𝗞 ⌬
░▒▓ █ MÓDULO DESBLOQUEADO: 𝗦𝗜𝗟𝗞𝗥𝗔-02 █ ▓▒░
▸ Tipo de Araña Modificada: Atrax Robustus – Araña de tela de embudo australiana.
▸ Categoría de Poder: Neuroelectrica.
▸ Efecto de Mordida: Descargas bioeléctricas...
─────────────── ◈ ───────────────
▸ Descripción Detallada: Nanoenzimas neuroactivas generan...
`, false, false);

  win.classList.add("silkra"); // estilo futurista
}