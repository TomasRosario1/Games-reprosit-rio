/* ============================================================================
   UI SHELL COMPARTILHADO — MONTA ECRÃ 4:3, clássico START, HUD, PAUSA & EDITOR
   ============================================================================ */
window.UIShell = (() => {
  let activeMissionId = 1;
  let pauseOpen = false;
  let liveEditorMode = false;
  let onGraphicsChange = null;
  let onStoryStart = null;
  let onResumeCallback = null;
  let onEditorSaveCallback = null;

  const EDITOR_PIN = "1234";
  const EDITOR_SAVED_KEY = "album_exp_editor_saved_v1";
  let editorMode = false;
  let savedAsEditor = false;

  // Estado partilhado do novo menu in-game + Mapa interativo + Registo de diálogos
  const MAP_DEFAULT_STATE = {
    panX: -50,
    panZ: -25,
    zoom: 1,
    dragging: false,
    lastX: 0,
    lastY: 0,
    movedPx: 0,
    hoverPos: null,
    waypoint: null,
    showLegend: false,
    needsFit: true
  };
  let mapState = { ...MAP_DEFAULT_STATE };
  let lastRadarSnap = {
    playerPos: { x: -374.8, y: 0.14, z: 48.0 },
    bodyYaw: 0,
    targetPos: null,
    vehicles: []
  };
  let gameSnapshot = {
    money: 50,
    health: 100,
    stamina: 100,
    zone: "Pink Street · Lisboa",
    missionId: 1,
    driving: false,
    vehicleName: "",
    vehicleCount: 0,
    npcCount: 0,
    fps: 60,
    elapsed: 0
  };
  let eventHistory = [];
  let activePauseTab = "mapa";
  let activeStatCat = "geral";
  let activeControlCat = "pc";
  let activeJogoPanel = "pin";
  let lastMapRenderTs = 0;

  function formatGameClock() {
    return "Noite · Nevoeiro";
  }

  function updatePauseFooterClock() {
    const el = document.getElementById("pause-footer-clock");
    if (!el) return;
    const eur = Math.max(0, Math.round(gameSnapshot.money || 0));
    el.textContent = `NOITE · €${eur}`;
  }

  function mount(opts = {}) {
    onGraphicsChange = opts.onGraphicsChange || null;
    onStoryStart = opts.onStoryStart || null;
    onResumeCallback = opts.onResume || null;
    onEditorSaveCallback = opts.onEditorModeSave || null;

    const root = document.getElementById("viewport-4x3");
    if (!root) return;

    // Aplicar destaque claro na navegação por comando em grelhas de Pausa (Viagem Rápida / Missões)
    try {
      let gpSt = document.getElementById("album-gamepad-nav-style");
      if (!gpSt) { gpSt = document.createElement("style"); gpSt.id = "album-gamepad-nav-style"; document.head.appendChild(gpSt); }
      gpSt.textContent = `#pause-modal .pm-tp-grid .ui-btn.selected { outline: 2px solid #f2b705; background: rgba(242,183,5,0.22) !important; color: #fff !important; border-color: #f2b705 !important; }`;
    } catch (_) {}

    // Aplicar personalização visual guardada no Editor de Menus (se o utilizador definiu cores próprias)
    try {
      const savedTheme = JSON.parse(localStorage.getItem("album_menu_theme_v1") || "null");
      if (savedTheme && savedTheme.accentColor) {
        let st = document.getElementById("album-custom-menu-theme");
        if (!st) { st = document.createElement("style"); st.id = "album-custom-menu-theme"; document.head.appendChild(st); }
        st.textContent = `#pause-modal .pause-tab.active, #pause-modal .pm-row.selected, #pause-modal #pause-footer-clock { color: ${savedTheme.accentColor}; } #pause-modal .pm-row.selected .pm-bar-fill, #pause-modal .ui-btn.primary { background: ${savedTheme.accentColor}; border-color: ${savedTheme.accentColor}; } #pause-modal .ui-btn.primary { color: #000; }`;
      }
    } catch (_) {}

    const isSingle = window.MissionsData.PROTAGONISTS.length === 1;
    const panelsHTML = window.MissionsData.PROTAGONISTS.map((p, idx) => `
      <div class="story-panel ${idx === 0 ? "selected" : ""}" data-story="${p.id}" style="--accent:${p.accent};">
        <div class="story-silhouette">
          <svg viewBox="0 0 120 220" fill="none">
            <circle cx="60" cy="40" r="21" fill="${p.accent}" fill-opacity="0.72"/>
            <path d="M26 92 C26 70 94 70 94 92 L102 152 L82 154 L78 214 L42 214 L38 154 L18 152 Z" fill="${p.accent}" fill-opacity="0.58"/>
          </svg>
        </div>
        <div class="story-content">
          <div class="story-tag">${isSingle ? "Protagonista" : ("História 0" + (idx + 1))}</div>
          <div class="story-name">${p.name}</div>
          <div class="story-role">${p.role}</div>
          <div class="story-desc">${p.desc}</div>
          <button class="story-play-btn" data-start-story="${p.id}">Jogar com ${p.name}</button>
        </div>
      </div>
    `).join("");

    const filtersHTML = window.FiltersSystem.PRESETS.map(f => `
      <button class="filter-chip" data-filter="${f.id}">${f.name}</button>
    `).join("");

    root.innerHTML = `
      <canvas id="game-canvas" tabindex="0"></canvas>
      <div id="filter-overlay"></div>
      <div id="filter-scanlines"></div>
      <div id="filter-vignette"></div>

      <!-- ECRÃ INICIAL LEGADO (OCULTO POR DEFEITO — O JOGO ENTRA DIRETO NA PINK STREET) -->
      <div id="start-screen" class="hidden" style="display:none;">
        <div class="start-topbar">
          <div class="brand-block">
            <div class="brand-title">Álbum Experimental</div>
            <div class="brand-sub">«Ódio Puro no Meu Peito» · Pink Street, Lisboa</div>
          </div>
          <div class="version-switcher">
            <a class="version-pill" href="../index.html?menu=1">Início</a>
            <a class="version-pill" href="../sandbox/index.html" style="border-color:rgba(46,213,115,0.65); color:#86efac;">Sítio de Testes</a>
          </div>
        </div>
        <div class="story-panels ${isSingle ? "single-story" : ""}">${panelsHTML}</div>
        <div class="start-footer">
          <span><strong>Pink Street · Lisboa</strong> · 1.º Direito · Bar «Music Box» · Pensão Amor · Discoteca «Elocuente» · Tasca do Cais · Garagem</span>
          <span><strong>ESC</strong> Pausa · <strong>F10</strong> Editor · <strong>E</strong> Interagir · <strong>F</strong> Entrar/Sair Veículo</span>
        </div>
      </div>

      <!-- HUD IN-GAME (ESTATÍSTICAS, CAIXA DE ITEM E RADAR CIRCULAR) -->
      <div id="hud-layer">
        <div id="hud-coords" class="hud-coords">X 0.0 · Y 0.0 · Z 0.0</div>
        <div id="interaction-prompt"></div>
        <div id="hud-feedback-toast"></div>
        <div id="hud-autosave-badge" aria-live="polite"><span class="as-dot"></span><span id="hud-autosave-txt">A GUARDAR...</span></div>
        <div id="hud-radio-banner"><div id="radio-banner-name"></div><div id="radio-banner-sub"></div></div>

        <div class="hud-topright">
          <div class="hud-sa-row">
            <div id="hud-item-box" class="hud-item-box has-weapon-img" title="Objeto Equipado: Punho">
              <div id="hud-item-icon" class="hud-item-icon"><img class="hud-weapon-img" src="../assets/textures/hud_punho.png" alt="Punho"></div>
              <div id="hud-item-label" class="hud-item-label">Punho</div>
              <div id="hud-item-qty" class="hud-item-qty"></div>
            </div>
            <div class="hud-stats-col">
              <div class="hud-fps-row">
                <span id="hud-fps" class="hud-fps">60 FPS</span>
              </div>
              <div id="hud-stamina-wrap" class="hud-bar-wrap stamina"><div id="hud-stamina-fill" class="hud-bar-fill"></div></div>
            </div>
          </div>
          <div class="hud-bar-wrap health"><div id="hud-health-fill" class="hud-bar-fill"></div></div>
          <div id="hud-money" class="hud-money">€000000050</div>
          <div id="hud-wanted" class="hud-wanted" aria-label="Nível de atenção da PSP"></div>
        </div>

        <div id="fight-crosshair"></div>
        <div id="npc-chatter"></div>
        <div id="mission-title-corner"></div>

        <div class="hud-radar-wrap">
          <canvas id="radar-canvas" width="152" height="152"></canvas>
          <div class="radar-north">N</div>
        </div>

        <div id="hud-speedo">
          <div class="speedo-top-row">
            <span id="speedo-val" class="speedo-val">0 km/h</span>
            <span id="speedo-gear" class="speedo-gear">1</span>
          </div>
          <div id="speedo-veh" class="speedo-sub">Monza SL/E 84</div>
          <div class="speedo-dmg-row">
            <div class="speedo-dmg-track"><div id="speedo-dmg-fill" class="speedo-dmg-fill" style="width:100%;"></div></div>
            <span id="speedo-dmg-txt" class="speedo-dmg-txt">100%</span>
          </div>
          <div id="speedo-radio" class="speedo-radio">📻 RÁDIO DESLIGADO · [R]</div>
        </div>
      </div>

      <!-- CUTSCENES (BARRAS PRETAS 11vh + LEGENDAS CENTRADAS A BRANCO) -->
      <div id="cutscene-layer">
        <div class="letterbox-top">
          <button id="cutscene-skip-btn" class="cutscene-skip">Saltar [Enter / Espaço]</button>
        </div>
        <div class="letterbox-bottom">
          <div id="cutscene-subtitle"></div>
        </div>
      </div>

      <!-- BANNER MISSÃO CUMPRIDA (HELVETICA BOLD) -->
      <div id="mission-passed-banner">
        <div class="mp-title">MISSÃO CUMPRIDA</div>
        <div id="mp-reward-text" class="mp-reward">+ €150</div>
      </div>

      <!-- TRANSIÇÃO DE PORTA (CÂMARA DE CIMA + FADE DE INTERIOR) -->
      <div id="door-transition-curtain" aria-hidden="true"></div>

      <!-- MODO MUSICAL 5 PISTAS (ELOCUENTE, MUSIC BOX & PIANO) -->
      <div id="rhythm-overlay">
        <div id="rhythm-setup">
          <!-- ECRÃ 1: FOLHA DE CADERNO USADA EM 3D (APENAS OS NOMES DAS MÚSICAS) -->
          <section id="rhythm-step-tracks" class="rhythm-screen rhythm-notebook-screen active" aria-label="Escolha da música">
            <div class="rhythm-paper-sheet">
              <div class="rhythm-paper-wear" aria-hidden="true"></div>
              <div class="rhythm-notebook-margin" aria-hidden="true"></div>

              <div class="rhythm-setlist-top">
                <div id="rhythm-mode-title" class="rhythm-setlist-heading">Setlist</div>
                <div class="rhythm-setlist-cat">1. ÁLBUM EXPERIMENTAL</div>
              </div>

              <svg class="rhythm-paper-doodle" viewBox="0 0 220 140" aria-hidden="true">
                <g fill="none" stroke="rgba(35,34,32,0.52)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="46" y="42" width="128" height="68" rx="3" fill="rgba(45,42,38,0.08)"/>
                  <rect x="64" y="28" width="92" height="14"/>
                  <circle cx="76" cy="76" r="20"/>
                  <circle cx="76" cy="76" r="7"/>
                  <circle cx="144" cy="76" r="20"/>
                  <circle cx="144" cy="76" r="7"/>
                  <rect x="102" y="54" width="16" height="22"/>
                  <line x1="68" y1="110" x2="54" y2="128"/>
                  <line x1="92" y1="110" x2="86" y2="130"/>
                  <line x1="128" y1="110" x2="134" y2="130"/>
                  <line x1="152" y1="110" x2="166" y2="128"/>
                  <path d="M84,42 C72,12 108,4 114,34" />
                  <path d="M136,42 C152,12 114,6 108,34" />
                </g>
              </svg>

              <div id="rhythm-notebook-list" class="rhythm-notebook-list" role="listbox" aria-label="Músicas disponíveis"></div>
              <input type="hidden" id="rhythm-track-select" value="0">
            </div>

            <div class="rhythm-corner-bar">
              <button id="rhythm-close-btn" class="rhythm-pill-back" type="button"><span class="rhythm-pill-dot red"></span> VOLTAR</button>
            </div>
          </section>

          <!-- ECRÃ 2: CARTAZ OCRE/PRETO COLADO NA PAREDE DE TIJOLO (DIFICULDADE EMPILHADA) -->
          <section id="rhythm-step-diff" class="rhythm-screen rhythm-diff-screen" aria-label="Escolha da dificuldade">
            <div class="rhythm-diff-poster">
              <div class="poster-tape poster-tape-tr" aria-hidden="true"></div>
              <div class="poster-tape poster-tape-l" aria-hidden="true"></div>

              <svg class="poster-bg-svg" viewBox="0 0 800 620" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                <rect width="800" height="620" fill="#b48332"/>
                <g fill="#0c0c0e">
                  <!-- Amp & caixas laterais -->
                  <rect x="44" y="290" width="135" height="190" transform="rotate(-3 110 385)"/>
                  <rect x="64" y="310" width="95" height="150" fill="#232224" transform="rotate(-3 110 385)"/>
                  <rect x="460" y="388" width="132" height="106" transform="rotate(2 526 440)"/>
                  <rect x="648" y="42" width="128" height="130" transform="rotate(-4 712 107)"/>
                  <rect x="28" y="18" width="122" height="122" transform="rotate(4 89 79)"/>
                  <!-- Silhueta central alta para sustentar os botões verticais -->
                  <path d="M210,410 C190,260 225,70 355,55 C455,44 505,135 490,255 L525,295 L455,340 L488,520 L432,535 L385,435 L312,455 L268,545 L212,532 L255,425 Z"/>
                  <!-- Silhueta esquerda e direita -->
                  <path d="M620,165 C675,148 730,195 725,270 L768,318 L715,365 L752,515 L698,530 L660,420 L585,435 L545,350 L588,250 Z"/>
                  <path d="M68,470 L175,455 L195,565 L145,590 L110,520 L65,575 Z"/>
                  <!-- Braços e teclas estilizadas -->
                  <path d="M440,290 L610,365 L598,390 L428,315 Z"/>
                  <path d="M45,210 C115,175 155,250 185,220 C215,190 175,130 225,110" fill="none" stroke="#0c0c0e" stroke-width="11"/>
                  <path d="M510,165 C555,140 595,180 620,150" fill="none" stroke="#0c0c0e" stroke-width="8"/>
                </g>
                <g fill="#f0ece1" opacity="0.92">
                  <polygon points="365,286 435,272 415,310 352,306"/>
                  <polygon points="565,245 630,225 612,268 560,262"/>
                  <polygon points="622,295 668,288 662,324 618,316"/>
                </g>
              </svg>

              <div class="poster-fold-wear" aria-hidden="true"></div>

              <div class="rhythm-diff-stack" role="group" aria-label="Dificuldade">
                <button type="button" class="rhythm-diff-btn" data-diff="facil" aria-pressed="false">
                  <span class="rhythm-graffiti-word">FÁCIL</span>
                </button>
                <button type="button" class="rhythm-diff-btn active" data-diff="medio" aria-pressed="true">
                  <span class="rhythm-graffiti-word">MÉDIO</span>
                </button>
                <button type="button" class="rhythm-diff-btn" data-diff="extrime" aria-pressed="false">
                  <span class="rhythm-graffiti-word">DIFÍCIL</span>
                </button>
              </div>
              <input type="hidden" id="rhythm-diff-select" value="medio">

              <div class="rhythm-poster-subtitle">ESCOLHE A<br>TUA<br>DIFICULDADE</div>
            </div>

            <div class="rhythm-corner-bar">
              <button id="rhythm-back-tracks-btn" class="rhythm-pill-back" type="button"><span class="rhythm-pill-dot red"></span> VOLTAR</button>
            </div>
          </section>
        </div>
        <!-- CAMADA 3 — HUD 2D (TOPO): Pontuação/Combo (Esq.), Medidor de Desempenho (Dir.) e Controlo -->
        <div id="rhythm-play-stage" class="rhythm-play-stage">
          <div class="rhythm-top-bar">
            <span id="rhythm-mode-badge">PIANO · MÉDIO</span>
            <span id="rhythm-time">0:00 / 2:00</span>
            <button id="rhythm-abort-btn" type="button">PARAR</button>
          </div>
          <div id="rhythm-feedback-banner"></div>
          <div id="rhythm-hud-score-box">
            <div class="rhythm-hud-kicker">PONTUAÇÃO</div>
            <div id="rhythm-score-digits">000000</div>
            <div class="rhythm-combo-row">
              <span id="rhythm-mult-badge">1x</span>
              <span id="rhythm-combo-text">COMBO x0</span>
            </div>
          </div>
          <div id="rhythm-hud-meter-box">
            <div class="rhythm-hud-kicker">DESEMPENHO</div>
            <div class="rhythm-meter-track">
              <div class="rhythm-meter-zone red"></div>
              <div class="rhythm-meter-zone yellow"></div>
              <div class="rhythm-meter-zone green"></div>
              <div id="rhythm-meter-needle"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- MENU DE PAUSA IN-GAME (PRETO PURO + ÂMBAR · MAPA INTERATIVO + 8 SEPARADORES) -->
      <div id="pause-modal" role="dialog" aria-modal="true" aria-label="Menu do Jogo">
        <div class="pause-topbar">
          <div class="pause-tabs" role="tablist">
            <button class="pause-tab active" data-tab="mapa" role="tab">Mapa</button>
            <button class="pause-tab" data-tab="briefing" role="tab">Briefing</button>
            <button class="pause-tab" data-tab="estatisticas" role="tab">Estatísticas</button>
            <button class="pause-tab" data-tab="controlos" role="tab">Controlos</button>
            <button class="pause-tab" data-tab="audio" role="tab">Áudio</button>
            <button class="pause-tab" data-tab="ecra" role="tab">Ecrã</button>
            <button class="pause-tab" data-tab="graficos" role="tab">Gráficos</button>
            <button class="pause-tab" data-tab="jogo" role="tab">Jogo</button>
          </div>
          <div id="pause-editor-badge" class="pause-editor-badge">MODO EDITOR</div>
          <div class="pause-live-bar">
            <button id="pause-live-toggle" class="ui-btn" type="button">Vista 3D Ao Vivo</button>
            <button id="pause-resume-btn" class="ui-btn primary" type="button">Voltar [ESC]</button>
          </div>
        </div>

        <div class="pause-body" id="pause-body-scroll">
          <!-- TAB MAPA (PRINCIPAL POR OMISSÃO) -->
          <div class="tab-pane active" id="tab-mapa">
            <div class="pause-map-stage">
              <canvas id="pause-map-canvas"></canvas>
              <div id="pause-map-info" class="pause-map-info">Pink Street · Cais do Sodré</div>
              <div class="pause-map-toolbar">
                <button id="map-zoom-in-btn" class="pm-map-btn" type="button" title="Aproximar (+)">+</button>
                <button id="map-zoom-out-btn" class="pm-map-btn" type="button" title="Afastar (-)">-</button>
                <button id="map-center-btn" class="pm-map-btn" type="button" title="Centrar no Jogador">Centrar</button>
                <button id="map-fit-btn" class="pm-map-btn" type="button" title="Ver Cidade Inteira">Cidade</button>
                <button id="map-clear-wp-btn" class="pm-map-btn" type="button" style="display:none;" title="Limpar Marcador GPS">Limpar GPS</button>
                <button id="map-legend-btn" class="pm-map-btn" type="button" title="Alternar Legenda (L)">Legenda</button>
              </div>
              <div id="pause-map-legend" class="pause-map-legend"></div>
            </div>
          </div>

          <!-- TAB BRIEFING -->
          <div class="tab-pane" id="tab-briefing">
            <div class="pm-split-2">
              <div class="pm-col">
                <div class="pm-section-title" id="brief-title">Missão 1 · Noite no Music Box</div>
                <p class="pm-prose" id="brief-summary"></p>
                <ul class="pm-steps-list" id="brief-steps"></ul>
                <p class="pm-tip-line" id="brief-tip"></p>
              </div>
              <div class="pm-col pm-col-border">
                <div class="pm-subhead">Registo de Diálogos &amp; Eventos</div>
                <div id="brief-history-list" class="pm-history-list">
                  <div class="pm-muted">Sem diálogos recentes nesta sessão.</div>
                </div>
              </div>
            </div>
          </div>

          <!-- TAB ESTATÍSTICAS -->
          <div class="tab-pane" id="tab-estatisticas">
            <div class="pm-split-menu">
              <div class="pm-rows-list" id="stats-cat-list">
                <div class="pm-row pm-nav-row selected" data-stat-cat="geral"><span class="pm-lbl">Geral</span></div>
                <div class="pm-row pm-nav-row" data-stat-cat="progresso"><span class="pm-lbl">Progresso &amp; Álbum</span></div>
                <div class="pm-row pm-nav-row" data-stat-cat="exploracao"><span class="pm-lbl">Exploração &amp; Cidade</span></div>
                <div class="pm-row pm-nav-row" data-stat-cat="desempenho"><span class="pm-lbl">Desempenho</span></div>
              </div>
              <div class="pm-col-right" id="stats-detail-panel"></div>
            </div>
          </div>

          <!-- TAB CONTROLOS -->
          <div class="tab-pane" id="tab-controlos">
            <div class="ctrl-variant-bar" id="ctrl-cat-list">
              <div class="ctrl-variant-btn selected" data-ctrl-cat="pc">PC (Teclado e Rato)</div>
              <div class="ctrl-variant-btn" data-ctrl-cat="comando">Comando (Gamepad)</div>
              <div class="ctrl-variant-btn" data-ctrl-cat="telefone">Telefone (Tátil)</div>
            </div>
            <div class="pm-opt-desc-layout">
              <div class="pm-col-left">
                <!-- VARIANTE 1: PC (TECLADO E RATO) -->
                <div class="ctrl-subpane active" id="ctrl-pane-pc">
                  <div class="pm-rows-list">
                    <div class="pm-row pm-opt-row selected" data-range-bar="ctrl-sens" data-step="0.1" data-desc="Ajusta a velocidade de rotação da câmara com o rato no PC.">
                      <span class="pm-lbl">Sensibilidade do Rato</span>
                      <div class="pm-val pm-bar-wrap">
                        <div class="pm-bar-track" data-bar-target="ctrl-sens"><div class="pm-bar-fill" id="bar-ctrl-sens" style="width:50%;"></div></div>
                        <span class="pm-bar-num" id="ctrl-sens-val">100%</span>
                      </div>
                    </div>
                    <div class="pm-row pm-opt-row" data-toggle-key="invertY" data-desc="Inverte o movimento vertical da câmara ao olhar para cima e para baixo.">
                      <span class="pm-lbl">Inverter Eixo Vertical (Y)</span>
                      <span class="pm-val" id="val-invertY">Desligado</span>
                    </div>
                    <div class="pm-row pm-opt-row" data-toggle-key="invertX" data-desc="Inverte a rotação horizontal da câmara com o rato.">
                      <span class="pm-lbl">Inverter Eixo Horizontal (X)</span>
                      <span class="pm-val" id="val-invertX">Desligado</span>
                    </div>
                    <div class="pm-row pm-opt-row" data-cycle-key="pcLayout" data-desc="Alterna o esquema principal entre WASD e Setas Direcionais + Teclado Numérico.">
                      <span class="pm-lbl">Esquema de Teclas</span>
                      <span class="pm-val" id="val-pcLayout">Clássico (WASD)</span>
                    </div>
                  </div>
                  <div class="ctrl-sub-divider">Esquema de Teclas — PC</div>
                  <div class="pm-kv-grid pm-keymap-list" id="pc-keymap-list">
                    <div class="pm-kv-row"><span class="pm-lbl">Mover / Conduzir</span><span class="pm-val">W A S D</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Correr / Sprint</span><span class="pm-val">Shift</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Saltar / Travão de Mão</span><span class="pm-val">Espaço</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Agachar / Furtivo</span><span class="pm-val">C</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Entrar / Sair do Veículo</span><span class="pm-val">F</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Interagir / Portas / Lojas</span><span class="pm-val">E</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Combate / Soco</span><span class="pm-val">Clique Esq.</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Câmara Livre</span><span class="pm-val">Rato</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Buzina / Rádio no Carro</span><span class="pm-val">H / R</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Pistas de Ritmo (5 Faixas)</span><span class="pm-val">F · G · H · J · K</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Menu de Pausa / Mapa</span><span class="pm-val">Esc ou P</span></div>
                    <div class="pm-kv-row editor-only-row"><span class="pm-lbl">Editor 3D Ao Vivo</span><span class="pm-val">F10</span></div>
                  </div>
                </div>

                <!-- VARIANTE 2: COMANDO (GAMEPAD) -->
                <div class="ctrl-subpane" id="ctrl-pane-comando">
                  <div class="pm-rows-list">
                    <div class="pm-row" data-desc="Mostra em tempo real o comando ligado por USB ou Bluetooth ao navegador.">
                      <span class="pm-lbl">Estado do Comando</span>
                      <span class="pm-val" id="ctrl-gamepad-status">Nenhum comando detetado</span>
                    </div>
                    <div class="pm-row pm-opt-row selected" data-range-bar="ctrl-pad-sens" data-step="0.1" data-desc="Ajusta a velocidade de rotação da câmara com o analógico do comando.">
                      <span class="pm-lbl">Sensibilidade dos Analógicos</span>
                      <div class="pm-val pm-bar-wrap">
                        <div class="pm-bar-track" data-bar-target="ctrl-pad-sens"><div class="pm-bar-fill" id="bar-ctrl-pad-sens" style="width:50%;"></div></div>
                        <span class="pm-bar-num" id="ctrl-pad-sens-val">100%</span>
                      </div>
                    </div>
                    <div class="pm-row pm-opt-row" data-range-bar="ctrl-pad-deadzone" data-step="0.05" data-desc="Ignora pequenas oscilações dos analógicos em repouso (desvio central).">
                      <span class="pm-lbl">Zona Morta</span>
                      <div class="pm-val pm-bar-wrap">
                        <div class="pm-bar-track" data-bar-target="ctrl-pad-deadzone"><div class="pm-bar-fill" id="bar-ctrl-pad-deadzone" style="width:29%;"></div></div>
                        <span class="pm-bar-num" id="ctrl-pad-deadzone-val">15%</span>
                      </div>
                    </div>
                    <div class="pm-row pm-opt-row" data-toggle-key="padInvertY" data-desc="Inverte o eixo vertical do analógico da câmara no comando.">
                      <span class="pm-lbl">Inverter Câmara (Y)</span>
                      <span class="pm-val" id="val-padInvertY">Desligado</span>
                    </div>
                    <div class="pm-row pm-opt-row" data-cycle-key="padLayout" data-desc="Escolhe o mapeamento de botões: Padrão, Alternativo ou Canhoto (troca analógicos).">
                      <span class="pm-lbl">Esquema de Botões</span>
                      <span class="pm-val" id="val-padLayout">Padrão</span>
                    </div>
                    <div class="pm-row pm-opt-row" data-toggle-key="padVibration" data-desc="Ativa ou desativa resposta tátil em colisões e combate quando o comando suporta.">
                      <span class="pm-lbl">Vibração</span>
                      <span class="pm-val" id="val-padVibration">Ligado</span>
                    </div>
                  </div>
                  <div class="ctrl-sub-divider">Esquema de Botões — Comando</div>
                  <div class="pm-kv-grid pm-keymap-list" id="pad-keymap-list">
                    <div class="pm-kv-row"><span class="pm-lbl">Mover / Direção</span><span class="pm-val">Analógico Esq.</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Rodar Câmara</span><span class="pm-val">Analógico Dir.</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Acelerar / Sprint</span><span class="pm-val">Gatilho Dir.</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Travar / Marcha-Atrás</span><span class="pm-val">Gatilho Esq.</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Saltar / Travão de Mão</span><span class="pm-val">Botão Inferior</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Agachar / Furtivo</span><span class="pm-val">Botão Direito</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Entrar / Sair do Veículo</span><span class="pm-val">Botão Superior</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Interagir / Portas</span><span class="pm-val">Botão Esquerdo</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Combate / Buzina</span><span class="pm-val">Ombro Dir.</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Mudar Rádio</span><span class="pm-val">Ombro Esq.</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Pistas de Ritmo</span><span class="pm-val">Ombro Esq. · Gat. Esq. · Bot. Inf. · Gat. Dir. · Ombro Dir.</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Menu de Pausa</span><span class="pm-val">Botão Pausa</span></div>
                  </div>
                </div>

                <!-- VARIANTE 3: TELEFONE (TÁTIL) -->
                <div class="ctrl-subpane" id="ctrl-pane-telefone">
                  <div class="pm-rows-list">
                    <div class="pm-row pm-opt-row selected" data-cycle-key="touchMode" data-desc="Controla se os botões táteis ficam ativos só em ecrã tátil (Automático) ou sempre visíveis.">
                      <span class="pm-lbl">Modo Tátil</span>
                      <span class="pm-val" id="val-touchMode">Automático</span>
                    </div>
                    <div class="pm-row pm-opt-row" data-range-bar="ctrl-touch-sens" data-step="0.1" data-desc="Ajusta a velocidade ao arrastar a câmara na metade direita do ecrã.">
                      <span class="pm-lbl">Sensibilidade da Câmara</span>
                      <div class="pm-val pm-bar-wrap">
                        <div class="pm-bar-track" data-bar-target="ctrl-touch-sens"><div class="pm-bar-fill" id="bar-ctrl-touch-sens" style="width:50%;"></div></div>
                        <span class="pm-bar-num" id="ctrl-touch-sens-val">100%</span>
                      </div>
                    </div>
                    <div class="pm-row pm-opt-row" data-cycle-key="touchSteer" data-desc="Define o comportamento do volante tátil: Deslizar contínuo, Setas por zonas ou Invertido.">
                      <span class="pm-lbl">Direção ao Volante</span>
                      <span class="pm-val" id="val-touchSteer">Deslizar</span>
                    </div>
                    <div class="pm-row pm-opt-row" data-cycle-key="touchScale" data-desc="Ajusta o tamanho do joystick, volante e botões de ação no telemóvel.">
                      <span class="pm-lbl">Tamanho dos Botões</span>
                      <span class="pm-val" id="val-touchScale">Normal</span>
                    </div>
                    <div class="pm-row pm-opt-row" data-range-bar="ctrl-touch-opacity" data-step="0.05" data-desc="Controla a transparência dos botões táteis por cima da imagem do jogo.">
                      <span class="pm-lbl">Opacidade dos Botões</span>
                      <div class="pm-val pm-bar-wrap">
                        <div class="pm-bar-track" data-bar-target="ctrl-touch-opacity"><div class="pm-bar-fill" id="bar-ctrl-touch-opacity" style="width:77%;"></div></div>
                        <span class="pm-bar-num" id="ctrl-touch-opacity-val">85%</span>
                      </div>
                    </div>
                  </div>
                  <div class="ctrl-sub-divider">Esquema Tátil — Telefone</div>
                  <div class="pm-kv-grid pm-keymap-list">
                    <div class="pm-kv-row"><span class="pm-lbl">Mover / Correr</span><span class="pm-val">Joystick Esq. (arrastar até à borda p/ sprint)</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Rodar Câmara</span><span class="pm-val">Arrastar na metade direita</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Ações a Pé</span><span class="pm-val">Saltar · Agachar · Soco · Entrar · Interagir</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Condução</span><span class="pm-val">Volante esq. + Pedais Acelerar / Travar / Drift</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Rádio e Buzina</span><span class="pm-val">Botões dedicados na condução</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Pistas de Ritmo</span><span class="pm-val">5 colunas multi-toque (F · G · H · J · K)</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Cutscenes e Pausa</span><span class="pm-val">Botão Saltar Cena + Botão Pausa no topo</span></div>
                  </div>
                </div>
              </div>

              <div class="pm-desc-panel" id="ctrl-desc-panel">
                <div class="pm-desc-kicker">Informação</div>
                <div id="ctrl-desc-title" class="pm-desc-title">Sensibilidade do Rato</div>
                <div id="ctrl-desc-text" class="pm-desc-text">Ajusta a velocidade de rotação da câmara com o rato no PC.</div>
                <div id="ctrl-cat-hint" class="pm-desc-sub">Configuração clássica para computador com rato livre e teclado.</div>
              </div>
            </div>
          </div>

          <!-- TAB ÁUDIO (SLIDERS PLANOS + INFORMAÇÃO À DIREITA + PLAYLIST & MP3) -->
          <div class="tab-pane" id="tab-audio">
            <div class="pm-opt-desc-layout pm-audio-top">
              <div class="pm-rows-list" id="audio-rows-list">
                <div class="pm-row pm-opt-row selected" data-range-bar="aud-sfx" data-step="0.05" data-desc="Ajusta o volume dos efeitos sonoros: passos, motores, colisões, portas, buzina e menus.">
                  <span class="pm-lbl">Nível de Efeitos (SFX)</span>
                  <div class="pm-val pm-bar-wrap">
                    <div class="pm-bar-track" data-bar-target="aud-sfx"><div class="pm-bar-fill" id="bar-aud-sfx" style="width:90%;"></div></div>
                    <span class="pm-bar-num" id="aud-sfx-val">90%</span>
                  </div>
                </div>
                <div class="pm-row pm-opt-row" data-range-bar="aud-music" data-step="0.05" data-desc="Controla o volume independente das faixas musicais, bares, rádio no veículo e atuação no piano.">
                  <span class="pm-lbl">Nível de Música</span>
                  <div class="pm-val pm-bar-wrap">
                    <div class="pm-bar-track" data-bar-target="aud-music"><div class="pm-bar-fill" id="bar-aud-music" style="width:85%;"></div></div>
                    <span class="pm-bar-num" id="aud-music-val">85%</span>
                  </div>
                </div>
                <div class="pm-row pm-opt-row" data-range-bar="gfx-vol" data-step="0.05" data-desc="Regula o volume global (Master) aplicado por cima da música e de todos os efeitos.">
                  <span class="pm-lbl">Volume Geral</span>
                  <div class="pm-val pm-bar-wrap">
                    <div class="pm-bar-track" data-bar-target="gfx-vol"><div class="pm-bar-fill" id="bar-gfx-vol" style="width:72%;"></div></div>
                    <span class="pm-bar-num" id="gfx-vol-val">72%</span>
                  </div>
                </div>
                <div class="pm-row pm-opt-row" data-cycle-key="audioOutput" data-desc="Alterna a mistura de áudio entre som espacial Estéreo ou saída Mono unificada.">
                  <span class="pm-lbl">Saída de Áudio</span>
                  <span class="pm-val" id="val-audioOutput">Estéreo</span>
                </div>
                <div class="pm-row pm-opt-row" data-action="stop-music" data-desc="Interrompe de imediato a faixa musical ou estação de rádio atualmente em reprodução.">
                  <span class="pm-lbl">Parar Música Atual</span>
                  <span class="pm-val" id="aud-now-playing">Silencioso</span>
                </div>
              </div>

              <div class="pm-desc-panel">
                <div class="pm-desc-kicker">Informação</div>
                <div id="audio-desc-title" class="pm-desc-title">Nível de Efeitos (SFX)</div>
                <div id="audio-desc-text" class="pm-desc-text">Ajusta o volume dos efeitos sonoros: passos, motores, colisões, portas, buzina e menus.</div>
              </div>
            </div>

            <div class="pm-audio-playlist-block">
              <div class="pm-playlist-head">
                <span class="pm-subhead">Faixas do Álbum (/musicas) &amp; Ficheiros Locais</span>
                <div style="display:flex; gap:8px; align-items:center;">
                  <label class="ui-btn" for="music-upload-input" style="cursor:pointer;">Carregar MP3</label>
                  <input id="music-upload-input" type="file" accept="audio/*" multiple style="display:none;">
                  <button id="music-stop-btn" class="ui-btn" type="button">Parar</button>
                </div>
              </div>
              <div id="music-playlist-list" class="pm-playlist-list"></div>
            </div>
          </div>

          <!-- TAB ECRÃ (TAMANHO, BRILHO, TOGGLES + INFORMAÇÃO À DIREITA · FILTROS APENAS EM MODO EDITOR) -->
          <div class="tab-pane" id="tab-ecra">
            <div class="pm-opt-desc-layout pm-ecra-split">
              <div class="pm-rows-list" id="display-rows-list">
                <div class="pm-row pm-opt-row selected" data-cycle-key="screenSize" data-preview="screenSize" data-desc="Ajusta a proporção e o tamanho da área de jogo no ecrã (4:3 Clássico, 16:9 Panorâmico, Ecrã Inteiro ou Compacto).">
                  <span class="pm-lbl">Tamanho do Ecrã</span>
                  <span class="pm-val" id="val-screenSize">4:3 Clássico</span>
                </div>
                <div class="pm-row pm-opt-row" data-action="toggle-fullscreen" data-preview="fullscreen" data-desc="Alterna o modo de ecrã inteiro do navegador para maior imersão.">
                  <span class="pm-lbl">Ecrã Cheio</span>
                  <span class="pm-val" id="val-fullscreen">Desligado</span>
                </div>
                <div class="pm-row pm-opt-row" data-range-bar="disp-bright" data-step="0.05" data-preview="brightness" data-desc="Controla a intensidade geral do brilho do ecrã sem alterar as cores.">
                  <span class="pm-lbl">Brilho do Ecrã</span>
                  <div class="pm-val pm-bar-wrap">
                    <div class="pm-bar-track" data-bar-target="disp-bright"><div class="pm-bar-fill" id="bar-disp-bright" style="width:50%;"></div></div>
                    <span class="pm-bar-num" id="disp-bright-val">100%</span>
                  </div>
                </div>
                <div class="pm-row pm-opt-row" data-checkbox-target="gfx-subs" data-preview="subs" data-desc="Ativa ou desativa as legendas das personagens e cutscenes.">
                  <span class="pm-lbl">Legendas</span>
                  <span class="pm-val" id="val-gfx-subs">Ligado</span>
                </div>
                <div class="pm-row pm-opt-row" data-toggle-key="showRadar" data-preview="radar" data-desc="Mostra ou oculta o minimapa circular durante o jogo.">
                  <span class="pm-lbl">Radar</span>
                  <span class="pm-val" id="val-showRadar">Ligado</span>
                </div>
                <div class="pm-row pm-opt-row" data-toggle-key="showHud" data-preview="hud" data-desc="Mostra ou oculta os indicadores de vida, energia, dinheiro e coordenadas.">
                  <span class="pm-lbl">HUD</span>
                  <span class="pm-val" id="val-showHud">Ligado</span>
                </div>
                <div class="pm-row pm-opt-row" data-cycle-key="crosshairMode" data-preview="crosshair" data-desc="Estilo da mira no modo de combate corpo-a-corpo.">
                  <span class="pm-lbl">Mira de Combate</span>
                  <span class="pm-val" id="val-crosshairMode">Complexa</span>
                </div>
                <div class="pm-row pm-opt-row" data-toggle-key="gpsRoute" data-preview="gpsRoute" data-desc="Mostra a rota GPS a amarelo no mapa e no radar até ao objetivo.">
                  <span class="pm-lbl">Rota GPS</span>
                  <span class="pm-val" id="val-gpsRoute">Ligado</span>
                </div>
                <div class="pm-row pm-opt-row" data-checkbox-target="gfx-fps" data-preview="showFps" data-desc="Exibe o contador de fotogramas por segundo (FPS) no topo direito.">
                  <span class="pm-lbl">Mostrar FPS</span>
                  <span class="pm-val" id="val-gfx-fps">Desligado</span>
                </div>
                <div class="pm-row pm-opt-row" data-action="reset-display" data-preview="resetDisplay" data-desc="Repõe o tamanho do ecrã, brilho e opções de interface para os valores de origem.">
                  <span class="pm-lbl">Padrão</span>
                  <span class="pm-val">Repor</span>
                </div>
              </div>

              <div class="pm-col-right">
                <div id="ecra-player-desc" class="pm-desc-panel player-only-block">
                  <div class="pm-preview-box"><canvas id="ecra-preview-canvas" class="pm-preview-canvas" width="360" height="196"></canvas></div>
                  <div class="pm-desc-kicker">Informação Visual</div>
                  <div id="ecra-desc-title" class="pm-desc-title">Tamanho do Ecrã</div>
                  <div id="ecra-desc-text" class="pm-desc-text">Ajusta a proporção e o tamanho da área de jogo no ecrã (4:3 Clássico, 16:9 Panorâmico, Ecrã Inteiro ou Compacto).</div>
                  <div class="pm-compare-block" id="ecra-compare-block">
                    <div class="pm-compare-line"><span class="pm-compare-lbl">Antes / Depois</span><span id="ecra-compare-ba"></span></div>
                    <div class="pm-compare-line"><span class="pm-compare-lbl">Na Vida Real</span><span id="ecra-compare-rl"></span></div>
                  </div>
                </div>

                <div id="ecra-filters-panel" class="editor-only-block">
                  <div id="ecra-editor-desc-box" class="pm-desc-compact">
                    <div id="ecra-editor-desc-title" class="pm-desc-compact-title">Tamanho do Ecrã</div>
                    <div id="ecra-editor-desc-text" class="pm-desc-compact-text">Ajusta a proporção e o tamanho da área de jogo no ecrã (4:3 Clássico, 16:9 Panorâmico, Ecrã Inteiro ou Compacto).</div>
                  </div>
                  <div class="pm-subhead" style="margin-bottom:8px;">22 Filtros Visuais (Modo Editor)</div>
                  <div class="filter-grid">${filtersHTML}</div>
                  <div class="pm-filter-sliders">
                    <div class="pm-row pm-filter-row" data-range-bar="flt-int" data-step="0.05">
                      <span class="pm-lbl">Intensidade</span>
                      <div class="pm-val pm-bar-wrap">
                        <div class="pm-bar-track" data-bar-target="flt-int"><div class="pm-bar-fill" id="bar-flt-int" style="width:100%;"></div></div>
                        <span class="pm-bar-num" id="flt-int-val">100%</span>
                      </div>
                    </div>
                    <div class="pm-row pm-filter-row" data-range-bar="flt-con" data-step="0.04">
                      <span class="pm-lbl">Contraste</span>
                      <div class="pm-val pm-bar-wrap">
                        <div class="pm-bar-track" data-bar-target="flt-con"><div class="pm-bar-fill" id="bar-flt-con" style="width:48%;"></div></div>
                        <span class="pm-bar-num" id="flt-con-val">1.14</span>
                      </div>
                    </div>
                    <div class="pm-row pm-filter-row" data-range-bar="flt-sat" data-step="0.05">
                      <span class="pm-lbl">Saturação</span>
                      <div class="pm-val pm-bar-wrap">
                        <div class="pm-bar-track" data-bar-target="flt-sat"><div class="pm-bar-fill" id="bar-flt-sat" style="width:65%;"></div></div>
                        <span class="pm-bar-num" id="flt-sat-val">1.18</span>
                      </div>
                    </div>
                    <div class="pm-row pm-filter-row" data-range-bar="flt-bri" data-step="0.03">
                      <span class="pm-lbl">Brilho Filtro</span>
                      <div class="pm-val pm-bar-wrap">
                        <div class="pm-bar-track" data-bar-target="flt-bri"><div class="pm-bar-fill" id="bar-flt-bri" style="width:50%;"></div></div>
                        <span class="pm-bar-num" id="flt-bri-val">1.02</span>
                      </div>
                    </div>
                    <div class="pm-row pm-filter-row" data-range-bar="flt-scn" data-step="0.03">
                      <span class="pm-lbl">Scanlines CRT</span>
                      <div class="pm-val pm-bar-wrap">
                        <div class="pm-bar-track" data-bar-target="flt-scn"><div class="pm-bar-fill" id="bar-flt-scn" style="width:23%;"></div></div>
                        <span class="pm-bar-num" id="flt-scn-val">0.14</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- TAB GRÁFICOS (AJUSTES AVANÇADOS COMPLETOS + DESCRIÇÃO À DIREITA + USO DE RECURSOS A VERDE) -->
          <div class="tab-pane" id="tab-graficos">
            <div class="pm-gfx-layout">
              <div class="pm-gfx-left">
                <div class="pm-rows-list pm-gfx-scroll" id="gfx-rows-list">
                  <div class="pm-row pm-opt-row selected" data-cycle-key="presetCycle" data-preview="preset" data-desc="Predefinição global de desempenho e fidelidade: Baixo (Telemóvel), Médio, Alto ou Ultra.">
                    <span class="pm-lbl">Qualidade Geral</span>
                    <span class="pm-val" id="val-gfx-preset">Médio</span>
                  </div>
                  <div class="pm-row pm-opt-row" data-range-bar="gfx-res" data-step="0.1" data-preview="res" data-desc="Altera a nitidez interna de renderização e o consumo de memória da placa gráfica.">
                    <span class="pm-lbl">Escala de Resolução</span>
                    <div class="pm-val pm-bar-wrap">
                      <div class="pm-bar-track" data-bar-target="gfx-res"><div class="pm-bar-fill" id="bar-gfx-res" style="width:40%;"></div></div>
                      <span class="pm-bar-num" id="gfx-res-val">90%</span>
                    </div>
                  </div>
                  <div class="pm-row pm-opt-row" data-cycle-key="shadowQuality" data-preview="shadows" data-desc="Controla a existência e a nitidez das sombras projetadas pela luz noturna e edifícios.">
                    <span class="pm-lbl">Qualidade de Sombras</span>
                    <span class="pm-val" id="val-shadowQuality">Média (1024)</span>
                  </div>
                  <div class="pm-row pm-opt-row" data-cycle-key="anisotropy" data-preview="anisotropy" data-desc="Melhora a definição do asfalto, calçada e fachadas quando vistos em ângulos inclinados.">
                    <span class="pm-lbl">Filtragem de Texturas</span>
                    <span class="pm-val" id="val-anisotropy">4×</span>
                  </div>
                  <div class="pm-row pm-opt-row" data-cycle-key="aaMode" data-preview="aa" data-desc="Reduz o serrilhado nas arestas dos edifícios e veículos.">
                    <span class="pm-lbl">Suavização (AA)</span>
                    <span class="pm-val" id="val-aaMode">Suave</span>
                  </div>
                  <div class="pm-row pm-opt-row" data-cycle-key="waterReflect" data-preview="water" data-desc="Ajusta o brilho especular no Rio Tejo e o reflexo húmido no pavimento da cidade.">
                    <span class="pm-lbl">Reflexos &amp; Água</span>
                    <span class="pm-val" id="val-waterReflect">Média</span>
                  </div>
                  <div class="pm-row pm-opt-row" data-cycle-key="lightingQuality" data-preview="lighting" data-desc="Regula a intensidade da exposição noturna, iluminação ambiente e encandeamento dos candeeiros.">
                    <span class="pm-lbl">Iluminação &amp; Halos</span>
                    <span class="pm-val" id="val-lightingQuality">Média</span>
                  </div>
                  <div class="pm-row pm-opt-row" data-range-bar="gfx-lod" data-step="10" data-preview="lod" data-desc="Define a distância máxima de visão dos edifícios; a neblina noturna ajusta-se automaticamente para disfarçar o corte ao fundo.">
                    <span class="pm-lbl">Distância de Visão</span>
                    <div class="pm-val pm-bar-wrap">
                      <div class="pm-bar-track" data-bar-target="gfx-lod"><div class="pm-bar-fill" id="bar-gfx-lod" style="width:35%;"></div></div>
                      <span class="pm-bar-num" id="gfx-lod-val">165m</span>
                    </div>
                  </div>
                  <div class="pm-row pm-opt-row" data-range-bar="gfx-fov" data-step="2" data-preview="fov" data-desc="Ajusta a abertura angular da câmara em terceira pessoa e ao volante (50° a 105°).">
                    <span class="pm-lbl">Campo de Visão (FOV)</span>
                    <div class="pm-val pm-bar-wrap">
                      <div class="pm-bar-track" data-bar-target="gfx-fov"><div class="pm-bar-fill" id="bar-gfx-fov" style="width:18%;"></div></div>
                      <span class="pm-bar-num" id="gfx-fov-val">60°</span>
                    </div>
                  </div>
                  <div class="pm-row pm-opt-row" data-range-bar="gfx-traffic" data-step="0.1" data-preview="traffic" data-desc="Controla a quantidade de veículos autónomos em circulação na zona.">
                    <span class="pm-lbl">Densidade de Tráfego</span>
                    <div class="pm-val pm-bar-wrap">
                      <div class="pm-bar-track" data-bar-target="gfx-traffic"><div class="pm-bar-fill" id="bar-gfx-traffic" style="width:100%;"></div></div>
                      <span class="pm-bar-num" id="gfx-traffic-val">100%</span>
                    </div>
                  </div>
                  <div class="pm-row pm-opt-row" data-range-bar="gfx-npc-radius" data-step="5" data-preview="npcRadius" data-desc="Raio de atividade, frases feitas e simulação dos peões à volta da personagem.">
                    <span class="pm-lbl">Raio de NPCs</span>
                    <div class="pm-val pm-bar-wrap">
                      <div class="pm-bar-track" data-bar-target="gfx-npc-radius"><div class="pm-bar-fill" id="bar-gfx-npc-radius" style="width:22%;"></div></div>
                      <span class="pm-bar-num" id="gfx-npc-radius-val">38m</span>
                    </div>
                  </div>
                  <div class="pm-row pm-opt-row" data-checkbox-target="gfx-rain" data-preview="rain" data-desc="Ativa chuva noturna e brilho molhado no asfalto e na Pink Street.">
                    <span class="pm-lbl">Chuva Noturna</span>
                    <span class="pm-val" id="val-gfx-rain">Desligado</span>
                  </div>
                  <div class="pm-row pm-opt-row" data-cycle-key="fpsLimit" data-preview="fpsLimit" data-desc="Limita a taxa máxima de fotogramas por segundo (30 FPS poupa bateria; Ilimitado usa a taxa do monitor).">
                    <span class="pm-lbl">Limite de FPS</span>
                    <span class="pm-val" id="val-fpsLimit">Ilimitado</span>
                  </div>
                  <div class="pm-row pm-opt-row editor-only-row" data-checkbox-target="gfx-barriers" data-preview="barriers" data-desc="Mostra as linhas vermelhas de limite de colisão nos passeios e becos (Modo Editor).">
                    <span class="pm-lbl">Barreiras Visíveis</span>
                    <span class="pm-val" id="val-gfx-barriers">Ligado</span>
                  </div>
                  <div class="pm-row pm-opt-row" data-action="gfx-auto" data-preview="auto" data-desc="Deteta automaticamente o dispositivo (telemóvel ou computador) e aplica as definições ideais.">
                    <span class="pm-lbl">Configuração Automática</span>
                    <span class="pm-val">Aplicar</span>
                  </div>
                </div>

                <div class="pm-resource-row" id="gfx-resource-row">
                  <span class="pm-lbl">Uso de Recursos</span>
                  <span class="pm-val" id="gfx-resource-val">312 / 1024 MB</span>
                </div>
              </div>

              <div class="pm-desc-panel">
                <div class="pm-preview-box"><canvas id="gfx-preview-canvas" class="pm-preview-canvas" width="360" height="196"></canvas></div>
                <div class="pm-desc-kicker">Informação Visual</div>
                <div id="gfx-desc-title" class="pm-desc-title">Qualidade Geral</div>
                <div id="gfx-desc-text" class="pm-desc-text">Predefinição global de desempenho e fidelidade: Baixo (Telemóvel), Médio, Alto ou Ultra.</div>
                <div class="pm-compare-block" id="gfx-compare-block">
                  <div class="pm-compare-line"><span class="pm-compare-lbl">Antes / Depois</span><span id="gfx-compare-ba"></span></div>
                  <div class="pm-compare-line"><span class="pm-compare-lbl">Na Vida Real</span><span id="gfx-compare-rl"></span></div>
                </div>
              </div>
            </div>
          </div>

          <!-- TAB JOGO (MODO JOGADOR: RETOMAR / MENU EDITOR / SAIR · MODO EDITOR: FERRAMENTAS + MENU EDITOR) -->
          <div class="tab-pane" id="tab-jogo">
            <div class="pm-opt-desc-layout">
              <div class="pm-rows-list" id="jogo-menu-list">
                <div class="pm-row pm-nav-row selected" data-jogo-action="resume" data-desc="Fecha o menu de pausa e regressa imediatamente à tua sessão na Pink Street."><span class="pm-lbl">Retomar Jogo</span></div>
                <div class="pm-row pm-nav-row" data-jogo-action="open-editor-gate" data-desc="Abre a página do Menu Editor para introduzir o código de acesso ou sair do Modo Editor."><span class="pm-lbl">Menu Editor</span></div>
                <div class="pm-row pm-nav-row editor-only-row" data-jogo-panel="tp" data-desc="Teleporta o protagonista instantaneamente para qualquer zona ou interior da Pink Street."><span class="pm-lbl">Viagem Rápida (Mapa)</span></div>
                <div class="pm-row pm-nav-row editor-only-row" data-jogo-panel="missions" data-desc="Salta e inicia imediatamente qualquer missão principal (1, 2, 3) ou secundária (Mendigo, Casa N.º 31, Garagem)."><span class="pm-lbl">Viagem entre Missões</span></div>
                <div class="pm-row pm-nav-row editor-only-row" data-jogo-panel="editor" data-desc="Abre o editor 3D em tempo real para mover, pintar, criar ou pedir alterações ao cenário."><span class="pm-lbl">Editor 3D (Mini-Blender + IA)</span></div>
                <div class="pm-row pm-nav-row editor-only-row" data-jogo-action="sandbox" data-desc="Abre o sítio experimental separado para testar novas mecânicas e cenários isolados."><span class="pm-lbl">Sítio de Testes</span></div>
                <div class="pm-row pm-nav-row" data-jogo-action="exit" data-desc="Termina a sessão atual e regressa ao ecrã inicial de seleção de personagem."><span class="pm-lbl">Sair</span></div>
              </div>

              <div class="pm-col-right">
                <div id="jogo-player-desc" class="pm-desc-panel player-only-block">
                  <div class="pm-desc-kicker">Informação</div>
                  <div id="jogo-player-desc-title" class="pm-desc-title">Retomar Jogo</div>
                  <div id="jogo-player-desc-text" class="pm-desc-text">Fecha o menu de pausa e regressa imediatamente à tua sessão na Pink Street.</div>
                </div>

                <div class="editor-only-block">
                  <div id="jogo-desc-box" class="pm-desc-compact">
                    <div id="jogo-desc-title" class="pm-desc-compact-title">Viagem Rápida (Mapa)</div>
                    <div id="jogo-desc-text" class="pm-desc-compact-text">Teleporta o protagonista instantaneamente para qualquer zona ou interior da Pink Street.</div>
                  </div>
                  <div class="jogo-subpane active" id="jogo-pane-tp">
                  <div class="pm-subhead" style="margin-bottom:10px;">Teletransporte Imediato · Pink Street &amp; Interiores</div>
                  <div class="pm-tp-grid">
                    <button class="ui-btn" data-tp="casa">1.º Direito (Casa de Nero)</button>
                    <button class="ui-btn" data-tp="pink_street" style="border-color:#ec4899; color:#f9a8d4;">Pink Street</button>
                    <button class="ui-btn" data-tp="musicbox">Bar Music Box</button>
                    <button class="ui-btn" data-tp="pensao">Pensão Amor</button>
                    <button class="ui-btn" data-tp="elecuente">Discoteca Elocuente (2.º Piso VIP)</button>
                    <button class="ui-btn" data-tp="cctv" style="border-color:#ef4444; color:#fca5a5;">Sala de Vigilância (CCTV)</button>
                    <button class="ui-btn" data-tp="tasca">Tasca do Cais</button>
                    <button class="ui-btn" data-tp="parque" style="border-color:#3b82f6; color:#93c5fd;">Parque Estacionamento</button>
                    <button class="ui-btn" data-tp="garagem">Garagem Videoclip</button>
                    <button class="ui-btn" data-tp="cais">Passadiço / Rio Tejo</button>
                  </div>
                </div>

                <div class="jogo-subpane" id="jogo-pane-missions">
                  <div class="pm-subhead" style="margin-bottom:10px;">Iniciar Missão Principal ou Secundária</div>
                  <div class="pm-tp-grid">
                    <button class="ui-btn" data-mission-jump="m1" style="border-color:#ef4444; color:#fca5a5;">Missão 1 · Music Box</button>
                    <button class="ui-btn" data-mission-jump="m2" style="border-color:#ef4444; color:#fca5a5;">Missão 2 · Elocuente (VIP)</button>
                    <button class="ui-btn" data-mission-jump="m3" style="border-color:#ef4444; color:#fca5a5;">Missão 3 · Fuga do Porco</button>
                    <button class="ui-btn" data-mission-jump="sq_beggar" style="border-color:#38bdf8; color:#bae6fd;">Secundária · Mendigo (Pulseira VIP)</button>
                    <button class="ui-btn" data-mission-jump="sq_beggar_house" style="border-color:#38bdf8; color:#bae6fd;">Secundária · Casa do Mendigo (N.º 31)</button>
                    <button class="ui-btn" data-mission-jump="sq_garage" style="border-color:#38bdf8; color:#bae6fd;">Secundária · Garagem Videoclip</button>
                  </div>
                </div>

                <div class="jogo-subpane" id="jogo-pane-editor">
                  <div id="tab-editor" class="pm-editor-embedded">
                    <div class="ui-card">
                      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
                        <h3 style="margin:0;">Objeto Selecionado</h3>
                        <button id="pause-live-toggle-inline" class="ui-btn primary" type="button">Vista 3D Ao Vivo</button>
                      </div>
                      <p id="ed-selected-name" style="color:#ffa200; margin-bottom:8px;">Nenhum (ativa "Vista 3D Ao Vivo" e clica num objeto)</p>
                      <div class="ui-grid-3">
                        <div class="ui-field"><label>Pos X</label><input id="ed-pos-x" type="number" step="0.5" value="0"></div>
                        <div class="ui-field"><label>Pos Y</label><input id="ed-pos-y" type="number" step="0.5" value="0"></div>
                        <div class="ui-field"><label>Pos Z</label><input id="ed-pos-z" type="number" step="0.5" value="0"></div>
                        <div class="ui-field"><label>Escala X</label><input id="ed-scl-x" type="number" step="0.1" value="1"></div>
                        <div class="ui-field"><label>Escala Y</label><input id="ed-scl-y" type="number" step="0.1" value="1"></div>
                        <div class="ui-field"><label>Escala Z</label><input id="ed-scl-z" type="number" step="0.1" value="1"></div>
                      </div>
                      <div style="display:flex; gap:6px; align-items:center; margin-top:6px;">
                        <input id="ed-color" type="color" value="#ffa200" style="width:42px; height:30px; background:none; border:1px solid rgba(255,255,255,0.2);">
                        <button id="ed-apply-btn" class="ui-btn primary" disabled>Aplicar</button>
                        <button id="ed-undo-btn" class="ui-btn">Undo</button>
                        <button id="ed-delete-btn" class="ui-btn danger" disabled>Eliminar</button>
                      </div>
                    </div>

                    <div class="ui-card">
                      <h3>Criar Objeto à Frente da Câmara</h3>
                      <div style="display:flex; gap:6px; margin-bottom:8px;">
                        <select id="ed-spawn-kind">
                          <option value="candeeiro">Candeeiro de Sódio</option>
                          <option value="holofote">Holofote de Estúdio</option>
                          <option value="monza">Monza SL/E 84 (Clássico)</option>
                          <option value="taxi">Táxi Preto &amp; Verde Lisboa</option>
                          <option value="sedan">Sedan Urbano</option>
                          <option value="hatch">Hatchback Citadino</option>
                          <option value="compact">Compacto Europeu</option>
                          <option value="wagon">Carrinha Familiar</option>
                          <option value="suv">SUV Urbano</option>
                          <option value="pickup">Pickup de Carga</option>
                          <option value="police">Carro Polícia Lisboa</option>
                          <option value="mesa">Mesa de Esplanada</option>
                          <option value="arvore">Árvore da Avenida</option>
                          <option value="banco">Banco de Calçada</option>
                        </select>
                        <button id="ed-spawn-btn" class="ui-btn primary">Criar</button>
                      </div>
                      <div style="display:flex; flex-wrap:wrap; gap:6px;">
                        <button id="ed-save-btn" class="ui-btn">Guardar Local</button>
                        <button id="ed-export-btn" class="ui-btn">Exportar JSON</button>
                      </div>
                    </div>

                    <div class="ui-card">
                      <h3>Assistente IA (Local + Ollama)</h3>
                      <div id="ai-chat-log"></div>
                      <div style="display:flex; gap:6px; margin-bottom:6px;">
                        <input id="ai-prompt-input" type="text" placeholder="Ex: cria um táxi / pinta de rosa / filtro retro / vai para garagem">
                        <button id="ai-send-btn" class="ui-btn primary">Enviar</button>
                      </div>
                      <div style="display:flex; align-items:center; gap:8px; font-size:11px;">
                        <label style="display:flex; align-items:center; gap:5px; cursor:pointer;">
                          <input id="ai-use-ollama" type="checkbox"> Usar Ollama (127.0.0.1:11434)
                        </label>
                        <input id="ai-ollama-model" type="text" value="qwen2.5:7b" style="width:120px; padding:3px 6px;">
                      </div>
                    </div>
                  </div>
                </div>
                </div>
              </div>
            </div>
          </div>

          <!-- INPUTS SINCRONIZADOS OCULTOS (COMPATIBILIDADE SETTINGS & FILTROS) -->
          <div style="display:none;" aria-hidden="true">
            <input id="gfx-res" type="range" min="0.5" max="1.5" step="0.1" value="0.9">
            <input id="gfx-lod" type="range" min="80" max="320" step="10" value="165">
            <input id="gfx-npc-radius" type="range" min="20" max="100" step="5" value="38">
            <input id="gfx-fov" type="range" min="50" max="105" step="1" value="60">
            <input id="gfx-traffic" type="range" min="0.2" max="1.0" step="0.1" value="1.0">
            <input id="disp-bright" type="range" min="0.6" max="1.4" step="0.05" value="1.0">
            <input id="gfx-vol" type="range" min="0" max="1" step="0.05" value="0.72">
            <input id="aud-sfx" type="range" min="0" max="1" step="0.05" value="0.90">
            <input id="aud-music" type="range" min="0" max="1" step="0.05" value="0.85">
            <input id="ctrl-sens" type="range" min="0.4" max="2.0" step="0.1" value="1.0">
            <input id="ctrl-pad-sens" type="range" min="0.4" max="2.0" step="0.1" value="1.0">
            <input id="ctrl-pad-deadzone" type="range" min="0.05" max="0.40" step="0.05" value="0.15">
            <input id="ctrl-touch-sens" type="range" min="0.4" max="2.0" step="0.1" value="1.0">
            <input id="ctrl-touch-opacity" type="range" min="0.35" max="1.0" step="0.05" value="0.85">
            <input id="gfx-subs" type="checkbox" checked>
            <input id="gfx-shadows" type="checkbox" checked>
            <input id="gfx-rain" type="checkbox">
            <input id="gfx-fps" type="checkbox">
            <input id="gfx-barriers" type="checkbox" checked>
            <input id="flt-int" type="range" min="0" max="1" step="0.05" value="1">
            <input id="flt-con" type="range" min="0.7" max="1.6" step="0.02" value="1.14">
            <input id="flt-sat" type="range" min="0" max="1.8" step="0.02" value="1.18">
            <input id="flt-bri" type="range" min="0.7" max="1.35" step="0.02" value="1.02">
            <input id="flt-scn" type="range" min="0" max="0.6" step="0.02" value="0.14">
            <button id="pause-exit-game-btn" type="button"></button>
            <button id="btn-switch-story" type="button"></button>
          </div>
        </div>

        <div class="pause-footer">
          <div id="pause-footer-clock">NOITE · €50</div>
          <div id="pause-footer-hints" class="pause-hints">
            <span class="pm-hint"><kbd class="pm-key">←</kbd><kbd class="pm-key">→</kbd> MOVER</span>
            <span class="pm-hint"><kbd class="pm-key">ENTER</kbd> SELECIONAR</span>
            <span class="pm-hint"><kbd class="pm-key">ESC</kbd> VOLTAR</span>
          </div>
        </div>

        <!-- PÁGINA DEDICADA DO MENU EDITOR (ABERTA AO CLICAR EM "MENU EDITOR") -->
        <div id="editor-pin-page" role="dialog" aria-modal="true" aria-label="Menu Editor">
          <div class="pm-editor-gate-card">
            <div class="pm-editor-gate-title">Menu Editor</div>
            <div id="editor-gate-locked">
              <p class="pm-editor-gate-sub">Introduz o código para aceder ao Modo Editor.</p>
              <input id="editor-pin-input" type="password" inputmode="numeric" maxlength="8" autocomplete="off" placeholder="Código">
              <div id="editor-pin-error" class="pm-pin-error"></div>
              <div class="pm-editor-gate-actions">
                <button id="editor-pin-submit" class="ui-btn primary" type="button">Entrar</button>
                <button id="editor-pin-cancel" class="ui-btn" type="button">Sair</button>
              </div>
            </div>
            <div id="editor-gate-unlocked" style="display:none;">
              <p class="pm-editor-gate-sub">Modo Editor ativo.</p>
              <div class="pm-editor-gate-actions">
                <button id="editor-gate-exit-editor" class="ui-btn primary" type="button">Sair do Modo Editor</button>
                <button id="editor-gate-back" class="ui-btn" type="button">Voltar</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div id="shop-modal" role="dialog" aria-modal="true" aria-label="Balcão de Compras">
        <div class="shop-modal-card">
          <div class="shop-modal-head">
            <div id="shop-modal-title" class="shop-modal-title">Balcão</div>
            <div class="shop-modal-head-right">
              <span id="shop-modal-money" class="shop-modal-money">€50</span>
              <button id="shop-close-btn" class="shop-close-btn" type="button">Fechar [ESC]</button>
            </div>
          </div>
          <div id="shop-items-list" class="shop-items-list"></div>
          <div class="shop-modal-hint">Clica num artigo para comprar · [ESC] Fechar</div>
        </div>
      </div>

      <div id="keypad-modal" role="dialog" aria-modal="true" aria-label="Código da Porta">
        <div class="keypad-card" id="keypad-card">
          <div class="keypad-head">
            <span id="keypad-title">Porta N.º 31</span>
            <button id="keypad-close-btn" class="shop-close-btn" type="button">Fechar [ESC]</button>
          </div>
          <div id="keypad-hint" class="keypad-hint">Código do papel: ----</div>
          <div id="keypad-display" class="keypad-display">_ _ _ _</div>
          <div id="keypad-status" class="keypad-status"></div>
          <div class="keypad-grid" id="keypad-grid">
            <button type="button" data-kp="1">1</button><button type="button" data-kp="2">2</button><button type="button" data-kp="3">3</button>
            <button type="button" data-kp="4">4</button><button type="button" data-kp="5">5</button><button type="button" data-kp="6">6</button>
            <button type="button" data-kp="7">7</button><button type="button" data-kp="8">8</button><button type="button" data-kp="9">9</button>
            <button type="button" data-kp="clr" class="kp-fn">C</button><button type="button" data-kp="0">0</button><button type="button" data-kp="ok" class="kp-ok">OK</button>
          </div>
        </div>
      </div>

      <div id="qr-poster-modal" role="dialog" aria-modal="true" aria-label="Cartaz QR Instagram">
        <div class="qr-poster-card">
          <div class="qr-poster-head">
            <div>
              <div id="qr-poster-spot" class="qr-poster-spot">Cartaz na Rua</div>
              <div id="qr-poster-count" class="qr-poster-count">Cartazes: 1/8</div>
            </div>
            <button id="qr-close-btn" class="shop-close-btn" type="button">Fechar [ESC]</button>
          </div>
          <img id="qr-poster-img" class="qr-poster-img" alt="QR Code Instagram Ódio Puro no Meu Peito" />
          <div class="qr-poster-foot">
            <span id="qr-poster-handle">@odiopuronomeupeito</span>
            <a id="qr-poster-link" class="ui-btn primary" href="#" target="_blank" rel="noopener">Abrir Instagram</a>
          </div>
        </div>
      </div>

      <div id="stakeout-hud" aria-live="polite">
        <div id="stakeout-label" class="stakeout-label">A vigiar o Mendigo de carro...</div>
        <div class="stakeout-track"><div id="stakeout-fill" class="stakeout-fill"></div></div>
      </div>

      <div id="lightning-flash-overlay" aria-hidden="true"></div>

      <div id="videoclip-cut-overlay" role="dialog" aria-modal="true" aria-label="Corte para o Videoclip">
        <div class="videoclip-cut-card">
          <div class="videoclip-badge">🎬 CORTE PARA O VIDEOCLIP · EM PRODUÇÃO</div>
          <h2>«ÓDIO PURO NO MEU PEITO»</h2>
          <p>O grupo entra pela Mata Nordeste atrás do Manager (Cabeça de Porco) e as câmaras começam a gravar o arranque oficial do videoclip.</p>
          <div class="videoclip-stage-box">
            <span class="videoclip-rec">● REC · CENA FINAL / INÍCIO DO VIDEOCLIP (FICHEIRO DE VÍDEO A INTEGRAR)</span>
          </div>
          <button id="videoclip-continue-btn" class="ui-btn primary" type="button">Continuar em Modo Livre [ENTER]</button>
        </div>
      </div>

      <div id="loading-badge">A carregar modelos 3D reais (.glb) e Pink Street...</div>
      <div id="webgl-error-panel" role="alert">
        <div class="webgl-error-card">
          <h3>Motor 3D (WebGL) desativado ou ocupado no browser</h3>
          <p id="webgl-error-msg">O teu browser bloqueou o motor 3D WebGL (aceleração gráfica desligada ou limite de separadores 3D).</p>
          <p style="font-size:12px; color:rgba(255,255,255,0.74); line-height:1.5;">
            <strong>Como resolver em 10 segundos (Opera / Chrome / Edge):</strong><br>
            1. Abre <strong>Definições → Sistema</strong> (<code>opera://settings/system</code> ou <code>chrome://settings/system</code>)<br>
            2. Ativa <strong>«Usar aceleração gráfica quando disponível»</strong> e reinicia o browser.<br>
            3. Fecha separadores 3D extra (Sítio de Testes / LiDAR) e carrega em <strong>Tentar Novamente</strong>.
          </p>
          <div class="webgl-error-actions">
            <button class="ui-btn primary" onclick="window.location.reload()">Tentar Novamente</button>
            <a class="ui-btn" href="../index.html?menu=1" style="text-decoration:none;">Voltar ao Menu</a>
          </div>
        </div>
      </div>
    `;

    bindUIEvents();
    refreshBriefing(1);
  }

  function launchStory(id) {
    const startEl = document.getElementById("start-screen");
    if (startEl) {
      startEl.classList.add("hidden");
      startEl.style.display = "none";
    }
    document.getElementById("hud-layer")?.classList.add("visible");
    try {
      if (window.AudioEngine) {
        window.AudioEngine.ensureInit();
      }
    } catch (_) {}
    try {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      document.getElementById("game-canvas")?.focus();
    } catch (_) {}
    if (onStoryStart) onStoryStart(id);
  }

  function bindUIEvents() {
    // Painéis de história: hover destaca, clique em QUALQUER zona do painel ou no botão inicia logo!
    document.querySelectorAll(".story-panel").forEach(panel => {
      panel.addEventListener("mouseenter", () => {
        document.querySelectorAll(".story-panel").forEach(p => p.classList.remove("selected"));
        panel.classList.add("selected");
      });
      panel.addEventListener("click", () => {
        const id = panel.dataset.story;
        if (id) launchStory(id);
      });
    });

    document.querySelectorAll("[data-start-story]").forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        launchStory(btn.dataset.startStory);
      });
    });

    // Atalhos de teclado no Ecrã Inicial (Enter ou 1-4 iniciam logo o protagonista!)
    window.addEventListener("keydown", (e) => {
      const startEl = document.getElementById("start-screen");
      if (!startEl || startEl.classList.contains("hidden") || startEl.style.display === "none") return;
      if (e.code === "Enter") {
        const sel = startEl.querySelector(".story-panel.selected")?.dataset.story || "nero";
        launchStory(sel);
      } else if (["Digit1", "Digit2", "Digit3", "Digit4"].includes(e.code)) {
        const idx = Number(e.code.slice(-1)) - 1;
        const p = window.MissionsData?.PROTAGONISTS?.[idx];
        if (p) launchStory(p.id);
      }
    });

    // Tabs do menu de pausa
    document.querySelectorAll(".pause-tab").forEach(tab => {
      tab.addEventListener("click", () => {
        window.AudioEngine?.playUiClick?.();
        switchPauseTab(tab.dataset.tab);
      });
    });

    document.getElementById("pause-resume-btn")?.addEventListener("click", () => setPause(false));
    document.getElementById("pause-exit-game-btn")?.addEventListener("click", () => {
      window.location.href = "../index.html?menu=1";
    });
    const toggleLiveEditor = () => {
      liveEditorMode = !liveEditorMode;
      const modal = document.getElementById("pause-modal");
      modal?.classList.toggle("editor-live", liveEditorMode);
      const btnInline = document.getElementById("pause-live-toggle-inline");
      const btnTop = document.getElementById("pause-live-toggle");
      if (btnInline) btnInline.textContent = liveEditorMode ? "Ecrã Inteiro" : "Vista 3D Ao Vivo";
      if (btnTop) btnTop.textContent = liveEditorMode ? "Ecrã Inteiro" : "Vista 3D Ao Vivo";
    };
    document.getElementById("pause-live-toggle")?.addEventListener("click", toggleLiveEditor);
    document.getElementById("pause-live-toggle-inline")?.addEventListener("click", toggleLiveEditor);
    document.getElementById("btn-switch-story")?.addEventListener("click", () => {
      window.location.href = "../index.html?menu=1";
    });

    // Sub-navegação de Estatísticas
    document.querySelectorAll("#stats-cat-list [data-stat-cat]").forEach(row => {
      row.addEventListener("click", () => {
        window.AudioEngine?.playUiClick?.();
        selectStatsCategory(row.dataset.statCat);
      });
    });

    // Sub-navegação de Controlos
    document.querySelectorAll("#ctrl-cat-list [data-ctrl-cat]").forEach(row => {
      row.addEventListener("click", () => {
        window.AudioEngine?.playUiClick?.();
        selectControlCategory(row.dataset.ctrlCat);
      });
    });

    // Sub-navegação de Jogo (Retomar, Menu Editor, Teletransporte, Editor 3D, Sítio de Testes, Sair)
    document.querySelectorAll("#jogo-menu-list .pm-nav-row").forEach(row => {
      row.addEventListener("mouseenter", () => updateJogoDesc(row));
      row.addEventListener("click", () => {
        updateJogoDesc(row);
        window.AudioEngine?.playUiClick?.();
        const act = row.dataset.jogoAction;
        const pnl = row.dataset.jogoPanel;
        if (act === "resume") setPause(false);
        else if (act === "open-editor-gate") openEditorGate();
        else if (act === "sandbox") {
          if (!editorMode) return;
          window.location.href = "../sandbox/index.html";
        }
        else if (act === "exit") window.location.href = "../index.html?menu=1";
        else if (pnl) selectJogoPanel(pnl);
      });
    });

    // Página dedicada do Menu Editor (código 1234 ou sair)
    const tryUnlockEditor = () => {
      const inp = document.getElementById("editor-pin-input");
      const errEl = document.getElementById("editor-pin-error");
      if (!inp) return;
      const val = (inp.value || "").trim();
      if (val === EDITOR_PIN) {
        if (errEl) errEl.textContent = "";
        inp.value = "";
        setEditorMode(true);
        selectJogoPanel("tp");
        closeEditorGate();
        window.AudioEngine?.playToggle?.(true);
        showFeedback("Modo Editor ativo!", "ok", true);
      } else {
        window.AudioEngine?.playToggle?.(false);
        if (errEl) errEl.textContent = "Código incorreto. Tenta novamente.";
        inp.focus();
        inp.select?.();
      }
    };
    document.getElementById("editor-pin-submit")?.addEventListener("click", tryUnlockEditor);
    document.getElementById("editor-pin-cancel")?.addEventListener("click", () => {
      window.AudioEngine?.playUiClick?.();
      closeEditorGate();
    });
    document.getElementById("editor-gate-back")?.addEventListener("click", () => {
      window.AudioEngine?.playUiClick?.();
      closeEditorGate();
    });
    document.getElementById("editor-gate-exit-editor")?.addEventListener("click", () => {
      window.AudioEngine?.playToggle?.(false);
      setEditorMode(false);
      closeEditorGate();
      showFeedback("Regressaste a Modo Jogador", "info", true);
    });
    document.getElementById("editor-pin-input")?.addEventListener("keydown", (e) => {
      if (e.code === "Enter") {
        e.preventDefault();
        tryUnlockEditor();
      } else if (e.code === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closeEditorGate();
      } else {
        const errEl = document.getElementById("editor-pin-error");
        if (errEl) errEl.textContent = "";
      }
    });
    window.addEventListener("keydown", (e) => {
      const gate = document.getElementById("editor-pin-page");
      if (!gate || !gate.classList.contains("open")) return;
      if (e.code === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        closeEditorGate();
      }
    }, true);

    // Rhythm buttons
    document.getElementById("rhythm-close-btn")?.addEventListener("click", () => window.Rhythm5Lane.close(true));
    document.getElementById("rhythm-abort-btn")?.addEventListener("click", () => window.Rhythm5Lane.close(true));
    document.getElementById("rhythm-back-tracks-btn")?.addEventListener("click", () => {
      window.AudioEngine?.playUiClick?.();
      window.Rhythm5Lane.goToTrackStep();
    });
    document.querySelectorAll("#rhythm-setup .rhythm-diff-btn").forEach(btn => {
      btn.addEventListener("mouseenter", () => {
        const diff = btn.dataset.diff || "medio";
        if (window.Rhythm5Lane?.setDifficulty) window.Rhythm5Lane.setDifficulty(diff);
      });
      btn.addEventListener("click", () => {
        const diff = btn.dataset.diff || "medio";
        if (window.Rhythm5Lane?.setDifficulty) window.Rhythm5Lane.setDifficulty(diff);
        if (window.AudioEngine?.playUiClick) window.AudioEngine.playUiClick();
        if (window.Rhythm5Lane?.startShow) window.Rhythm5Lane.startShow();
      });
    });

    // Filtros
    document.querySelectorAll("[data-filter]").forEach(btn => {
      btn.addEventListener("click", () => {
        const p = window.FiltersSystem.selectPreset(btn.dataset.filter);
        syncFilterUI();
        if (p) {
          highlightFilterChip(p.id);
          showFeedback(`Filtro: ${p.name}`, "ok", true);
        }
      });
    });
    const bindRange = (id, key, labelId, mult = 1, suffix = "", decimals = 2) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("input", () => {
        window.FiltersSystem.updateParam(key, el.value);
        updateFlatBarVisual(id, el.value, Number(el.min || 0), Number(el.max || 1), labelId, mult, suffix, decimals);
      });
    };
    bindRange("flt-int", "intensity", "flt-int-val", 100, "%", 0);
    bindRange("flt-con", "contrast", "flt-con-val", 1, "", 2);
    bindRange("flt-sat", "saturate", "flt-sat-val", 1, "", 2);
    bindRange("flt-bri", "brightness", "flt-bri-val", 1, "", 2);
    bindRange("flt-scn", "scan", "flt-scn-val", 1, "", 2);

    // Gráficos, Áudio, Ecrã & Controlos (sincronizados via localStorage)
    const SETTINGS_KEY = "album_exp_settings_v1";
    const DEFAULT_GFX = {
      preset: "med", res: 0.9, lod: 165, npcRadius: 38, fov: 60, trafficDensity: 1.0,
      shadowQuality: "med", anisotropy: 4, aaMode: "smooth", waterReflect: "med",
      lightingQuality: "med", fogDensity: "auto", fpsLimit: 0,
      screenSize: "4x3", screenBrightness: 1.0,
      vol: 0.72, sfxVol: 0.90, musicVol: 0.85,
      subs: true, shadows: true, rain: false, showFps: false, showBarriers: true,
      showRadar: true, showHud: true, gpsRoute: true, crosshairMode: "complex",
      mouseSens: 1.0, invertY: false, invertX: false, pcLayout: "classic",
      padSens: 1.0, padDeadzone: 0.15, padInvertY: false, padLayout: "standard", padVibration: true,
      touchMode: "auto", touchSens: 1.0, touchSteer: "slide", touchScale: "normal", touchOpacity: 0.85,
      audioOutput: "stereo"
    };
    let savedGfx = { ...DEFAULT_GFX };
    try {
      const rawGfx = localStorage.getItem(SETTINGS_KEY);
      if (rawGfx) {
        const parsed = JSON.parse(rawGfx);
        if (parsed.preset === "med" && !parsed.perfV3) {
          parsed.shadows = true; parsed.shadowQuality = "med"; parsed.res = 0.9; parsed.lod = 165; parsed.npcRadius = 38; parsed.perfV3 = true;
        }
        if (!parsed.shadowQuality && parsed.shadows) parsed.shadowQuality = "med";
        if (parsed.fpsLimit === undefined && document.documentElement.classList.contains("mobile-adaptive")) {
          parsed.fpsLimit = 30;
        }
        savedGfx = { ...DEFAULT_GFX, ...parsed };
      } else if (document.documentElement.classList.contains("mobile-adaptive")) {
        savedGfx.fpsLimit = 30;
      }
      const legacyFps = localStorage.getItem("album_exp_show_fps");
      if (legacyFps !== null && (!rawGfx || JSON.parse(rawGfx).showFps === undefined)) {
        savedGfx.showFps = legacyFps === "1";
      }
    } catch (_) {}

    // Detetar automaticamente se o utilizador já abriu como Editor
    try {
      const edRaw = localStorage.getItem(EDITOR_SAVED_KEY);
      if (edRaw === "1") {
        editorMode = true;
      } else if (edRaw === "0") {
        editorMode = false;
      } else {
        const rawSave = localStorage.getItem("album_exp_save_v1");
        editorMode = !!(rawSave && JSON.parse(rawSave)?.editorMode);
      }
      savedAsEditor = editorMode;
    } catch (_) {
      savedAsEditor = false;
      editorMode = false;
    }

    window._pauseExtraState = {
      preset: savedGfx.preset,
      shadowQuality: savedGfx.shadowQuality || (savedGfx.shadows ? "med" : "off"),
      anisotropy: savedGfx.anisotropy || 4,
      aaMode: savedGfx.aaMode || "smooth",
      waterReflect: savedGfx.waterReflect || "med",
      lightingQuality: savedGfx.lightingQuality || "med",
      fogDensity: "auto",
      fpsLimit: Number(savedGfx.fpsLimit || 0),
      screenSize: savedGfx.screenSize || "4x3",
      showRadar: savedGfx.showRadar,
      showHud: savedGfx.showHud,
      gpsRoute: savedGfx.gpsRoute,
      crosshairMode: savedGfx.crosshairMode,
      invertY: savedGfx.invertY,
      invertX: savedGfx.invertX,
      pcLayout: savedGfx.pcLayout || "classic",
      padInvertY: !!savedGfx.padInvertY,
      padLayout: savedGfx.padLayout || "standard",
      padVibration: savedGfx.padVibration !== false,
      touchMode: savedGfx.touchMode || "auto",
      touchSteer: savedGfx.touchSteer || "slide",
      touchScale: savedGfx.touchScale || "normal",
      audioOutput: savedGfx.audioOutput || "stereo"
    };

    const setElVal = (id, v) => { const e = document.getElementById(id); if (e) e.value = v; };
    const setElChk = (id, v) => { const e = document.getElementById(id); if (e) e.checked = !!v; };
    setElVal("gfx-res", savedGfx.res);
    setElVal("gfx-lod", savedGfx.lod);
    setElVal("gfx-npc-radius", savedGfx.npcRadius);
    setElVal("gfx-fov", savedGfx.fov);
    setElVal("gfx-traffic", savedGfx.trafficDensity);
    setElVal("disp-bright", savedGfx.screenBrightness);
    setElVal("gfx-vol", savedGfx.vol);
    setElVal("aud-sfx", savedGfx.sfxVol);
    setElVal("aud-music", savedGfx.musicVol);
    setElVal("ctrl-sens", savedGfx.mouseSens);
    setElVal("ctrl-pad-sens", savedGfx.padSens);
    setElVal("ctrl-pad-deadzone", savedGfx.padDeadzone);
    setElVal("ctrl-touch-sens", savedGfx.touchSens);
    setElVal("ctrl-touch-opacity", savedGfx.touchOpacity);
    setElChk("gfx-subs", savedGfx.subs);
    setElChk("gfx-shadows", savedGfx.shadows || savedGfx.shadowQuality !== "off");
    setElChk("gfx-rain", savedGfx.rain);
    setElChk("gfx-barriers", savedGfx.showBarriers);
    setElChk("gfx-fps", savedGfx.showFps);

    const applyDisplayVisibility = () => {
      const st = window._pauseExtraState || {};
      const radarWrap = document.querySelector(".hud-radar-wrap");
      if (radarWrap) radarWrap.style.display = st.showRadar === false ? "none" : "";
      const topRight = document.querySelector(".hud-topright");
      const coordsEl = document.getElementById("hud-coords");
      const speedoEl = document.getElementById("hud-speedo");
      const hudVis = st.showHud !== false;
      if (topRight) topRight.style.display = hudVis ? "" : "none";
      if (coordsEl) coordsEl.style.display = hudVis ? "" : "none";
      if (speedoEl && !hudVis) speedoEl.style.display = "none";
      else if (speedoEl) speedoEl.style.display = "";
      const ch = document.getElementById("fight-crosshair");
      if (ch) {
        ch.classList.toggle("simple", st.crosshairMode === "simple");
        ch.classList.toggle("disabled", st.crosshairMode === "off");
      }
      const fpsEl = document.getElementById("hud-fps");
      const showFps = !!document.getElementById("gfx-fps")?.checked;
      if (fpsEl) fpsEl.classList.toggle("visible", showFps && hudVis);

      // Tamanho do ecrã e brilho no contentor principal (sem afetar modo tátil)
      const vp = document.getElementById("viewport-4x3");
      if (vp) {
        const prevMode = vp.dataset.vpMode || "4x3";
        const nextMode = st.screenSize || "4x3";
        vp.classList.remove("vp-mode-4x3", "vp-mode-16x9", "vp-mode-fill", "vp-mode-compact");
        vp.classList.add("vp-mode-" + nextMode);
        vp.dataset.vpMode = nextMode;
        const bright = parseFloat(document.getElementById("disp-bright")?.value || 1.0);
        vp.style.setProperty("--screen-brightness", String(Math.max(0.6, Math.min(1.4, bright))));
        if (prevMode !== nextMode) {
          requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
        }
      }
    };
    window._applyDisplayVisibility = applyDisplayVisibility;

    const applyGfxPreset = (p, notify = true) => {
      const map = {
        low:   { res: 0.7, lod: 120, npcRadius: 28, fov: 60, traffic: 0.4, shadowQuality: "off",  anisotropy: 1,  aaMode: "off",    waterReflect: "low",  lightingQuality: "low",  fogDensity: "auto", label: "Baixo" },
        med:   { res: 0.9, lod: 165, npcRadius: 38, fov: 60, traffic: 0.8, shadowQuality: "med",  anisotropy: 4,  aaMode: "smooth", waterReflect: "med",  lightingQuality: "med",  fogDensity: "auto", label: "Médio" },
        high:  { res: 1.0, lod: 230, npcRadius: 55, fov: 62, traffic: 1.0, shadowQuality: "med",  anisotropy: 8,  aaMode: "sharp",  waterReflect: "high", lightingQuality: "high", fogDensity: "auto", label: "Alto" },
        ultra: { res: 1.2, lod: 300, npcRadius: 80, fov: 64, traffic: 1.0, shadowQuality: "high", anisotropy: 16, aaMode: "sharp",  waterReflect: "high", lightingQuality: "high", fogDensity: "auto", label: "Ultra" }
      }[p];
      if (!map) return;
      const st = window._pauseExtraState;
      document.getElementById("gfx-res").value = map.res;
      document.getElementById("gfx-lod").value = map.lod;
      document.getElementById("gfx-npc-radius").value = map.npcRadius;
      document.getElementById("gfx-fov").value = map.fov;
      document.getElementById("gfx-traffic").value = map.traffic;
      document.getElementById("gfx-shadows").checked = map.shadowQuality !== "off";
      st.preset = p;
      st.shadowQuality = map.shadowQuality;
      st.anisotropy = map.anisotropy;
      st.aaMode = map.aaMode;
      st.waterReflect = map.waterReflect;
      st.lightingQuality = map.lightingQuality;
      st.fogDensity = "auto";
      emitGraphics(p);
      if (notify) showFeedback(`Gráficos: ${map.label}`, "ok", true);
    };
    window._applyGfxPreset = applyGfxPreset;

    ["gfx-res", "gfx-lod", "gfx-shadows"].forEach(id => {
      document.getElementById(id)?.addEventListener("input", () => {
        window._pauseExtraState.preset = "custom";
        if (id === "gfx-shadows") {
          window._pauseExtraState.shadowQuality = document.getElementById("gfx-shadows")?.checked ? "med" : "off";
        }
        emitGraphics("custom");
      });
      document.getElementById(id)?.addEventListener("change", () => {
        window._pauseExtraState.preset = "custom";
        if (id === "gfx-shadows") {
          window._pauseExtraState.shadowQuality = document.getElementById("gfx-shadows")?.checked ? "med" : "off";
        }
        emitGraphics("custom");
      });
    });
    ["gfx-npc-radius", "gfx-fov", "gfx-traffic", "disp-bright", "gfx-vol", "gfx-subs", "gfx-rain", "gfx-barriers", "gfx-fps", "aud-sfx", "aud-music", "ctrl-sens", "ctrl-pad-sens", "ctrl-pad-deadzone", "ctrl-touch-sens", "ctrl-touch-opacity"].forEach(id => {
      document.getElementById(id)?.addEventListener("input", () => emitGraphics());
      document.getElementById(id)?.addEventListener("change", () => emitGraphics());
    });
    document.addEventListener("fullscreenchange", () => syncExtraOptionLabels());
    window.addEventListener("gamepadconnected", (e) => {
      setGamepadActive(true, e?.gamepad?.id || "", gamepadMeta.layout, true);
    });
    window.addEventListener("gamepaddisconnected", () => {
      const stillPad = findActiveGamepad();
      setGamepadActive(!!stillPad, stillPad ? (stillPad.id || "") : "", gamepadMeta.layout, false);
    });
    // Deteção imediata no arranque (incluindo handoff do Menu Principal via sessionStorage)
    try {
      const initPad = findActiveGamepad();
      if (initPad) {
        setGamepadActive(true, initPad.id || "", gamepadMeta.layout, true);
      } else if (sessionStorage.getItem("album_exp_gamepad_active") === "1") {
        setGamepadActive(true, sessionStorage.getItem("album_exp_gamepad_id") || "xbox", gamepadMeta.layout, true);
      }
    } catch (_) {}

    const setRangeFromPointer = (track, clientX) => {
      const targetId = track.dataset.barTarget;
      const input = document.getElementById(targetId);
      if (!input) return;
      const rect = track.getBoundingClientRect();
      if (!rect.width) return;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const min = Number(input.min || 0);
      const max = Number(input.max || 1);
      const step = Number(input.step || 0.05);
      const raw = min + ratio * (max - min);
      const snapped = Math.max(min, Math.min(max, Math.round(raw / step) * step));
      input.value = String(Number(snapped.toFixed(4)));
      input.dispatchEvent(new Event("input", { bubbles: true }));
    };

    document.querySelectorAll("#pause-modal .pm-bar-track").forEach(track => {
      let barDragging = false;
      track.addEventListener("mousedown", (e) => {
        e.stopPropagation();
        barDragging = true;
        const row = track.closest(".pm-opt-row, .pm-filter-row");
        if (row) setActiveOptRow(row);
        setRangeFromPointer(track, e.clientX);
      });
      window.addEventListener("mousemove", (e) => {
        if (!barDragging) return;
        setRangeFromPointer(track, e.clientX);
      });
      window.addEventListener("mouseup", () => {
        if (barDragging) {
          barDragging = false;
          window.AudioEngine?.playUiClick?.();
        }
      });
    });

    document.querySelectorAll("#pause-modal .pm-opt-row, #pause-modal .pm-row[data-desc]").forEach(row => {
      row.addEventListener("mouseenter", () => {
        if (row.classList.contains("pm-opt-row")) setActiveOptRow(row);
        else updateTabDescForRow(row);
      });
      if (row.classList.contains("pm-opt-row")) {
        row.addEventListener("click", (e) => {
          if (e.target.closest(".pm-bar-track")) return;
          setActiveOptRow(row);
          triggerOptRow(row, 1);
        });
      }
    });
    document.querySelectorAll("#pause-modal .pm-filter-row").forEach(row => {
      row.addEventListener("mouseenter", () => setActiveOptRow(row));
    });

    applyDisplayVisibility();
    applyEditorModeUI(true);
    selectControlCategory(window.TouchControls?.isTouchDevice?.() ? "telefone" : "pc");
    emitGraphics(savedGfx.preset, false);
    syncExtraOptionLabels();

    // Upload MP3 e Parar Música
    document.getElementById("music-stop-btn")?.addEventListener("click", () => {
      if (window.AudioEngine) window.AudioEngine.stopMusic();
      renderPlaylistUI();
      syncExtraOptionLabels();
      showFeedback("Música parada", "info", true);
    });
    document.getElementById("music-upload-input")?.addEventListener("change", async (e) => {
      if (!e.target.files?.length || !window.AudioEngine) return;
      await window.AudioEngine.addLocalFiles(e.target.files);
      renderPlaylistUI();
    });

    bindPauseMapEvents();
    bindPauseKeyboardNav();
  }

  function updateFlatBarVisual(id, val, min, max, labelId, mult = 1, suffix = "", decimals = 0) {
    const pct = max > min ? Math.max(0, Math.min(100, ((Number(val) - min) / (max - min)) * 100)) : 0;
    const fill = document.getElementById("bar-" + id);
    if (fill) fill.style.width = `${pct.toFixed(1)}%`;
    if (labelId) {
      const lbl = document.getElementById(labelId);
      if (lbl) {
        const n = Number(val) * mult;
        lbl.textContent = (decimals > 0 ? n.toFixed(decimals) : String(Math.round(n))) + suffix;
      }
    }
  }

  let previewRafId = null;

  function collectPreviewCfg() {
    const st = window._pauseExtraState || {};
    return {
      preset: st.preset || "med",
      res: parseFloat(document.getElementById("gfx-res")?.value || 0.9),
      shadowQuality: st.shadowQuality || "off",
      anisotropy: Number(st.anisotropy || 4),
      aaMode: st.aaMode || "smooth",
      waterReflect: st.waterReflect || "med",
      lightingQuality: st.lightingQuality || "med",
      lod: parseFloat(document.getElementById("gfx-lod")?.value || 165),
      fogDensity: "auto",
      fov: parseFloat(document.getElementById("gfx-fov")?.value || 60),
      trafficDensity: parseFloat(document.getElementById("gfx-traffic")?.value || 1.0),
      npcRadius: parseFloat(document.getElementById("gfx-npc-radius")?.value || 38),
      rain: !!document.getElementById("gfx-rain")?.checked,
      fpsLimit: Number(st.fpsLimit || 0),
      showBarriers: !!document.getElementById("gfx-barriers")?.checked,
      screenSize: st.screenSize || "4x3",
      fullscreen: !!document.fullscreenElement,
      screenBrightness: parseFloat(document.getElementById("disp-bright")?.value || 1.0),
      subs: !!document.getElementById("gfx-subs")?.checked,
      showRadar: st.showRadar !== false,
      showHud: st.showHud !== false,
      crosshairMode: st.crosshairMode || "complex",
      gpsRoute: st.gpsRoute !== false,
      showFps: !!document.getElementById("gfx-fps")?.checked
    };
  }

  function stopPreviewLoop() {
    if (previewRafId) {
      cancelAnimationFrame(previewRafId);
      previewRafId = null;
    }
  }

  function refreshActivePreview(forceAnimatedTick = false) {
    if (!window.SettingsPreview) return;
    if (!pauseOpen || (activePauseTab !== "graficos" && activePauseTab !== "ecra")) {
      stopPreviewLoop();
      return;
    }
    const isGfx = activePauseTab === "graficos";
    const pane = document.getElementById(isGfx ? "tab-graficos" : "tab-ecra");
    const row = pane?.querySelector(".pm-opt-row.selected[data-preview]") || pane?.querySelector(".pm-opt-row[data-preview]");
    const key = row?.dataset?.preview || (isGfx ? "preset" : "screenSize");
    const cfg = collectPreviewCfg();
    const canvas = document.getElementById(isGfx ? "gfx-preview-canvas" : "ecra-preview-canvas");
    const info = window.SettingsPreview.render(canvas, key, cfg, performance.now() * 0.001);
    const baEl = document.getElementById(isGfx ? "gfx-compare-ba" : "ecra-compare-ba");
    const rlEl = document.getElementById(isGfx ? "gfx-compare-rl" : "ecra-compare-rl");
    if (baEl && info) baEl.textContent = info.beforeAfter || "";
    if (rlEl && info) rlEl.textContent = info.realLife || "";

    if (window.SettingsPreview.isAnimated?.(key)) {
      if (!previewRafId && !forceAnimatedTick) {
        const tick = () => {
          previewRafId = null;
          if (!pauseOpen || (activePauseTab !== "graficos" && activePauseTab !== "ecra")) return;
          const curPane = document.getElementById(activePauseTab === "graficos" ? "tab-graficos" : "tab-ecra");
          const curRow = curPane?.querySelector(".pm-opt-row.selected[data-preview]");
          const curKey = curRow?.dataset?.preview;
          if (!window.SettingsPreview?.isAnimated?.(curKey)) return;
          const curCanvas = document.getElementById(activePauseTab === "graficos" ? "gfx-preview-canvas" : "ecra-preview-canvas");
          window.SettingsPreview.render(curCanvas, curKey, collectPreviewCfg(), performance.now() * 0.001);
          previewRafId = requestAnimationFrame(tick);
        };
        previewRafId = requestAnimationFrame(tick);
      }
    } else {
      stopPreviewLoop();
    }
  }

  function updateTabDescForRow(row) {
    if (!row || !row.dataset.desc) return;
    const rawLbl = row.querySelector(".pm-lbl")?.textContent?.trim() || "Informação";
    const desc = row.dataset.desc;
    const setPair = (titleId, textId) => {
      const tEl = document.getElementById(titleId);
      const dEl = document.getElementById(textId);
      if (tEl) tEl.textContent = rawLbl;
      if (dEl) dEl.textContent = desc;
    };
    if (row.closest("#tab-graficos")) setPair("gfx-desc-title", "gfx-desc-text");
    if (row.closest("#tab-ecra")) {
      setPair("ecra-desc-title", "ecra-desc-text");
      setPair("ecra-editor-desc-title", "ecra-editor-desc-text");
    }
    if (row.closest("#tab-audio")) setPair("audio-desc-title", "audio-desc-text");
    if (row.closest("#tab-controlos")) setPair("ctrl-desc-title", "ctrl-desc-text");
  }

  function updateJogoDesc(row) {
    if (!row) return;
    const title = (row.querySelector(".pm-lbl")?.textContent || "Jogo").split(":")[0].trim();
    const desc = row.dataset.desc || "";
    const tEl = document.getElementById("jogo-desc-title");
    const dEl = document.getElementById("jogo-desc-text");
    if (tEl) tEl.textContent = title;
    if (dEl && desc) dEl.textContent = desc;
    const ptEl = document.getElementById("jogo-player-desc-title");
    const pdEl = document.getElementById("jogo-player-desc-text");
    if (ptEl) ptEl.textContent = title;
    if (pdEl && desc) pdEl.textContent = desc;
  }

  function openEditorGate() {
    const page = document.getElementById("editor-pin-page");
    if (!page) return;
    const locked = document.getElementById("editor-gate-locked");
    const unlocked = document.getElementById("editor-gate-unlocked");
    const inp = document.getElementById("editor-pin-input");
    const errEl = document.getElementById("editor-pin-error");
    if (locked) locked.style.display = editorMode ? "none" : "block";
    if (unlocked) unlocked.style.display = editorMode ? "block" : "none";
    if (errEl) errEl.textContent = "";
    if (inp) inp.value = "";
    page.classList.add("open");
    if (!editorMode) {
      setTimeout(() => document.getElementById("editor-pin-input")?.focus(), 40);
    }
  }

  function closeEditorGate() {
    const page = document.getElementById("editor-pin-page");
    if (page) page.classList.remove("open");
    const inp = document.getElementById("editor-pin-input");
    const errEl = document.getElementById("editor-pin-error");
    if (inp) inp.value = "";
    if (errEl) errEl.textContent = "";
  }

  function setActiveOptRow(row) {
    if (!row) return;
    const container = row.closest(".pm-rows-list, .pm-filter-sliders");
    if (container) {
      container.querySelectorAll(".pm-opt-row, .pm-filter-row").forEach(r => r.classList.remove("selected"));
    }
    row.classList.add("selected");
    updateTabDescForRow(row);
    if (row.dataset.preview) refreshActivePreview();
  }

  function applyEditorModeUI(silent = true) {
    const modal = document.getElementById("pause-modal");
    if (modal) modal.classList.toggle("is-editor-mode", !!editorMode);
    if (!editorMode && liveEditorMode) {
      liveEditorMode = false;
      modal?.classList.remove("editor-live");
    }
    if (editorMode && (activeJogoPanel !== "tp" && activeJogoPanel !== "editor")) {
      selectJogoPanel("tp");
    }

    refreshBriefing(activeMissionId);
    if (pauseOpen && activePauseTab === "estatisticas") renderStatsPanel();
    if (!silent) emitGraphics(null, false);
  }

  function setEditorMode(enabled, opts = {}) {
    const next = !!enabled;
    editorMode = next;
    savedAsEditor = next;
    try {
      localStorage.setItem(EDITOR_SAVED_KEY, editorMode ? "1" : "0");
    } catch (_) {}
    applyEditorModeUI(!!opts.silent);
    if (!opts.skipSaveCallback && onEditorSaveCallback) {
      try { onEditorSaveCallback(editorMode, savedAsEditor); } catch (_) {}
    }
  }

  function selectStatsCategory(cat) {
    activeStatCat = cat || "geral";
    document.querySelectorAll("#stats-cat-list [data-stat-cat]").forEach(r => {
      r.classList.toggle("selected", r.dataset.statCat === activeStatCat);
    });
    renderStatsPanel();
  }

  function selectControlCategory(cat) {
    const valid = ["pc", "comando", "telefone"];
    activeControlCat = valid.includes(cat) ? cat : "pc";
    document.querySelectorAll("#ctrl-cat-list [data-ctrl-cat]").forEach(r => {
      r.classList.toggle("selected", r.dataset.ctrlCat === activeControlCat);
    });
    document.querySelectorAll("#tab-controlos .ctrl-subpane").forEach(p => {
      p.classList.toggle("active", p.id === "ctrl-pane-" + activeControlCat);
    });
    const hints = {
      pc: "Configuração clássica para computador com rato livre e teclado.",
      comando: "Mapeamento completo para comandos USB ou Bluetooth com zona morta e vibração.",
      telefone: "Controlos táteis no ecrã para telemóvel ou tablet (a pé, condução e ritmo)."
    };
    const hintEl = document.getElementById("ctrl-cat-hint");
    if (hintEl) hintEl.textContent = hints[activeControlCat] || hints.pc;
    const activePane = document.getElementById("ctrl-pane-" + activeControlCat);
    const firstOpt = activePane?.querySelector(".pm-opt-row");
    if (firstOpt) setActiveOptRow(firstOpt);
    if (activeControlCat === "comando") updateGamepadStatus();
  }

  function renderControlKeymaps() {
    const st = window._pauseExtraState || {};
    const pcList = document.getElementById("pc-keymap-list");
    if (pcList) {
      const arrows = st.pcLayout === "arrows";
      const rows = [
        ["Mover / Conduzir", arrows ? "Setas ↑ ↓ ← →" : "W A S D"],
        ["Correr / Sprint", arrows ? "Shift Dir. / Shift" : "Shift"],
        ["Saltar / Travão de Mão", "Espaço"],
        ["Agachar / Furtivo", arrows ? "Ctrl Dir. / C" : "C"],
        ["Entrar / Sair do Veículo", "F"],
        ["Interagir / Portas / Lojas", arrows ? "Enter / E" : "E"],
        ["Combate / Soco", "Clique Esq."],
        ["Câmara Livre", "Rato"],
        ["Buzina / Rádio no Carro", "H / R"],
        ["Pistas de Ritmo (5 Faixas)", "F · G · H · J · K"],
        ["Menu de Pausa / Mapa", "Esc ou P"],
        ["Editor 3D Ao Vivo", "F10", true]
      ];
      pcList.innerHTML = rows.map(([k, v, ed]) =>
        `<div class="pm-kv-row${ed ? " editor-only-row" : ""}"><span class="pm-lbl">${k}</span><span class="pm-val">${v}</span></div>`
      ).join("");
    }
    const padList = document.getElementById("pad-keymap-list");
    if (padList) {
      const southpaw = st.padLayout === "southpaw";
      const alt = st.padLayout === "alt";
      const rows = [
        ["Mover / Direção", southpaw ? "Analógico Dir." : "Analógico Esq."],
        ["Rodar Câmara", southpaw ? "Analógico Esq." : "Analógico Dir."],
        ["Acelerar / Sprint", alt ? "Ombro Dir." : "Gatilho Dir."],
        ["Travar / Marcha-Atrás", alt ? "Ombro Esq." : "Gatilho Esq."],
        ["Saltar / Travão de Mão", alt ? "Botão Direito" : "Botão Inferior"],
        ["Agachar / Furtivo", alt ? "Botão Inferior" : "Botão Direito"],
        ["Entrar / Sair do Veículo", alt ? "Botão Esquerdo" : "Botão Superior"],
        ["Interagir / Portas", alt ? "Botão Superior" : "Botão Esquerdo"],
        ["Combate / Buzina", alt ? "Gatilho Dir." : "Ombro Dir."],
        ["Mudar Rádio", alt ? "Gatilho Esq." : "Ombro Esq."],
        ["Pistas de Ritmo", "Ombro Esq. · Gat. Esq. · Bot. Inf. · Gat. Dir. · Ombro Dir."],
        ["Menu de Pausa", "Botão Pausa"]
      ];
      padList.innerHTML = rows.map(([k, v]) =>
        `<div class="pm-kv-row"><span class="pm-lbl">${k}</span><span class="pm-val">${v}</span></div>`
      ).join("");
    }
  }

  function selectJogoPanel(panel) {
    if (!editorMode) return;
    activeJogoPanel = (panel === "editor" || panel === "missions") ? panel : "tp";
    document.querySelectorAll("#jogo-menu-list .pm-nav-row").forEach(r => {
      r.classList.toggle("selected", r.dataset.jogoPanel === activeJogoPanel);
    });
    document.querySelectorAll("#tab-jogo .jogo-subpane").forEach(p => {
      p.classList.toggle("active", p.id === "jogo-pane-" + activeJogoPanel);
    });
  }

  function updateGamepadStatus() {
    const el = document.getElementById("ctrl-gamepad-status");
    if (!el) return;
    try {
      const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : [];
      el.textContent = pads.length ? `Ligado (${pads[0].id.slice(0, 32)})` : "Nenhum comando detetado — liga USB ou Bluetooth";
    } catch (_) {
      el.textContent = "Nenhum comando detetado — liga USB ou Bluetooth";
    }
  }

  function syncExtraOptionLabels() {
    const st = window._pauseExtraState || {};
    const setTxt = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
    const presetNames = { low: "Baixo (Telemóvel)", med: "Médio", high: "Alto", ultra: "Ultra", custom: "Personalizado" };
    setTxt("val-gfx-preset", presetNames[st.preset] || "Médio");
    const shNames = { off: "Desligado", low: "Baixa (512)", med: "Média (1024)", high: "Alta (2048)" };
    setTxt("val-shadowQuality", shNames[st.shadowQuality || "off"] || "Desligado");
    setTxt("val-anisotropy", `${st.anisotropy || 4}×`);
    const aaNames = { off: "Desligado", smooth: "Suave", sharp: "Nítido" };
    setTxt("val-aaMode", aaNames[st.aaMode || "smooth"] || "Suave");
    const lvlNames = { low: "Baixa", med: "Média", high: "Alta" };
    setTxt("val-waterReflect", lvlNames[st.waterReflect || "med"] || "Média");
    setTxt("val-lightingQuality", lvlNames[st.lightingQuality || "med"] || "Média");
    const fpsLim = Number(st.fpsLimit || 0);
    setTxt("val-fpsLimit", fpsLim === 30 ? "30 FPS" : (fpsLim === 60 ? "60 FPS" : "Ilimitado"));

    const sizeNames = { "4x3": "4:3 Clássico", "16x9": "16:9 Panorâmico", "fill": "Ecrã Inteiro", "compact": "Compacto (85%)" };
    setTxt("val-screenSize", sizeNames[st.screenSize || "4x3"] || "4:3 Clássico");
    setTxt("val-fullscreen", document.fullscreenElement ? "Ligado" : "Desligado");

    setTxt("val-gfx-subs", document.getElementById("gfx-subs")?.checked ? "Ligado" : "Desligado");
    setTxt("val-gfx-rain", document.getElementById("gfx-rain")?.checked ? "Ligado" : "Desligado");
    setTxt("val-gfx-barriers", document.getElementById("gfx-barriers")?.checked ? "Ligado" : "Desligado");
    setTxt("val-gfx-fps", document.getElementById("gfx-fps")?.checked ? "Ligado" : "Desligado");
    setTxt("val-showRadar", st.showRadar === false ? "Desligado" : "Ligado");
    setTxt("val-showHud", st.showHud === false ? "Desligado" : "Ligado");
    setTxt("val-gpsRoute", st.gpsRoute === false ? "Desligado" : "Ligado");
    setTxt("val-invertY", st.invertY ? "Ligado" : "Desligado");
    setTxt("val-invertX", st.invertX ? "Ligado" : "Desligado");
    const pcLayoutNames = { classic: "Clássico (WASD)", arrows: "Setas + Teclado Num." };
    setTxt("val-pcLayout", pcLayoutNames[st.pcLayout || "classic"] || "Clássico (WASD)");
    setTxt("val-padInvertY", st.padInvertY ? "Ligado" : "Desligado");
    const padLayoutNames = { standard: "Padrão", alt: "Alternativo", southpaw: "Canhoto" };
    setTxt("val-padLayout", padLayoutNames[st.padLayout || "standard"] || "Padrão");
    setTxt("val-padVibration", st.padVibration !== false ? "Ligado" : "Desligado");
    const chNames = { complex: "Complexa", simple: "Simples", off: "Desligada" };
    setTxt("val-crosshairMode", chNames[st.crosshairMode] || "Complexa");
    const touchNames = { auto: "Automático", on: "Sempre Ligado", off: "Desligado" };
    setTxt("val-touchMode", touchNames[st.touchMode || "auto"] || "Automático");
    const touchSteerNames = { slide: "Deslizar", buttons: "Setas", inverted: "Invertido" };
    setTxt("val-touchSteer", touchSteerNames[st.touchSteer || "slide"] || "Deslizar");
    const touchScaleNames = { compact: "Compacto", normal: "Normal", large: "Grande" };
    setTxt("val-touchScale", touchScaleNames[st.touchScale || "normal"] || "Normal");
    renderControlKeymaps();
    setTxt("val-audioOutput", st.audioOutput === "mono" ? "Mono" : "Estéreo");

    const track = window.AudioEngine?.getCurrentTrack?.();
    const playing = window.AudioEngine?.isPlaying?.();
    setTxt("aud-now-playing", playing && track ? `A tocar: ${track.title}` : "Silencioso");
  }

  function triggerOptRow(row, dir = 1) {
    if (!row) return;
    const st = window._pauseExtraState || (window._pauseExtraState = {});

    if (row.dataset.rangeBar) {
      const id = row.dataset.rangeBar;
      const input = document.getElementById(id);
      if (input) {
        const min = Number(input.min || 0);
        const max = Number(input.max || 1);
        const step = Number(row.dataset.step || input.step || 0.05);
        const next = Math.max(min, Math.min(max, Number(input.value) + dir * step));
        input.value = String(Number(next.toFixed(4)));
        input.dispatchEvent(new Event("input", { bubbles: true }));
        window.AudioEngine?.playUiClick?.();
      }
      return;
    }

    if (row.dataset.checkboxTarget) {
      const cb = document.getElementById(row.dataset.checkboxTarget);
      if (cb) {
        cb.checked = !cb.checked;
        if (row.dataset.checkboxTarget === "gfx-shadows") st.preset = "custom";
        cb.dispatchEvent(new Event("change", { bubbles: true }));
        window.AudioEngine?.playToggle?.(cb.checked);
        window._applyDisplayVisibility?.();
        syncExtraOptionLabels();
      }
      return;
    }

    if (row.dataset.toggleKey) {
      const k = row.dataset.toggleKey;
      st[k] = !st[k];
      if (st[k] === undefined) st[k] = true;
      window.AudioEngine?.playToggle?.(!!st[k]);
      window._applyDisplayVisibility?.();
      emitGraphics();
      if (k === "gpsRoute" && activePauseTab === "mapa") renderPauseMap();
      return;
    }

    if (row.dataset.cycleKey) {
      const k = row.dataset.cycleKey;
      const cycleArr = (arr, cur) => {
        const idx = arr.indexOf(cur);
        return arr[((idx === -1 ? 0 : idx) + (dir >= 0 ? 1 : -1) + arr.length) % arr.length];
      };
      if (k === "presetCycle") {
        const order = ["low", "med", "high", "ultra"];
        window._applyGfxPreset?.(cycleArr(order, st.preset || "med"), true);
        return;
      } else if (k === "shadowQuality") {
        st.shadowQuality = cycleArr(["off", "low", "med", "high"], st.shadowQuality || "off");
        const shCb = document.getElementById("gfx-shadows");
        if (shCb) shCb.checked = st.shadowQuality !== "off";
        st.preset = "custom";
        emitGraphics("custom");
      } else if (k === "anisotropy") {
        st.anisotropy = cycleArr([1, 4, 8, 16], Number(st.anisotropy || 4));
        st.preset = "custom";
        emitGraphics("custom");
      } else if (k === "aaMode") {
        st.aaMode = cycleArr(["off", "smooth", "sharp"], st.aaMode || "smooth");
        st.preset = "custom";
        emitGraphics("custom");
      } else if (k === "waterReflect") {
        st.waterReflect = cycleArr(["low", "med", "high"], st.waterReflect || "med");
        st.preset = "custom";
        emitGraphics("custom");
      } else if (k === "lightingQuality") {
        st.lightingQuality = cycleArr(["low", "med", "high"], st.lightingQuality || "med");
        st.preset = "custom";
        emitGraphics("custom");
      } else if (k === "fpsLimit") {
        st.fpsLimit = cycleArr([30, 60, 0], Number(st.fpsLimit || 0));
        emitGraphics();
      } else if (k === "screenSize") {
        st.screenSize = cycleArr(["4x3", "16x9", "fill", "compact"], st.screenSize || "4x3");
        window._applyDisplayVisibility?.();
        emitGraphics();
      } else if (k === "crosshairMode") {
        st.crosshairMode = cycleArr(["complex", "simple", "off"], st.crosshairMode || "complex");
        window._applyDisplayVisibility?.();
        emitGraphics();
      } else if (k === "touchMode") {
        st.touchMode = cycleArr(["auto", "on", "off"], st.touchMode || "auto");
        emitGraphics();
      } else if (k === "pcLayout") {
        st.pcLayout = cycleArr(["classic", "arrows"], st.pcLayout || "classic");
        emitGraphics();
      } else if (k === "padLayout") {
        st.padLayout = cycleArr(["standard", "alt", "southpaw"], st.padLayout || "standard");
        emitGraphics();
      } else if (k === "touchSteer") {
        st.touchSteer = cycleArr(["slide", "buttons", "inverted"], st.touchSteer || "slide");
        emitGraphics();
      } else if (k === "touchScale") {
        st.touchScale = cycleArr(["compact", "normal", "large"], st.touchScale || "normal");
        emitGraphics();
      } else if (k === "audioOutput") {
        st.audioOutput = st.audioOutput === "mono" ? "stereo" : "mono";
        emitGraphics();
      }
      window.AudioEngine?.playUiClick?.();
      syncExtraOptionLabels();
      return;
    }

    if (row.dataset.action) {
      const act = row.dataset.action;
      if (act === "stop-music") {
        window.AudioEngine?.stopMusic?.();
        renderPlaylistUI();
        syncExtraOptionLabels();
        showFeedback("Música parada", "info", true);
      } else if (act === "toggle-fullscreen") {
        try {
          if (document.fullscreenElement) {
            document.exitFullscreen?.().catch?.(() => {});
          } else {
            document.documentElement.requestFullscreen?.().catch?.(() => {});
          }
          window.AudioEngine?.playUiClick?.();
          setTimeout(() => syncExtraOptionLabels(), 120);
        } catch (_) {}
      } else if (act === "reset-display") {
        st.screenSize = "4x3";
        st.showRadar = true;
        st.showHud = true;
        st.gpsRoute = true;
        st.crosshairMode = "complex";
        const brightEl = document.getElementById("disp-bright");
        const subs = document.getElementById("gfx-subs");
        const fps = document.getElementById("gfx-fps");
        if (brightEl) brightEl.value = "1.0";
        if (subs) subs.checked = true;
        if (fps) fps.checked = false;
        if (editorMode) {
          window.FiltersSystem?.selectPreset?.("noite_sodio_quente");
          syncFilterUI();
        }
        window._applyDisplayVisibility?.();
        emitGraphics();
        showFeedback("Definições de ecrã repostas para o padrão", "ok", true);
      } else if (act === "gfx-auto") {
        const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "") || window.innerWidth < 760;
        window._applyGfxPreset?.(isMobile ? "low" : "med", true);
      }
    }
  }

  function emitGraphics(presetOverride = null, persist = true) {
    const res = parseFloat(document.getElementById("gfx-res")?.value || 0.9);
    const lod = parseFloat(document.getElementById("gfx-lod")?.value || 165);
    const npcRadius = parseFloat(document.getElementById("gfx-npc-radius")?.value || 38);
    const fov = parseFloat(document.getElementById("gfx-fov")?.value || 60);
    const trafficDensity = parseFloat(document.getElementById("gfx-traffic")?.value || 1.0);
    const screenBrightness = parseFloat(document.getElementById("disp-bright")?.value || 1.0);
    const vol = parseFloat(document.getElementById("gfx-vol")?.value || 0.72);
    const sfxVol = parseFloat(document.getElementById("aud-sfx")?.value || 0.90);
    const musicVol = parseFloat(document.getElementById("aud-music")?.value || 0.85);
    const mouseSens = parseFloat(document.getElementById("ctrl-sens")?.value || 1.0);
    const padSens = parseFloat(document.getElementById("ctrl-pad-sens")?.value || 1.0);
    const padDeadzone = parseFloat(document.getElementById("ctrl-pad-deadzone")?.value || 0.15);
    const touchSens = parseFloat(document.getElementById("ctrl-touch-sens")?.value || 1.0);
    const touchOpacity = parseFloat(document.getElementById("ctrl-touch-opacity")?.value || 0.85);
    const subs = !!document.getElementById("gfx-subs")?.checked;
    const st = window._pauseExtraState || {};
    const shadowQuality = st.shadowQuality || (document.getElementById("gfx-shadows")?.checked ? "med" : "off");
    const shadows = shadowQuality !== "off";
    const rain = !!document.getElementById("gfx-rain")?.checked;
    const showFps = !!document.getElementById("gfx-fps")?.checked;
    const rawBarriers = document.getElementById("gfx-barriers") ? !!document.getElementById("gfx-barriers").checked : true;
    const showBarriers = editorMode ? rawBarriers : false;

    updateFlatBarVisual("gfx-res", res, 0.5, 1.5, "gfx-res-val", 100, "%", 0);
    updateFlatBarVisual("gfx-lod", lod, 80, 320, "gfx-lod-val", 1, "m", 0);
    updateFlatBarVisual("gfx-npc-radius", npcRadius, 20, 100, "gfx-npc-radius-val", 1, "m", 0);
    updateFlatBarVisual("gfx-fov", fov, 50, 105, "gfx-fov-val", 1, "°", 0);
    updateFlatBarVisual("gfx-traffic", trafficDensity, 0.2, 1.0, "gfx-traffic-val", 100, "%", 0);
    updateFlatBarVisual("disp-bright", screenBrightness, 0.6, 1.4, "disp-bright-val", 100, "%", 0);
    updateFlatBarVisual("gfx-vol", vol, 0, 1, "gfx-vol-val", 100, "%", 0);
    updateFlatBarVisual("aud-sfx", sfxVol, 0, 1, "aud-sfx-val", 100, "%", 0);
    updateFlatBarVisual("aud-music", musicVol, 0, 1, "aud-music-val", 100, "%", 0);
    updateFlatBarVisual("ctrl-sens", mouseSens, 0.4, 2.0, "ctrl-sens-val", 100, "%", 0);
    updateFlatBarVisual("ctrl-pad-sens", padSens, 0.4, 2.0, "ctrl-pad-sens-val", 100, "%", 0);
    updateFlatBarVisual("ctrl-pad-deadzone", padDeadzone, 0.05, 0.40, "ctrl-pad-deadzone-val", 100, "%", 0);
    updateFlatBarVisual("ctrl-touch-sens", touchSens, 0.4, 2.0, "ctrl-touch-sens-val", 100, "%", 0);
    updateFlatBarVisual("ctrl-touch-opacity", touchOpacity, 0.35, 1.0, "ctrl-touch-opacity-val", 100, "%", 0);

    const budgetMb = 1024;
    const shCost = shadowQuality === "high" ? 280 : (shadowQuality === "med" ? 160 : (shadowQuality === "low" ? 85 : 0));
    const anisoCost = Number(st.anisotropy || 4) * 3;
    const waterCost = st.waterReflect === "high" ? 45 : (st.waterReflect === "med" ? 20 : 5);
    const lightCost = st.lightingQuality === "high" ? 50 : (st.lightingQuality === "med" ? 25 : 8);
    const estMb = Math.round(135 + (res * res * 130) + ((lod - 80) * 0.52) + shCost + anisoCost + waterCost + lightCost + (npcRadius * 0.9) + (trafficDensity * 35) + (rain ? 28 : 0));
    const resRow = document.getElementById("gfx-resource-row");
    const resVal = document.getElementById("gfx-resource-val");
    if (resVal) resVal.textContent = `${estMb} / ${budgetMb} MB`;
    if (resRow) {
      resRow.classList.toggle("warn", estMb > 680 && estMb <= 880);
      resRow.classList.toggle("danger", estMb > 880);
    }

    if (persist) {
      try {
        const prev = JSON.parse(localStorage.getItem("album_exp_settings_v1") || "{}");
        const preset = presetOverride || st.preset || prev.preset || "med";
        st.preset = preset;
        localStorage.setItem("album_exp_settings_v1", JSON.stringify({
          preset, res, lod, npcRadius, fov, trafficDensity,
          shadowQuality, anisotropy: st.anisotropy || 4, aaMode: st.aaMode || "smooth",
          waterReflect: st.waterReflect || "med", lightingQuality: st.lightingQuality || "med",
          fogDensity: "auto", fpsLimit: Number(st.fpsLimit || 0),
          screenSize: st.screenSize || "4x3", screenBrightness,
          vol, sfxVol, musicVol, subs, shadows, rain, showFps, showBarriers: rawBarriers,
          showRadar: st.showRadar !== false,
          showHud: st.showHud !== false,
          gpsRoute: st.gpsRoute !== false,
          crosshairMode: st.crosshairMode || "complex",
          mouseSens,
          invertY: !!st.invertY,
          invertX: !!st.invertX,
          pcLayout: st.pcLayout || "classic",
          padSens,
          padDeadzone,
          padInvertY: !!st.padInvertY,
          padLayout: st.padLayout || "standard",
          padVibration: st.padVibration !== false,
          touchMode: st.touchMode || "auto",
          touchSens,
          touchSteer: st.touchSteer || "slide",
          touchScale: st.touchScale || "normal",
          touchOpacity,
          audioOutput: st.audioOutput || "stereo",
          perfV3: true
        }));
        localStorage.setItem("album_exp_show_fps", showFps ? "1" : "0");
      } catch (_) {}
    }

    window._applyDisplayVisibility?.();
    syncExtraOptionLabels();
    refreshActivePreview();

    if (window.AudioEngine) {
      window.AudioEngine.setVolume(vol);
      window.AudioEngine.setSfxVolume?.(sfxVol);
      window.AudioEngine.setMusicVolume?.(musicVol);
    }
    if (onGraphicsChange) {
      onGraphicsChange({
        res, lod, npcRadius, fov, trafficDensity,
        shadowQuality, anisotropy: Number(st.anisotropy || 4), aaMode: st.aaMode || "smooth",
        waterReflect: st.waterReflect || "med", lightingQuality: st.lightingQuality || "med",
        fogDensity: "auto", fpsLimit: Number(st.fpsLimit || 0),
        screenSize: st.screenSize || "4x3", screenBrightness,
        vol, sfxVol, musicVol, subs, shadows, rain, showFps, showBarriers,
        mouseSens, invertY: !!st.invertY, invertX: !!st.invertX,
        pcLayout: st.pcLayout || "classic",
        padSens, padDeadzone, padInvertY: !!st.padInvertY,
        padLayout: st.padLayout || "standard", padVibration: st.padVibration !== false,
        touchMode: st.touchMode || "auto", touchSens,
        touchSteer: st.touchSteer || "slide", touchScale: st.touchScale || "normal", touchOpacity,
        showRadar: st.showRadar !== false, showHud: st.showHud !== false,
        gpsRoute: st.gpsRoute !== false, crosshairMode: st.crosshairMode || "complex"
      });
    }
  }

  function highlightFilterChip(id) {
    document.querySelectorAll("[data-filter]").forEach(el => {
      el.classList.toggle("active", el.dataset.filter === id);
    });
  }

  function syncFilterUI() {
    const st = window.FiltersSystem.getState();
    const set = (id, v) => { const e = document.getElementById(id); if (e) e.value = v; };
    set("flt-int", st.intensity);
    set("flt-con", st.contrast);
    set("flt-sat", st.saturate);
    set("flt-bri", st.brightness);
    set("flt-scn", st.scan);
    updateFlatBarVisual("flt-int", st.intensity, 0, 1, "flt-int-val", 100, "%", 0);
    updateFlatBarVisual("flt-con", st.contrast, 0.7, 1.6, "flt-con-val", 1, "", 2);
    updateFlatBarVisual("flt-sat", st.saturate, 0, 1.8, "flt-sat-val", 1, "", 2);
    updateFlatBarVisual("flt-bri", st.brightness, 0.7, 1.35, "flt-bri-val", 1, "", 2);
    updateFlatBarVisual("flt-scn", st.scan, 0, 0.6, "flt-scn-val", 1, "", 2);
    highlightFilterChip(st.presetId);
  }

  function renderPlaylistUI() {
    const box = document.getElementById("music-playlist-list");
    if (!box || !window.AudioEngine) return;
    const list = window.AudioEngine.getPlaylist();
    const cur = window.AudioEngine.getCurrentTrackIdx();
    const playing = window.AudioEngine.isPlaying ? window.AudioEngine.isPlaying() : false;
    const stopBtn = document.getElementById("music-stop-btn");
    if (stopBtn) stopBtn.disabled = !playing;
    box.innerHTML = list.map((t, i) => {
      const unlocked = window.AudioEngine.isTrackUnlocked ? window.AudioEngine.isTrackUnlocked(i) : true;
      const isActive = unlocked && playing && i === cur;
      return `
      <div class="pm-track-row ${isActive ? "active" : ""} ${unlocked ? "" : "locked"}">
        <span class="pm-track-name">${unlocked ? "" : "🔒 "}${String(i + 1).padStart(2, "0")}. ${escapeHtml(t.title)} <small>(${unlocked ? escapeHtml(t.source) : "Bloqueada"})</small></span>
        <button class="ui-btn ${isActive ? "primary" : ""}" data-play-track="${i}" ${unlocked ? "" : "disabled"}>${unlocked ? (isActive ? "Parar" : "Tocar") : "Bloqueada"}</button>
      </div>`;
    }).join("");
    box.querySelectorAll("[data-play-track]").forEach(b => {
      b.addEventListener("click", () => {
        const idx = Number(b.dataset.playTrack);
        if (window.AudioEngine.isTrackUnlocked && !window.AudioEngine.isTrackUnlocked(idx)) {
          showFeedback("🔒 Completa a música anterior inteira para desbloquear esta!", "warn", true);
          return;
        }
        const nowPlaying = window.AudioEngine.isPlaying && window.AudioEngine.isPlaying();
        if (nowPlaying && idx === window.AudioEngine.getCurrentTrackIdx()) {
          window.AudioEngine.stopMusic();
        } else {
          window.AudioEngine.playTrack(idx, "manual", true);
        }
        renderPlaylistUI();
        syncExtraOptionLabels();
      });
    });
  }

  function renderStatsPanel() {
    const panel = document.getElementById("stats-detail-panel");
    if (!panel) return;
    const m = window.MissionsData?.MISSIONS?.find(x => x.id === (gameSnapshot.missionId || activeMissionId));
    const totalAlbum = (window.AudioEngine?.getPlaylist?.() || []).filter(t => t.source !== "MP3 Local").length || 10;
    const unlocked = Math.min(totalAlbum, window.AudioEngine?.getUnlockedCount?.() || 1);
    const curTrack = window.AudioEngine?.getCurrentTrack?.();
    const pos = lastRadarSnap.playerPos || { x: 0, y: 0, z: 0 };
    const wpDist = mapState.waypoint ? `${Math.round(Math.hypot(mapState.waypoint.x - pos.x, mapState.waypoint.z - pos.z))}m` : "Nenhum";
    const mins = Math.floor((gameSnapshot.elapsed || 0) / 60);
    const secs = Math.floor((gameSnapshot.elapsed || 0) % 60);

    const blocks = {
      geral: [
        ["Protagonista", "Nero (Álbum Experimental)"],
        ["Dinheiro", `€${Math.round(gameSnapshot.money || 0)}`],
        ["Zona Atual", gameSnapshot.zone || "Pink Street · Lisboa"],
        ["Saúde", `${Math.round(gameSnapshot.health || 0)}%`],
        ["Energia", `${Math.round(gameSnapshot.stamina || 0)}%`],
        ["Modo de Movimento", gameSnapshot.driving ? `A Conduzir (${gameSnapshot.vehicleName || "Veículo"})` : "A Pé"],
        ["Atmosfera", "Noite · Nevoeiro"]
      ],
      progresso: [
        ["Missão Ativa", m ? `Missão ${m.id} · ${m.title}` : "Modo Livre Concluído"],
        ["Músicas Desbloqueadas", `${unlocked} / ${totalAlbum}`],
        ["Faixa Selecionada", curTrack ? curTrack.title : "—"],
        ["Estado do Álbum", unlocked >= totalAlbum ? "Álbum Completo" : "Em Digressão"],
        ["Registo de Diálogos", `${eventHistory.length} eventos na sessão`]
      ],
      exploracao: [
        ["Posição (X / Y / Z)", `${Number(pos.x).toFixed(1)} · ${Number(pos.y).toFixed(1)} · ${Number(pos.z).toFixed(1)}`],
        ["Destino GPS Manual", wpDist],
        ["Veículos no Mapa", String(gameSnapshot.vehicleCount || 0)],
        ["Peões Ativos", String(gameSnapshot.npcCount || 0)],
        ["Locais Abertos", "Casa Nero, Music Box, Pensão Amor, Elocuente (2 Pisos), Tasca, Garagem, Casa do Mendigo"]
      ],
      desempenho: [
        ["FPS Atual (Real)", `${gameSnapshot.fps !== undefined ? Math.round(gameSnapshot.fps) : 0} FPS`],
        ["Tempo / Fotograma", gameSnapshot.frameMs !== undefined ? `${gameSnapshot.frameMs} ms` : "—"],
        ["Draw Calls", gameSnapshot.drawCalls !== undefined ? String(gameSnapshot.drawCalls) : "—"],
        ["Triângulos", gameSnapshot.triangles !== undefined ? String(gameSnapshot.triangles) : "—"],
        ["Resolução Efetiva", gameSnapshot.effResPct !== undefined ? `${gameSnapshot.effResPct}%` : "—"],
        ["GPU WebGL", gameSnapshot.gpuName || "—"],
        ["Tráfego AI Ativo", gameSnapshot.trafficInfo ? `${gameSnapshot.trafficInfo.cruising} a circular · ${gameSnapshot.trafficInfo.nearby120m} perto (<120m) · ${gameSnapshot.trafficInfo.parked} parques` : "—"],
        ["Tempo de Sessão", `${mins}m ${String(secs).padStart(2, "0")}s`],
        ["Predefinição Gráfica", document.getElementById("val-gfx-preset")?.textContent || "Médio"],
        ["Uso de Recursos", document.getElementById("gfx-resource-val")?.textContent || "—"],
        ["Modo Atual", editorMode ? "Modo Editor" : "Modo Jogador"]
      ]
    };

    const statsHints = {
      geral: ["Resumo Geral", "Estado atual da personagem, dinheiro disponível, zona da cidade e saúde em tempo real."],
      progresso: ["Progresso & Álbum", "Missões concluídas na história, faixas desbloqueadas no álbum e histórico de diálogos."],
      exploracao: ["Exploração & Cidade", "Coordenadas exatas na Pink Street, distância ao ponto GPS e densidade ativa da cidade."],
      desempenho: ["Desempenho do Sistema", "Taxa de fotogramas atual, duração da sessão, qualidade gráfica e consumo estimado de memória."]
    };
    const sHint = statsHints[activeStatCat] || statsHints.geral;
    const rows = blocks[activeStatCat] || blocks.geral;
    panel.innerHTML = `
      <div class="pm-desc-compact">
        <div class="pm-desc-compact-title">${escapeHtml(sHint[0])}</div>
        <div class="pm-desc-compact-text">${escapeHtml(sHint[1])}</div>
      </div>
      <div class="pm-kv-grid">${rows.map(([k, v]) => `
        <div class="pm-kv-row"><span class="pm-lbl">${escapeHtml(k)}</span><span class="pm-val">${escapeHtml(v)}</span></div>
      `).join("")}</div>`;
  }

  function renderHistoryPanel() {
    const box = document.getElementById("brief-history-list");
    if (!box) return;
    if (!eventHistory.length) {
      box.innerHTML = `<div class="pm-muted">Sem diálogos ou eventos registados nesta sessão.</div>`;
      return;
    }
    box.innerHTML = eventHistory.map(item => `
      <div class="pm-history-item">
        <span class="pm-hist-time">[${escapeHtml(item.time)}]</span>
        <span class="pm-hist-who">${escapeHtml(item.who)}:</span>
        <span class="pm-hist-text">${escapeHtml(item.text)}</span>
      </div>
    `).join("");
  }

  const TAB_ALIASES = {
    musicas: "audio",
    filtros: "ecra",
    editor: "jogo"
  };

  function switchPauseTab(tabName) {
    let target = tabName || "mapa";
    if (TAB_ALIASES[target]) {
      if (target === "editor") selectJogoPanel("editor");
      target = TAB_ALIASES[target];
    }
    const valid = ["mapa", "briefing", "estatisticas", "controlos", "audio", "ecra", "graficos", "jogo"];
    if (!valid.includes(target)) target = "mapa";
    activePauseTab = target;

    document.querySelectorAll(".pause-tab").forEach(t => t.classList.toggle("active", t.dataset.tab === target));
    document.querySelectorAll(".tab-pane").forEach(p => p.classList.toggle("active", p.id === "tab-" + target));

    const body = document.getElementById("pause-body-scroll");
    if (body) body.classList.toggle("is-map-active", target === "mapa");

    const hintsEl = document.getElementById("pause-footer-hints");
    if (hintsEl) {
      if (target === "mapa") {
        hintsEl.innerHTML = `
          <span class="pm-hint"><kbd class="pm-key">Q</kbd><kbd class="pm-key">E</kbd> SEPARADOR</span>
          <span class="pm-hint"><kbd class="pm-key">CLIQUE</kbd> GPS</span>
          <span class="pm-hint"><kbd class="pm-key">RODA</kbd> ZOOM</span>
          <span class="pm-hint"><kbd class="pm-key">L</kbd> LEGENDA</span>
          <span class="pm-hint"><kbd class="pm-key">ESC</kbd> VOLTAR</span>`;
      } else if (target === "controlos") {
        hintsEl.innerHTML = `
          <span class="pm-hint"><kbd class="pm-key">TAB</kbd> VARIANTE</span>
          <span class="pm-hint"><kbd class="pm-key">↑</kbd><kbd class="pm-key">↓</kbd> MOVER</span>
          <span class="pm-hint"><kbd class="pm-key">←</kbd><kbd class="pm-key">→</kbd> AJUSTAR</span>
          <span class="pm-hint"><kbd class="pm-key">ESC</kbd> VOLTAR</span>`;
      } else {
        hintsEl.innerHTML = `
          <span class="pm-hint"><kbd class="pm-key">↑</kbd><kbd class="pm-key">↓</kbd> MOVER</span>
          <span class="pm-hint"><kbd class="pm-key">←</kbd><kbd class="pm-key">→</kbd> AJUSTAR</span>
          <span class="pm-hint"><kbd class="pm-key">ENTER</kbd> SELECIONAR</span>
          <span class="pm-hint"><kbd class="pm-key">ESC</kbd> VOLTAR</span>`;
      }
    }

    if (target === "audio") {
      renderPlaylistUI();
      syncExtraOptionLabels();
    } else if (target === "ecra") {
      syncFilterUI();
      syncExtraOptionLabels();
    } else if (target === "estatisticas") {
      renderStatsPanel();
    } else if (target === "briefing") {
      renderHistoryPanel();
    } else if (target === "controlos") {
      syncExtraOptionLabels();
      if (activeControlCat === "comando") updateGamepadStatus();
    } else if (target === "graficos") {
      syncExtraOptionLabels();
    } else if (target === "mapa") {
      requestAnimationFrame(() => renderPauseMap());
    }
    const activeTabPane = document.getElementById("tab-" + target);
    const selOpt = activeTabPane?.querySelector(".pm-opt-row.selected[data-desc]");
    if (selOpt && selOpt.offsetParent !== null) updateTabDescForRow(selOpt);
    if (target === "jogo") {
      const selJogo = document.querySelector("#jogo-menu-list .pm-nav-row.selected");
      if (selJogo) updateJogoDesc(selJogo);
    }
    refreshActivePreview();
  }

  function setPause(open, tabName = null, live = false) {
    pauseOpen = open;
    let requestedTab = tabName;
    let allowLive = open && live && editorMode;
    if (open && (tabName === "editor" || live) && !editorMode) {
      requestedTab = "jogo";
      allowLive = false;
    }
    liveEditorMode = allowLive;
    const modal = document.getElementById("pause-modal");
    if (!modal) return;
    modal.classList.toggle("open", open);
    modal.classList.toggle("editor-live", liveEditorMode);
    modal.classList.toggle("is-editor-mode", !!editorMode);
    document.body.classList.toggle("pause-active", !!open && !liveEditorMode);
    if (open) { closeShop(true); closeElevatorMenu(true); }
    const btnInline = document.getElementById("pause-live-toggle-inline");
    const btnTop = document.getElementById("pause-live-toggle");
    if (btnInline) btnInline.textContent = liveEditorMode ? "Ecrã Inteiro" : "Vista 3D Ao Vivo";
    if (btnTop) btnTop.textContent = liveEditorMode ? "Ecrã Inteiro" : "Vista 3D Ao Vivo";

    if (open) {
      closeEditorGate();
      updatePauseFooterClock();
      const desiredTab = requestedTab || (liveEditorMode ? "editor" : "mapa");
      switchPauseTab(desiredTab);
      if (liveEditorMode) selectJogoPanel("editor");
      else if ((tabName === "editor" || live) && !editorMode) {
        openEditorGate();
      }
      if (document.pointerLockElement) document.exitPointerLock();
    } else {
      closeEditorGate();
      stopPreviewLoop();
      if (onResumeCallback) onResumeCallback();
    }
  }

  function bindPauseKeyboardNav() {
    const TAB_ORDER = ["mapa", "briefing", "estatisticas", "controlos", "audio", "ecra", "graficos", "jogo"];
    window.addEventListener("keydown", (e) => {
      if (!pauseOpen || liveEditorMode) return;
      if (document.activeElement && ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;

      if (e.code === "KeyQ" || e.code === "KeyE") {
        e.preventDefault();
        const idx = TAB_ORDER.indexOf(activePauseTab);
        const next = (idx + (e.code === "KeyE" ? 1 : -1) + TAB_ORDER.length) % TAB_ORDER.length;
        window.AudioEngine?.playUiClick?.();
        switchPauseTab(TAB_ORDER[next]);
        return;
      }

      if (activePauseTab === "mapa") {
        const panStep = 40 / Math.max(0.5, mapState.zoom);
        if (e.code === "ArrowLeft")  { e.preventDefault(); mapState.panX -= panStep; renderPauseMap(); return; }
        if (e.code === "ArrowRight") { e.preventDefault(); mapState.panX += panStep; renderPauseMap(); return; }
        if (e.code === "ArrowUp")    { e.preventDefault(); mapState.panZ -= panStep; renderPauseMap(); return; }
        if (e.code === "ArrowDown")  { e.preventDefault(); mapState.panZ += panStep; renderPauseMap(); return; }
        if (e.code === "Equal" || e.code === "NumpadAdd") { e.preventDefault(); zoomPauseMap(1.22); return; }
        if (e.code === "Minus" || e.code === "NumpadSubtract") { e.preventDefault(); zoomPauseMap(1 / 1.22); return; }
        if (e.code === "KeyL") { e.preventDefault(); toggleMapLegend(); return; }
        if (e.code === "Enter" || e.code === "Space") { e.preventDefault(); centerMapOnPlayer(); return; }
        return;
      }

      const pane = document.getElementById("tab-" + activePauseTab);
      if (!pane) return;

      if (activePauseTab === "controlos" && e.code === "Tab") {
        e.preventDefault();
        const order = ["pc", "comando", "telefone"];
        const nextCat = order[(order.indexOf(activeControlCat) + 1) % order.length];
        window.AudioEngine?.playUiClick?.();
        selectControlCategory(nextCat);
        return;
      }

      if (activePauseTab === "estatisticas" || activePauseTab === "jogo") {
        const rows = Array.from(pane.querySelectorAll(".pm-rows-list .pm-row.pm-nav-row, .pm-rows-list .pm-row.pm-opt-row"))
          .filter(r => r.offsetParent !== null);
        if (!rows.length) return;
        let curIdx = rows.findIndex(r => r.classList.contains("selected"));
        if (curIdx === -1) curIdx = 0;
        const activeSubpane = activePauseTab === "jogo"
          ? pane.querySelector(".jogo-subpane.active .pm-tp-grid")
          : null;
        const tpBtns = activeSubpane
          ? Array.from(activeSubpane.querySelectorAll(".ui-btn")).filter(b => b.offsetParent !== null)
          : [];
        if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
          if (tpBtns.length) {
            e.preventDefault();
            let bi = tpBtns.findIndex(b => b.classList.contains("selected"));
            if (bi === -1) bi = e.code === "ArrowRight" ? 0 : tpBtns.length - 1;
            else bi = (bi + (e.code === "ArrowRight" ? 1 : -1) + tpBtns.length) % tpBtns.length;
            tpBtns.forEach(b => b.classList.remove("selected"));
            tpBtns[bi].classList.add("selected");
            try { tpBtns[bi].scrollIntoView({ block: "nearest" }); } catch (_) {}
            window.AudioEngine?.playUiClick?.();
          }
        } else if (e.code === "ArrowUp" || e.code === "ArrowDown") {
          e.preventDefault();
          tpBtns.forEach(b => b.classList.remove("selected"));
          rows.forEach(r => r.classList.remove("selected"));
          curIdx = (curIdx + (e.code === "ArrowDown" ? 1 : -1) + rows.length) % rows.length;
          rows[curIdx].classList.add("selected");
          window.AudioEngine?.playUiClick?.();
          if (rows[curIdx].dataset.statCat) selectStatsCategory(rows[curIdx].dataset.statCat);
          if (rows[curIdx].dataset.jogoPanel) selectJogoPanel(rows[curIdx].dataset.jogoPanel);
          if (activePauseTab === "jogo") updateJogoDesc(rows[curIdx]);
        } else if (e.code === "Enter" || e.code === "Space") {
          e.preventDefault();
          const selTp = tpBtns.find(b => b.classList.contains("selected"));
          if (selTp) selTp.click();
          else rows[curIdx].click();
        }
        return;
      }

      const optRows = Array.from(pane.querySelectorAll(".pm-opt-row")).filter(r => r.offsetParent !== null);
      if (!optRows.length) return;
      let idx = optRows.findIndex(r => r.classList.contains("selected"));
      if (idx === -1) idx = 0;

      if (e.code === "ArrowUp" || e.code === "ArrowDown") {
        e.preventDefault();
        idx = (idx + (e.code === "ArrowDown" ? 1 : -1) + optRows.length) % optRows.length;
        setActiveOptRow(optRows[idx]);
        window.AudioEngine?.playUiClick?.();
      } else if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
        e.preventDefault();
        triggerOptRow(optRows[idx], e.code === "ArrowRight" ? 1 : -1);
      } else if (e.code === "Enter" || e.code === "Space") {
        e.preventDefault();
        triggerOptRow(optRows[idx], 1);
      }
    });
  }

  function pushEventHistory(who, text) {
    if (!text) return;
    const zTag = (gameSnapshot.zone || "Lisboa").split("·")[0].trim() || "Lisboa";
    const last = eventHistory[0];
    if (last && last.who === who && last.text === text) return;
    eventHistory.unshift({ time: zTag, who: who || "Sistema", text: String(text) });
    if (eventHistory.length > 18) eventHistory.length = 18;
    if (pauseOpen && activePauseTab === "briefing") renderHistoryPanel();
  }

  function refreshBriefing(missionId) {
    activeMissionId = missionId;
    const m = window.MissionsData.MISSIONS.find(x => x.id === missionId);
    const t = document.getElementById("brief-title");
    const s = document.getElementById("brief-summary");
    const ul = document.getElementById("brief-steps");
    const tip = document.getElementById("brief-tip");
    if (!m) {
      if (t) t.textContent = "Modo Livre · Pink Street, Lisboa";
      if (s) s.textContent = editorMode
        ? "Concluíste todas as 3 missões principais de «Ódio Puro no Meu Peito» (Music Box, Elocuente 2.º Piso VIP e Perseguição na Mata)! Explora Lisboa, termina as Side Quests (? Mendigo e G Garagem), apanha os 10 cartazes QR ou edita o cenário (F10)."
        : "Concluíste todas as 3 missões principais de «Ódio Puro no Meu Peito» (Music Box, Elocuente 2.º Piso VIP e Perseguição na Mata)! Explora os bares, conclui a Side Quest da Garagem e descobre os 10 cartazes QR e 107.9 FM.";
      if (ul) ul.innerHTML = "";
      if (tip) tip.textContent = editorMode
        ? "Dica: Usa F10 para testar o Mini-Blender + IA em Vista 3D Ao Vivo."
        : "Dica: Procura os marcadores ciano (? Mendigo · G Garagem) e os 10 cartazes QR!";
      return;
    }
    if (t) t.textContent = `Missão ${m.id} · ${m.title}`;
    if (s) s.textContent = m.briefing.resumo;
    if (ul) ul.innerHTML = m.briefing.passos.map(p => `<li>${p}</li>`).join("");
    if (tip) tip.textContent = "Dica: " + m.briefing.dica;
  }

  // Título da missão aparece no canto inferior direito no início e desaparece depois!
  let cornerTimer = null;
  function showMissionTitleCorner(title) {
    const el = document.getElementById("mission-title-corner");
    if (!el) return;
    el.textContent = title;
    el.classList.add("visible");
    if (cornerTimer) clearTimeout(cornerTimer);
    cornerTimer = setTimeout(() => el.classList.remove("visible"), 4600);
  }

  // Banner MISSÃO CUMPRIDA em Helvetica Bold
  function showMissionPassed(reward) {
    const b = document.getElementById("mission-passed-banner");
    const r = document.getElementById("mp-reward-text");
    if (r) r.textContent = `+ €${reward}`;
    if (b) b.classList.add("visible");
    if (window.AudioEngine) window.AudioEngine.playMissionPassed();
    setTimeout(() => b?.classList.remove("visible"), 4200);
  }

  // Frase feita de NPC (< 50m)
  let chatterTimer = null;
  function showNpcChatter(speaker, text) {
    pushEventHistory(speaker || "Lisboa", text);
    const subs = document.getElementById("gfx-subs");
    if (subs && !subs.checked) return;
    const el = document.getElementById("npc-chatter");
    if (!el) return;
    el.textContent = `${speaker}: «${text}»`;
    el.classList.add("visible");
    if (chatterTimer) clearTimeout(chatterTimer);
    chatterTimer = setTimeout(() => el.classList.remove("visible"), 4200);
  }

  let lastPromptText = "";
  let lastRadioText = "";
  const gamepadMeta = { connected: false, usePadPrompts: false, lastPadInputTs: 0, family: "kbm", layout: "std", id: "" };

  function detectGamepadFamily(id) {
    return /dualshock|dualsense|playstation|sony|054c|wireless controller|ps3|ps4|ps5|sixaxis/i.test(String(id || "")) ? "ps" : "xbox";
  }

  function findActiveGamepad() {
    if (!navigator.getGamepads) return null;
    let list = [];
    try {
      list = Array.from(navigator.getGamepads()).filter(p => p && p.connected !== false && (p.buttons?.length || 0) >= 4);
    } catch (_) { return null; }
    if (!list.length) return null;
    const active = list.find(p =>
      (p.buttons || []).some(b => b && (b.pressed || b.value > 0.3)) ||
      (p.axes || []).some(a => Math.abs(a || 0) > 0.3)
    );
    if (active) return active;
    return list.find(p => p.mapping === "standard") || list[0];
  }

  function getPadButtonMap() {
    const isPS = gamepadMeta.family === "ps";
    const alt = gamepadMeta.layout === "alt";
    if (isPS) {
      return {
        interact: alt ? "△" : "□",
        vehicle:  alt ? "□" : "△",
        jump:     alt ? "◯" : "✕",
        crouch:   alt ? "✕" : "◯",
        horn:     alt ? "R2" : "R1",
        radio:    alt ? "L2" : "L1",
        gasBrake: alt ? "R1/L1" : "R2/L2",
        steer:    "L",
        pause:    "OPTIONS",
        lanes:    ["L1", "L2", "✕", "R2", "R1"]
      };
    }
    return {
      interact: alt ? "Y" : "X",
      vehicle:  alt ? "X" : "Y",
      jump:     alt ? "B" : "A",
      crouch:   alt ? "A" : "B",
      horn:     alt ? "RT" : "RB",
      radio:    alt ? "LT" : "LB",
      gasBrake: alt ? "RB/LB" : "RT/LT",
      steer:    "LS",
      pause:    "☰",
      lanes:    ["LB", "LT", "A", "RT", "RB"]
    };
  }

  function isPadPromptActive() {
    return !!(gamepadMeta.connected && gamepadMeta.usePadPrompts);
  }

  function formatPromptForInput(text) {
    if (!isPadPromptActive() || !text) return text;
    const m = getPadButtonMap();
    return String(text)
      .replace(/\(Tecla F\)/gi, `(${m.vehicle})`)
      .replace(/\[W\/S\]/g, `[${m.gasBrake}]`)
      .replace(/\[A\/D\]/g, `[${m.steer}]`)
      .replace(/\[Espaço\]/gi, `[${m.jump}]`)
      .replace(/\[E\]/g, `[${m.interact}]`)
      .replace(/\[F\]/g, `[${m.vehicle}]`)
      .replace(/\[H\]/g, `[${m.horn}]`)
      .replace(/\[R\]/g, `[${m.radio}]`);
  }

  function setGamepadActive(connected, padId = "", layout = "std", fromPadInput = false) {
    const on = !!connected;
    const nextFamily = on ? detectGamepadFamily(padId) : "kbm";
    const nextLayout = layout === "alt" ? "alt" : (layout === "southpaw" ? "southpaw" : "std");
    const nextId = on ? String(padId || "") : "";
    const prevShow = isPadPromptActive();
    if (on && fromPadInput) {
      gamepadMeta.usePadPrompts = true;
      gamepadMeta.lastPadInputTs = performance.now();
    } else if (!on) {
      gamepadMeta.usePadPrompts = false;
    }
    const changed = (gamepadMeta.connected !== on) || (gamepadMeta.family !== nextFamily) || (gamepadMeta.layout !== nextLayout) || (gamepadMeta.id !== nextId) || (prevShow !== isPadPromptActive());
    gamepadMeta.connected = on;
    gamepadMeta.family = nextFamily;
    gamepadMeta.layout = nextLayout;
    gamepadMeta.id = nextId;
    try {
      if (on) {
        sessionStorage.setItem("album_exp_gamepad_active", "1");
        sessionStorage.setItem("album_exp_gamepad_id", nextId || nextFamily);
      } else {
        sessionStorage.removeItem("album_exp_gamepad_active");
      }
    } catch (_) {}
    if (changed) {
      lastPromptText = "";
      updateSpeedoRadio(lastRadioText);
      updateGamepadStatus();
      window.Rhythm5Lane?.syncInputLabels?.();
    }
  }

  function setKeyboardActive() {
    if (!gamepadMeta.usePadPrompts) return;
    if ((performance.now() - (gamepadMeta.lastPadInputTs || 0)) < 2000) return;
    gamepadMeta.usePadPrompts = false;
    lastPromptText = "";
    updateSpeedoRadio(lastRadioText);
    window.Rhythm5Lane?.syncInputLabels?.();
  }

  function escapeHtml(str) {
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function inferPromptIcon(text) {
    const low = text.toLowerCase();
    if (low.includes("piano")) return "🎹";
    if (low.includes("elevador")) return "🛗";
    if (low.includes("candeeiro") || low.includes("luz")) return "💡";
    if (low.includes("palco") || low.includes("elecuente") || low.includes("elocuente") || low.includes("dj")) return "🎤";
    if (low.includes("reparar") || low.includes("garagem")) return "🔧";
    if (low.includes("bar") || low.includes("roulotte") || low.includes("balcão") || low.includes("bebida")) return "🍺";
    if (low.includes("esquina") || low.includes("comprar")) return "💸";
    if (low.includes("falar") || low.includes("gerente") || low.includes("missão")) return "💬";
    if (low.includes("sair") || low.includes("entrar") || low.includes("buzina") || low.includes("conduz")) return "🚗";
    return "✦";
  }

  function setPrompt(text, anchor = null) {
    const el = document.getElementById("interaction-prompt");
    if (!el) return;
    if (!gamepadMeta.connected) {
      const livePad = findActiveGamepad();
      if (livePad) setGamepadActive(true, livePad.id || "", gamepadMeta.layout, true);
    }
    const nextText = text || "";
    el.dataset.rawPrompt = nextText;
    const parent = el.offsetParent || el.parentElement;
    const isWorld = !!(nextText && anchor && Number.isFinite(anchor.nx) && Number.isFinite(anchor.ny) && parent);
    const padOn = isPadPromptActive();
    const padMap = padOn ? getPadButtonMap() : null;
    let displayKey = `${padOn ? gamepadMeta.family + ":" + gamepadMeta.layout : "kbm"}|${nextText}`;
    let keyChar = "E";
    let labelTxt = "Interagir";
    if (isWorld) {
      if (nextText.includes("[F]")) {
        keyChar = padMap ? padMap.vehicle : "F";
        labelTxt = "Entrar";
      } else {
        keyChar = padMap ? padMap.interact : "E";
        labelTxt = "Interagir";
      }
      displayKey = `${padOn ? gamepadMeta.family : "kbm"}:${keyChar}:${labelTxt}`;
    }
    if (displayKey !== lastPromptText) {
      lastPromptText = displayKey;
      if (isWorld) {
        el.innerHTML = `<kbd class="prompt-key-minimal${padOn ? " pad-btn" : ""}">${keyChar}</kbd> <span class="prompt-lbl-minimal">${labelTxt}</span>`;
      } else if (nextText) {
        const icon = inferPromptIcon(nextText);
        const adaptedText = formatPromptForInput(nextText);
        const formatted = escapeHtml(adaptedText).replace(/\[([^\]]+)\]/g, (_, k) => `<kbd class="keycap">${k.trim()}</kbd>`);
        el.innerHTML = `<span class="prompt-icon">${icon}</span><span>${formatted}</span>`;
      }
    }
    if (!nextText) {
      el.classList.remove("visible", "world-anchored");
      el.style.left = "";
      el.style.top = "";
      el.style.right = "";
      el.style.bottom = "";
      return;
    }
    el.classList.add("visible");
    if (isWorld) {
      el.classList.add("world-anchored");
      const hudW = parent.clientWidth || window.innerWidth;
      const hudH = parent.clientHeight || window.innerHeight;
      const elW = el.offsetWidth || 110;
      const elH = el.offsetHeight || 32;
      const objX = anchor.nx * hudW;
      const objY = anchor.ny * hudH;
      const left = Math.max(12, Math.min(Math.max(12, hudW - elW - 12), objX - elW - 14));
      const top = Math.max(44, Math.min(Math.max(44, hudH - elH - 14), objY - elH * 0.5));
      el.style.left = `${Math.round(left)}px`;
      el.style.top = `${Math.round(top)}px`;
      el.style.right = "auto";
      el.style.bottom = "auto";
    } else {
      el.classList.remove("world-anchored");
      el.style.left = "";
      el.style.top = "";
      el.style.right = "";
      el.style.bottom = "";
    }
  }

  // Toast de Feedback imediato no topo central (Don Norman — Feedback)
  let feedbackTimer = null;
  function showFeedback(text, tone = "info", playClick = false) {
    const el = document.getElementById("hud-feedback-toast");
    if (!el || !text) return;
    pushEventHistory("Aviso", text);
    el.textContent = text;
    el.className = "visible" + (tone === "ok" ? " ok" : (tone === "warn" ? " warn" : ""));
    if (playClick && window.AudioEngine && window.AudioEngine.playUiClick) {
      window.AudioEngine.playUiClick();
    }
    if (feedbackTimer) clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => {
      el.classList.remove("visible");
    }, 1850);
  }

  // Caixa exclusiva de objetos equipados na mão (Punho por defeito + bebidas/artigos monocromáticos)
  const FIST_ICON_PATH = "../assets/textures/hud_punho.png";
  let equippedItemState = { id: "punho", name: "Punho", icon: FIST_ICON_PATH, qty: 1 };
  let currentPosture = "";

  function setEquippedItem(item) {
    const it = item && typeof item === "object" ? item : {};
    const id = it.id || "punho";
    const name = it.name || "Punho";
    const icon = it.icon || FIST_ICON_PATH;
    const qty = Math.max(0, Math.round(it.qty !== undefined ? it.qty : 1));
    equippedItemState = { id, name, icon, qty };

    const boxEl = document.getElementById("hud-item-box");
    const iconEl = document.getElementById("hud-item-icon");
    const lblEl = document.getElementById("hud-item-label");
    const qtyEl = document.getElementById("hud-item-qty");
    if (boxEl) {
      boxEl.classList.add("has-weapon-img");
      boxEl.title = id === "punho"
        ? (currentPosture === "crouch" ? "Furtivo · Punho" : "Objeto Equipado: Punho")
        : `${name} (×${qty}) · Clique/[G] Usar · [Q] Trocar`;
    }
    if (iconEl) {
      iconEl.innerHTML = `<img class="hud-weapon-img" src="${escapeHtml(icon)}" alt="${escapeHtml(name)}">`;
    }
    if (lblEl) lblEl.textContent = name;
    if (qtyEl) {
      const showQty = id !== "punho" && qty > 0;
      qtyEl.textContent = showQty ? `×${qty}` : "";
      qtyEl.classList.toggle("visible", showQty);
    }
  }

  function setPostureState(mode) {
    if (mode === currentPosture) return;
    currentPosture = mode;
    const boxEl = document.getElementById("hud-item-box");
    const iconEl = document.getElementById("hud-item-icon");
    if (!boxEl || !iconEl) return;
    boxEl.classList.add("has-weapon-img");
    if (equippedItemState.id === "punho") {
      if (!iconEl.querySelector("img.hud-weapon-img")) {
        iconEl.innerHTML = `<img class="hud-weapon-img" src="${FIST_ICON_PATH}" alt="Punho">`;
      }
      boxEl.title = mode === "crouch" ? "Furtivo · Punho" : "Objeto Equipado: Punho";
    }
  }

  function setStaminaLow(isLow) {
    document.getElementById("hud-stamina-wrap")?.classList.toggle("low", !!isLow);
  }

  function setFightCrosshair(active) {
    document.getElementById("fight-crosshair")?.classList.toggle("active", !!active);
  }

  function setLoading(text) {
    const el = document.getElementById("loading-badge");
    if (!el) return;
    if (text) {
      el.textContent = text;
      el.classList.add("visible");
    } else {
      el.classList.remove("visible");
    }
  }

  // Ícones 100% PRETO E BRANCO SEM QUADRADOS (partilhados entre Radar e Mapa Interativo)
  function drawPoiSymbol(ctx, icon) {
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    if (icon === "house") {
      const traceHouse = () => {
        ctx.beginPath();
        ctx.moveTo(0, -6.2);
        ctx.lineTo(2.0, -4.3);
        ctx.lineTo(2.0, -5.6);
        ctx.lineTo(3.6, -5.6);
        ctx.lineTo(3.6, -2.8);
        ctx.lineTo(6.0, -0.5);
        ctx.lineTo(4.4, -0.5);
        ctx.lineTo(4.4, 5.4);
        ctx.lineTo(-4.4, 5.4);
        ctx.lineTo(-4.4, -0.5);
        ctx.lineTo(-6.0, -0.5);
        ctx.closePath();
      };
      traceHouse();
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 3.8;
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.fillStyle = "#000000";
      ctx.fillRect(-1.4, 1.5, 2.8, 3.9);
    } else if (icon === "parking") {
      ctx.fillStyle = "#000000";
      ctx.fillRect(-6.4, -6.4, 12.8, 12.8);
      ctx.fillStyle = "#0e4ea8";
      ctx.fillRect(-5.2, -5.2, 10.4, 10.4);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.1;
      ctx.strokeRect(-4.6, -4.6, 9.2, 9.2);
      ctx.font = "700 8.5px Helvetica, Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.fillText("P", 0.3, 0.5);
    } else if (icon === "bar" || icon === "tasca") {
      const traceGlass = () => {
        ctx.beginPath();
        ctx.moveTo(-5.2, -5.2);
        ctx.lineTo(5.2, -5.2);
        ctx.lineTo(0, 0.8);
        ctx.closePath();
      };
      const traceStem = () => {
        ctx.beginPath();
        ctx.moveTo(0, 0.5);
        ctx.lineTo(0, 5.2);
        ctx.moveTo(-3.4, 5.2);
        ctx.lineTo(3.4, 5.2);
      };
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 4.2;
      traceGlass(); ctx.stroke();
      traceStem();  ctx.stroke();
      ctx.fillStyle = "#ffffff";
      traceGlass(); ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.7;
      traceStem();  ctx.stroke();
      ctx.fillStyle = "#000000";
      ctx.beginPath();
      ctx.arc(1.2, -3.2, 1.1, 0, Math.PI * 2);
      ctx.fill();
    } else if (icon === "club") {
      const traceHeads = () => {
        ctx.beginPath();
        ctx.ellipse(-3.4, 3.8, 2.2, 1.6, -0.35, 0, Math.PI * 2);
        ctx.moveTo(4.6, 2.7);
        ctx.ellipse(2.4, 2.7, 2.2, 1.6, -0.35, 0, Math.PI * 2);
      };
      const traceStems = () => {
        ctx.beginPath();
        ctx.moveTo(-1.4, 3.4); ctx.lineTo(-1.4, -4.2);
        ctx.lineTo(4.4, -5.3); ctx.lineTo(4.4, 2.3);
        ctx.moveTo(-1.4, -2.0); ctx.lineTo(4.4, -3.1);
      };
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 4.2;
      traceHeads(); ctx.stroke();
      traceStems(); ctx.stroke();
      ctx.fillStyle = "#ffffff";
      traceHeads(); ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.7;
      traceStems(); ctx.stroke();
    } else if (icon === "garage") {
      ctx.save();
      ctx.rotate(-Math.PI / 4);
      const traceWrench = () => {
        ctx.beginPath();
        ctx.moveTo(-1.5, 5.8);
        ctx.lineTo(1.5, 5.8);
        ctx.lineTo(1.5, -1.2);
        ctx.arc(0, -3.6, 3.1, 0.45, -0.55, true);
        ctx.lineTo(1.2, -5.6);
        ctx.lineTo(1.2, -3.2);
        ctx.lineTo(-1.2, -3.2);
        ctx.lineTo(-1.2, -5.6);
        ctx.arc(0, -3.6, 3.1, Math.PI + 0.55, Math.PI - 0.45, true);
        ctx.lineTo(-1.5, -1.2);
        ctx.closePath();
      };
      traceWrench();
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 3.6;
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.restore();
    } else if (icon === "bridge") {
      const traceBridge = () => {
        ctx.beginPath();
        ctx.moveTo(-6.2, 3.2); ctx.lineTo(6.2, 3.2);
        ctx.moveTo(-3.2, 4.6); ctx.lineTo(-3.2, -4.6);
        ctx.moveTo(3.2, 4.6); ctx.lineTo(3.2, -4.6);
        ctx.moveTo(-6.0, 2.2); ctx.quadraticCurveTo(-3.2, -4.2, -3.2, -4.2);
        ctx.quadraticCurveTo(0, 2.2, 3.2, -4.2);
        ctx.quadraticCurveTo(3.2, -4.2, 6.0, 2.2);
      };
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 3.8;
      traceBridge(); ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.6;
      traceBridge(); ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.strokeStyle = "#000000"; ctx.lineWidth = 3.6; ctx.stroke();
      ctx.fillStyle = "#ffffff"; ctx.fill();
    }
  }

  // MAPA INTERATIVO COMPLETO (ESTILO MONOCROMÁTICO + ESTRADAS BRANCAS + ROTA GPS ÂMBAR)
  function getMapFitParams(cssW, cssH) {
    const minX = -510, maxX = 410, minZ = -315, maxZ = 250;
    const spanX = maxX - minX;
    const spanZ = maxZ - minZ;
    const baseScale = Math.min((cssW * 0.86) / spanX, (cssH * 0.84) / spanZ);
    return { cxWorld: (minX + maxX) * 0.5, czWorld: (minZ + maxZ) * 0.5, baseScale };
  }

  function mapScreenToWorld(sx, sy, canvas) {
    const rect = canvas.getBoundingClientRect();
    const cssW = rect.width || 720;
    const cssH = rect.height || 420;
    const fit = getMapFitParams(cssW, cssH);
    const s = fit.baseScale * mapState.zoom;
    return {
      x: mapState.panX + (sx - cssW * 0.5) / s,
      z: mapState.panZ + (sy - cssH * 0.5) / s
    };
  }

  function fitMapToCity() {
    const canvas = document.getElementById("pause-map-canvas");
    const rect = canvas ? canvas.getBoundingClientRect() : { width: 720, height: 420 };
    const fit = getMapFitParams(rect.width || 720, rect.height || 420);
    mapState.panX = fit.cxWorld;
    mapState.panZ = fit.czWorld;
    mapState.zoom = 1.0;
    mapState.needsFit = false;
    renderPauseMap();
  }

  function centerMapOnPlayer() {
    const p = lastRadarSnap.playerPos || { x: -50, z: 0 };
    mapState.panX = p.x;
    mapState.panZ = p.z;
    if (mapState.zoom < 1.65) mapState.zoom = 1.85;
    mapState.needsFit = false;
    renderPauseMap();
  }

  function zoomPauseMap(factor, anchorX = null, anchorZ = null) {
    const prevZoom = mapState.zoom;
    const nextZoom = Math.max(0.65, Math.min(5.2, prevZoom * factor));
    if (anchorX !== null && anchorZ !== null) {
      const k = 1 - prevZoom / nextZoom;
      mapState.panX += (anchorX - mapState.panX) * k;
      mapState.panZ += (anchorZ - mapState.panZ) * k;
    }
    mapState.zoom = nextZoom;
    renderPauseMap();
  }

  function buildMapLegendHTML() {
    const pois = window.MissionsData?.RADAR_POIS || [];
    return `
      <div class="pm-legend-head">PONTOS DE INTERESSE</div>
      ${pois.map((p, i) => `
        <button class="pm-legend-row" type="button" data-legend-idx="${i}">
          <span class="pm-legend-dot"></span>
          <span class="pm-legend-name">${escapeHtml(p.label || p.name || "Local")}</span>
        </button>
      `).join("")}
      <div class="pm-legend-foot">Clica no mapa para marcar ou limpar a rota GPS.</div>
    `;
  }

  function toggleMapLegend(forceState = null) {
    mapState.showLegend = forceState !== null ? !!forceState : !mapState.showLegend;
    const leg = document.getElementById("pause-map-legend");
    const btn = document.getElementById("map-legend-btn");
    if (leg) {
      if (mapState.showLegend && !leg.innerHTML.trim()) leg.innerHTML = buildMapLegendHTML();
      leg.classList.toggle("open", mapState.showLegend);
      leg.querySelectorAll("[data-legend-idx]").forEach(el => {
        el.onclick = () => {
          const pois = window.MissionsData?.RADAR_POIS || [];
          const poi = pois[Number(el.dataset.legendIdx)];
          if (!poi) return;
          mapState.panX = poi.x;
          mapState.panZ = poi.z;
          mapState.zoom = Math.max(1.9, mapState.zoom);
          mapState.waypoint = { x: poi.x, z: poi.z, label: poi.label || poi.name || "Destino" };
          window.AudioEngine?.playUiClick?.();
          updateMapClearBtn();
          renderPauseMap();
        };
      });
    }
    if (btn) btn.classList.toggle("active", mapState.showLegend);
  }

  function updateMapClearBtn() {
    const btn = document.getElementById("map-clear-wp-btn");
    if (btn) btn.style.display = mapState.waypoint ? "inline-flex" : "none";
  }

  function bindPauseMapEvents() {
    const canvas = document.getElementById("pause-map-canvas");
    if (!canvas) return;

    document.getElementById("map-zoom-in-btn")?.addEventListener("click", () => {
      window.AudioEngine?.playUiClick?.();
      zoomPauseMap(1.28);
    });
    document.getElementById("map-zoom-out-btn")?.addEventListener("click", () => {
      window.AudioEngine?.playUiClick?.();
      zoomPauseMap(1 / 1.28);
    });
    document.getElementById("map-center-btn")?.addEventListener("click", () => {
      window.AudioEngine?.playUiClick?.();
      centerMapOnPlayer();
    });
    document.getElementById("map-fit-btn")?.addEventListener("click", () => {
      window.AudioEngine?.playUiClick?.();
      fitMapToCity();
    });
    document.getElementById("map-clear-wp-btn")?.addEventListener("click", () => {
      mapState.waypoint = null;
      window.AudioEngine?.playUiClick?.();
      updateMapClearBtn();
      renderPauseMap();
    });
    document.getElementById("map-legend-btn")?.addEventListener("click", () => {
      window.AudioEngine?.playUiClick?.();
      toggleMapLegend();
    });

    canvas.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      mapState.dragging = true;
      mapState.lastX = e.clientX;
      mapState.lastY = e.clientY;
      mapState.movedPx = 0;
    });

    window.addEventListener("mousemove", (e) => {
      if (!pauseOpen || activePauseTab !== "mapa") return;
      const rect = canvas.getBoundingClientRect();
      if (mapState.dragging) {
        const dx = e.clientX - mapState.lastX;
        const dy = e.clientY - mapState.lastY;
        mapState.lastX = e.clientX;
        mapState.lastY = e.clientY;
        mapState.movedPx += Math.hypot(dx, dy);
        const fit = getMapFitParams(rect.width || 720, rect.height || 420);
        const s = fit.baseScale * mapState.zoom;
        mapState.panX -= dx / s;
        mapState.panZ -= dy / s;
        mapState.needsFit = false;
        renderPauseMap();
      } else if (e.target === canvas) {
        mapState.hoverPos = mapScreenToWorld(e.clientX - rect.left, e.clientY - rect.top, canvas);
        renderPauseMap();
      }
    });

    window.addEventListener("mouseup", (e) => {
      if (!mapState.dragging) return;
      mapState.dragging = false;
      if (mapState.movedPx < 6 && e.target === canvas) {
        const rect = canvas.getBoundingClientRect();
        const wp = mapScreenToWorld(e.clientX - rect.left, e.clientY - rect.top, canvas);
        const pois = window.MissionsData?.RADAR_POIS || [];
        const nearPoi = pois.find(p => Math.hypot(p.x - wp.x, p.z - wp.z) < 22 / mapState.zoom);
        if (mapState.waypoint && Math.hypot(mapState.waypoint.x - wp.x, mapState.waypoint.z - wp.z) < 20 / mapState.zoom) {
          mapState.waypoint = null;
        } else {
          mapState.waypoint = nearPoi
            ? { x: nearPoi.x, z: nearPoi.z, label: nearPoi.label || nearPoi.name || "Destino" }
            : { x: wp.x, z: wp.z, label: "Marcador GPS" };
        }
        window.AudioEngine?.playUiClick?.();
        updateMapClearBtn();
        renderPauseMap();
      }
    });

    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const wp = mapScreenToWorld(e.clientX - rect.left, e.clientY - rect.top, canvas);
      zoomPauseMap(e.deltaY < 0 ? 1.18 : 1 / 1.18, wp.x, wp.z);
    }, { passive: false });

    canvas.addEventListener("mouseleave", () => {
      mapState.hoverPos = null;
      if (pauseOpen && activePauseTab === "mapa") renderPauseMap();
    });
  }

  function renderPauseMap() {
    const canvas = document.getElementById("pause-map-canvas");
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(320, Math.round(rect.width || 720));
    const cssH = Math.max(220, Math.round(rect.height || 420));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const fit = getMapFitParams(cssW, cssH);
    if (mapState.needsFit) {
      mapState.panX = fit.cxWorld;
      mapState.panZ = fit.czWorld;
      mapState.zoom = 1.0;
      mapState.needsFit = false;
    }

    const scale = fit.baseScale * mapState.zoom;
    const ctx = canvas.getContext("2d");
    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, cssW, cssH);

    const toScreen = (wx, wz) => ({
      x: cssW * 0.5 + (wx - mapState.panX) * scale,
      y: cssH * 0.5 + (wz - mapState.panZ) * scale
    });

    const mp = window.PinkStreetMasterplan;
    const fillPoly = (poly, fill, stroke = null, lw = 1) => {
      if (!poly || poly.length < 3) return;
      ctx.beginPath();
      const p0 = toScreen(poly[0][0], poly[0][1]);
      ctx.moveTo(p0.x, p0.y);
      for (let i = 1; i < poly.length; i++) {
        const pt = toScreen(poly[i][0], poly[i][1]);
        ctx.lineTo(pt.x, pt.y);
      }
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    };

    const drawRibbon = (st, color, borderColor = null, widthMult = 1) => {
      if (!st || !st.pts || st.pts.length < 2) return;
      ctx.beginPath();
      const p0 = toScreen(st.pts[0][0], st.pts[0][1]);
      ctx.moveTo(p0.x, p0.y);
      for (let i = 1; i < st.pts.length; i++) {
        const pt = toScreen(st.pts[i][0], st.pts[i][1]);
        ctx.lineTo(pt.x, pt.y);
      }
      if (st.closed) ctx.closePath();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const lw = Math.max(1.6, (st.width || 24) * scale * widthMult);
      if (borderColor) {
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = lw + 2.0;
        ctx.stroke();
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.stroke();
    };

    if (mp) {
      const landTL = toScreen(-496, -302);
      ctx.fillStyle = "#222429";
      ctx.fillRect(landTL.x, landTL.y, 892 * scale, 432 * scale);

      ctx.strokeStyle = "#484c55";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(landTL.x, landTL.y, 892 * scale, 432 * scale);

      if (mp.FOREST_VALLEY_POLY) fillPoly(mp.FOREST_VALLEY_POLY, "#1b3324", "#2f573d", 1.2);
      fillPoly(mp.BOARDWALK_POLY, "#2d3037", "#535863", 1.2);

      if (mp.PED_STROKES) {
        for (let i = 0; i < mp.PED_STROKES.length; i++) {
          drawRibbon(mp.PED_STROKES[i], "#5a5e67", "#141519");
        }
      }

      if (mp.PINK_STROKES) {
        for (let i = 0; i < mp.PINK_STROKES.length; i++) {
          drawRibbon(mp.PINK_STROKES[i], "#d9c2d0", "#111317");
        }
      }

      if (mp.ROAD_STROKES) {
        for (let i = 0; i < mp.ROAD_STROKES.length; i++) {
          drawRibbon(mp.ROAD_STROKES[i], "#c7cbd3", "#0b0c0e");
        }
        for (let i = 0; i < mp.ROAD_STROKES.length; i++) {
          drawRibbon(mp.ROAD_STROKES[i], "#696e78", null, 0.18);
        }
      }

      for (let i = 0; i < mp.BUILDINGS.length; i++) {
        const b = mp.BUILDINGS[i];
        if (b.type === "parking") fillPoly(b.poly, "#2b323d", "#0e1013", 1.0);
        else if (b.type === "hero_house") fillPoly(b.poly, "#494d57", "#000000", 1.2);
        else if (b.type === "bar" || b.type === "garage_only") fillPoly(b.poly, "#3e424b", "#000000", 1.1);
        else if (b.type === "kiosk") fillPoly(b.poly, "#4e535e", "#000000", 0.9);
        else fillPoly(b.poly, "#2e3138", "#121418", 0.8);
      }
    }

    const pPos = lastRadarSnap.playerPos || { x: -374.8, z: 48.0 };
    const stDisplay = window._pauseExtraState || {};
    const gpsTarget = mapState.waypoint || lastRadarSnap.targetPos;

    if (stDisplay.gpsRoute !== false && gpsTarget) {
      const a = toScreen(pPos.x, pPos.z);
      const b = toScreen(gpsTarget.x, gpsTarget.z);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 5.5;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.strokeStyle = "#ffa200";
      ctx.lineWidth = 3.0;
      ctx.stroke();
      ctx.restore();
    }

    const pois = window.MissionsData?.RADAR_POIS || [];
    let hoveredPoi = null;
    for (const poi of pois) {
      const sp = toScreen(poi.x, poi.z);
      if (sp.x < -30 || sp.x > cssW + 30 || sp.y < -30 || sp.y > cssH + 30) continue;
      ctx.save();
      ctx.translate(sp.x, sp.y);
      const iconScale = Math.max(0.85, Math.min(1.25, 0.8 + mapState.zoom * 0.14));
      ctx.scale(iconScale, iconScale);
      drawPoiSymbol(ctx, poi.icon);
      ctx.restore();

      if (mapState.hoverPos && Math.hypot(poi.x - mapState.hoverPos.x, poi.z - mapState.hoverPos.z) < 24 / mapState.zoom) {
        hoveredPoi = poi;
      }
    }

    if (lastRadarSnap.sideTarget) {
      const sp = toScreen(lastRadarSnap.sideTarget.x, lastRadarSnap.sideTarget.z);
      const sLetter = lastRadarSnap.sideTarget.letter || "?";
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.font = "700 18px Helvetica, Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 5;
      ctx.strokeText(sLetter, 0, 0);
      ctx.fillStyle = "#38bdf8";
      ctx.fillText(sLetter, 0, 0);
      ctx.restore();
    }

    if (lastRadarSnap.targetPos) {
      const tp = toScreen(lastRadarSnap.targetPos.x, lastRadarSnap.targetPos.z);
      const mLetter = lastRadarSnap.targetPos.letter || "M";
      ctx.save();
      ctx.translate(tp.x, tp.y);
      ctx.font = "700 18px Helvetica, Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 5;
      ctx.strokeText(mLetter, 0, 0);
      ctx.fillStyle = "#ffa200";
      ctx.fillText(mLetter, 0, 0);
      ctx.restore();
    }

    if (mapState.waypoint) {
      const wp = toScreen(mapState.waypoint.x, mapState.waypoint.z);
      ctx.save();
      ctx.translate(wp.x, wp.y);
      ctx.fillStyle = "#000000";
      ctx.strokeStyle = "#ffa200";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(9, 0);
      ctx.lineTo(0, 10);
      ctx.lineTo(-9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffa200";
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const pl = toScreen(pPos.x, pPos.z);
    ctx.save();
    ctx.translate(pl.x, pl.y);
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.fillStyle = "#000000";
    ctx.fill();
    ctx.strokeStyle = "#ffa200";
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.rotate(-(lastRadarSnap.bodyYaw || 0) - Math.PI);
    ctx.fillStyle = "#ffa200";
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(5.0, 5.0);
    ctx.lineTo(0, 2.2);
    ctx.lineTo(-5.0, 5.0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();

    const infoEl = document.getElementById("pause-map-info");
    if (infoEl) {
      if (hoveredPoi) {
        infoEl.textContent = hoveredPoi.label || hoveredPoi.name || "Local";
      } else if (mapState.waypoint) {
        const d = Math.round(Math.hypot(mapState.waypoint.x - pPos.x, mapState.waypoint.z - pPos.z));
        infoEl.textContent = `${mapState.waypoint.label || "Destino GPS"} · ${d}m`;
      } else if (mapState.hoverPos) {
        infoEl.textContent = `X ${Math.round(mapState.hoverPos.x)} · Z ${Math.round(mapState.hoverPos.z)} · Zoom ${mapState.zoom.toFixed(1)}×`;
      } else {
        infoEl.textContent = `${gameSnapshot.zone || "Pink Street · Cais do Sodré"} · ${mapState.zoom.toFixed(1)}×`;
      }
    }
  }

  // Radar circular acompanha SEMPRE a orientação do CORPO da personagem (bodyYaw), não a câmara!
  // Desenha diretamente a planta vetorial exata do PDF (880.4m × 644.0m) com estética clássica!
  function drawRadar(playerPos, bodyYaw, targetPos, vehicles = [], npcs = [], sideTarget = null, activeLocation = "exterior") {
    lastRadarSnap = {
      playerPos: { x: playerPos.x, y: playerPos.y || 0, z: playerPos.z },
      bodyYaw: bodyYaw || 0,
      targetPos: targetPos || null,
      sideTarget: sideTarget || null,
      vehicles: vehicles || []
    };
    if (pauseOpen && activePauseTab === "mapa") {
      const now = performance.now();
      if (now - lastMapRenderTs > 180) {
        lastMapRenderTs = now;
        renderPauseMap();
      }
    }

    const canvas = document.getElementById("radar-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const rot = bodyYaw + Math.PI;

    // Dentro de casa ou de um bar/discoteca, o minimapa desenha APENAS a planta do interior ativo (zero ruas/prédios exteriores!)
    if (activeLocation && activeLocation !== "exterior") {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#0e131a";
      ctx.fillRect(0, 0, w, h);

      const scaleInt = 4.2; // Zoom aproximado à planta interior (px/m)
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);

      const toLoc = (wx, wz) => ({ x: (wx - playerPos.x) * scaleInt, y: (wz - playerPos.z) * scaleInt });
      const drawRect = (x0, z0, x1, z1, fill, stroke = "#8fa0b5", lw = 1.6) => {
        const a = toLoc(x0, z0), b = toLoc(x1, z1);
        ctx.fillStyle = fill;
        ctx.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = lw;
          ctx.strokeRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
        }
      };
      const drawDoorDot = (wx, wz, color = "#facc15") => {
        const p = toLoc(wx, wz);
        ctx.fillStyle = color;
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      };
      const drawLbl = (wx, wz, text, col = "#d0dae6") => {
        const p = toLoc(wx, wz);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(-rot);
        ctx.font = "700 8px Helvetica, Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = col;
        ctx.fillText(text, 0, 0);
        ctx.restore();
      };

      if (activeLocation === "hero_house") {
        // HOME_OX = -350.62, HOME_OZ = 50.0 (3 Pisos: R/C · 1.º Direito T4 · 2.º Andar + Escada Quadrada)
        const OX = -350.62, OZ = 50.0;
        const py = playerPos.y || 0;
        if (py >= 6.8) {
          // 2.º Andar · Patamar PT2 + Escada Quadrada + Elevador + Porta Fechada
          drawRect(OX - 31.75, OZ - 3.65, OX - 21.95, OZ + 3.80, "#1f2937", "#9fb0c4", 2.0);
          drawRect(OX - 29.15, OZ - 1.15, OX - 26.85, OZ + 1.15, "#162030", "#38bdf8", 1.2); // Elevador
          drawRect(OX - 25.95, OZ - 3.65, OX - 22.05, OZ + 3.80, "#263244", "#5c6e85", 1.2); // Patamar 2
          drawDoorDot(OX - 24.65, OZ + 3.80, "#94a3b8"); // Porta fechada 2.º Andar
          drawLbl(OX - 28.0, OZ, "ELEV.", "#7dd3fc");
          drawLbl(OX - 24.0, OZ, "PT2");
          drawLbl(OX - 24.65, OZ + 2.5, "2.º FECH.", "#cbd5e1");
        } else if (py >= 2.2) {
          // 1.º Direito · Novo T4 Expandido (24.6 × 10.7 m) + Escada Quadrada + Elevador
          drawRect(OX - 46.55, OZ + 0.80, OX - 21.95, OZ + 11.50, "#1f2937", "#9fb0c4", 2.0);
          drawRect(OX - 31.75, OZ - 3.65, OX - 21.95, OZ + 3.80, "#222c3c", "#9fb0c4", 1.6); // Escadas + Patamar
          drawRect(OX - 29.15, OZ - 1.15, OX - 26.85, OZ + 1.15, "#162030", "#38bdf8", 1.2); // Elevador
          drawRect(OX - 46.55, OZ + 0.80, OX - 42.35, OZ + 6.00, "#24343d", "#5c6e85", 1.1); // CZ
          drawRect(OX - 42.35, OZ + 0.80, OX - 38.75, OZ + 3.80, "#233042", "#5c6e85", 1.1); // WC2
          drawRect(OX - 38.75, OZ + 0.80, OX - 35.15, OZ + 3.80, "#233042", "#5c6e85", 1.1); // WC1
          drawRect(OX - 35.15, OZ + 0.80, OX - 31.75, OZ + 3.80, "#2c2f3a", "#5c6e85", 1.1); // Arr.
          drawRect(OX - 46.55, OZ + 6.00, OX - 40.55, OZ + 11.50, "#332a24", "#7a6354", 1.1); // SL
          drawRect(OX - 40.55, OZ + 6.00, OX - 35.90, OZ + 11.50, "#263244", "#5c6e85", 1.1); // Q1
          drawRect(OX - 35.90, OZ + 6.00, OX - 31.25, OZ + 11.50, "#263244", "#5c6e85", 1.1); // Q2
          drawRect(OX - 31.25, OZ + 6.00, OX - 26.60, OZ + 11.50, "#263244", "#5c6e85", 1.1); // Q3
          drawRect(OX - 26.60, OZ + 6.00, OX - 21.95, OZ + 11.50, "#2a3044", "#818cf8", 1.2); // Q4 Nero
          drawRect(OX - 41.55, OZ + 8.70, OX - 40.75, OZ + 10.30, "#4a3320", "#f2b705", 1.1); // Piano
          drawDoorDot(OX - 28.0, OZ, "#38bdf8");
          drawLbl(OX - 44.4, OZ + 3.3, "COZ.");
          drawLbl(OX - 40.5, OZ + 2.2, "WC2");
          drawLbl(OX - 36.9, OZ + 2.2, "WC1");
          drawLbl(OX - 33.4, OZ + 2.2, "ARR");
          drawLbl(OX - 43.8, OZ + 8.8, "SALA");
          drawLbl(OX - 41.8, OZ + 10.6, "PIANO", "#facc15");
          drawLbl(OX - 38.2, OZ + 8.8, "Q1");
          drawLbl(OX - 33.6, OZ + 8.8, "Q2");
          drawLbl(OX - 28.9, OZ + 8.8, "Q3");
          drawLbl(OX - 24.3, OZ + 8.8, "Q4", "#c4b5fd");
          drawLbl(OX - 28.0, OZ - 1.9, "ELEV.", "#7dd3fc");
        } else {
          // R/C Átrio + Escada Quadrada + Elevador + Saída
          drawRect(OX - 33.72, OZ - 4.08, OX - 21.95, OZ + 4.08, "#26303d", "#9fb0c4", 2.0);
          drawRect(OX - 29.15, OZ - 1.15, OX - 26.85, OZ + 1.15, "#162030", "#38bdf8", 1.2);
          drawDoorDot(OX - 25.8, OZ, "#38bdf8"); // Elevador
          drawDoorDot(OX - 22.8, OZ, "#facc15"); // Saída para a Rua
          drawLbl(OX - 28.0, OZ - 1.9, "ELEV.", "#7dd3fc");
          drawLbl(OX - 23.4, OZ + 1.8, "SAÍDA", "#facc15");
        }
      } else if (activeLocation === "musicbox") {
        drawRect(-27.8, -20.4, -10.2, -5.1, "#241b1a", "#c98b5b", 2.0);
        drawRect(-23.4, -17.7, -14.6, -16.5, "#4a2c1c", "#f59e0b", 1.2); // Balcão
        drawRect(-14.3, -15.1, -10.9, -9.3, "#3b1d2f", "#ec4899", 1.2);  // Palco
        drawDoorDot(-19.0, -6.0, "#facc15");
        drawLbl(-19.0, -17.1, "BAR", "#fbbf24");
        drawLbl(-12.6, -12.2, "PALCO", "#f472b6");
        drawLbl(-19.0, -7.8, "SAÍDA", "#facc15");
      } else if (activeLocation === "beggar_house") {
        drawRect(149.4, 106.5, 161.4, 117.5, "#232830", "#94a3b8", 2.0);
        drawDoorDot(155.41, 116.1, "#facc15");
        drawLbl(155.4, 110.5, "PISTAS", "#facc15");
        drawLbl(155.4, 114.6, "SAÍDA", "#facc15");
      } else if (activeLocation === "tasca") {
        drawRect(194.8, 100.2, 212.8, 120.2, "#24221d", "#b59b78", 2.0);
        drawRect(206.5, 104.5, 209.2, 116.0, "#4a3822", "#f59e0b", 1.2);
        drawDoorDot(196.2, 110.2, "#facc15");
        drawLbl(207.8, 110.2, "BAR", "#fbbf24");
        drawLbl(198.2, 110.2, "SAÍDA", "#facc15");
      } else if (activeLocation === "elecuente") {
        const elYaw = 0.589049, elCos = Math.cos(elYaw), elSin = Math.sin(elYaw);
        const elW = (lx, lz) => [222.11 + lx * elCos + lz * elSin, -14.65 - lx * elSin + lz * elCos];
        const drawElPoly = (pts, fill, stroke, lw = 1.4) => {
          ctx.beginPath();
          pts.forEach(([lx, lz], i) => {
            const [wx, wz] = elW(lx, lz);
            const sx = (wx - playerPos.x) * scale, sy = (wz - playerPos.z) * scale;
            if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          });
          ctx.closePath();
          ctx.fillStyle = fill; ctx.fill();
          ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke();
        };
        drawElPoly([[-23.74, -13.9], [3.95, -13.9], [3.95, 13.9], [-23.74, 13.9]], "#1e1b29", "#c084fc", 2.0);
        if ((playerPos.y || 0) >= 3.8) {
          // 2.º Piso VIP + Bar VIP contínuo em L + Palco VIP
          drawElPoly([[-19.25, -9.25], [-18.25, -9.25], [-18.25, 5.75], [-19.25, 5.75]], "#173049", "#38bdf8", 1.2);
          drawElPoly([[-22.75, -9.25], [-18.25, -9.25], [-18.25, -8.25], [-22.75, -8.25]], "#173049", "#38bdf8", 1.2);
          drawElPoly([[-1.4, -7.5], [3.8, -7.5], [3.8, 5.5], [-1.4, 5.5]], "#3b1d2f", "#ec4899", 1.2);
          const [bx, bz] = elW(-18.7, -1.5); drawLbl(bx, bz, "BAR", "#7dd3fc");
          const [px, pz] = elW(1.2, -1.0); drawLbl(px, pz, "VIP", "#f472b6");
        } else {
          // R/C + Bar R/C contínuo em L + Escada VIP
          drawElPoly([[-18.35, -10.5], [-5.55, -10.5], [-5.55, -9.5], [-18.35, -9.5]], "#3a1e4d", "#c084fc", 1.2);
          drawElPoly([[-6.5, -12.5], [-5.55, -12.5], [-5.55, -9.5], [-6.5, -9.5]], "#3a1e4d", "#c084fc", 1.2);
          drawElPoly([[-15.62, 9.9], [-4.37, 9.9], [-4.37, 12.9], [-15.62, 12.9]], "#301638", "#f472b6", 1.1);
          const [bx, bz] = elW(-12.0, -10.0); drawLbl(bx, bz, "BAR", "#e9d5ff");
          const [ex, ez] = elW(-22.5, 0); drawLbl(ex, ez, "SAÍDA", "#facc15");
        }
      } else if (activeLocation === "cctv_room") {
        drawRect(217.0, -18.0, 227.0, -10.0, "#1d2128", "#64748b", 2.0);
        drawRect(220.6, -16.95, 223.4, -15.98, "#2a231e", "#f2b705", 1.2); // Secretária principal
        drawRect(220.8, -16.70, 223.2, -16.45, "#0f172a", "#38bdf8", 1.0); // 6 monitores
        drawRect(217.65, -17.35, 218.85, -16.15, "#111827", "#22c55e", 1.2); // Servidor quadrado NW
        drawRect(217.4, -15.0, 218.3, -12.9, "#2a231e", "#94a3b8", 1.0); // Posto Oeste
        drawRect(225.7, -15.2, 226.6, -13.1, "#2a231e", "#94a3b8", 1.0); // Posto Este
        drawRect(217.4, -12.2, 218.1, -10.6, "#323740", "#94a3b8", 1.0); // Bancada café
        drawRect(218.95, -11.85, 220.35, -11.05, "#2b2119", "#fbbf24", 1.0); // Mesa de pausa
        drawRect(224.87, -17.58, 226.67, -16.46, "#323740", "#94a3b8", 1.0); // Arquivo + estante NE
        drawRect(226.17, -11.88, 226.67, -10.82, "#323740", "#94a3b8", 1.0); // Cacifos SE
        drawRect(224.45, -10.90, 225.25, -10.34, "#323740", "#94a3b8", 1.0); // Impressora SE
        drawDoorDot(222.0, -10.65, "#facc15");
        drawLbl(222.0, -16.5, "MONITORES", "#7dd3fc");
        drawLbl(218.25, -16.75, "SRV", "#4ade80");
        drawLbl(219.65, -11.45, "CAFÉ", "#fcd34d");
        drawLbl(222.0, -11.5, "SAÍDA", "#facc15");
      } else {
        // Fallback genérico centrado (Pensão Amor)
        const rHalf = 9;
        drawRect(playerPos.x - rHalf, playerPos.z - rHalf, playerPos.x + rHalf, playerPos.z + rHalf, "#1e1b29", "#c084fc", 2.0);
        drawLbl(playerPos.x, playerPos.z - rHalf + 2.5, "BAR", "#e9d5ff");
      }

      // Rosa do Norte no bordo superior
      ctx.save();
      ctx.translate(0, -61);
      ctx.rotate(-rot);
      ctx.font = "400 13px Helvetica, Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 4.0;
      ctx.strokeText("N", 0, 0.8);
      ctx.fillStyle = "#ffffff";
      ctx.fillText("N", 0, 0.8);
      ctx.restore();

      ctx.restore();

      // Seta do jogador no centro
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 7.5);
      ctx.lineTo(cx + 5.8, cy + 5.8);
      ctx.lineTo(cx, cy + 2.4);
      ctx.lineTo(cx - 5.8, cy + 5.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return;
    }

    const mp = window.PinkStreetMasterplan;
    const scale = mp ? 0.28 : 0.72; // px por metro (mostra ~240m de raio na planta oficial 880×644m!)

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#223447"; // Rio Tejo envolvente
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    const toLocal = (wx, wz) => ({
      x: (wx - playerPos.x) * scale,
      y: (wz - playerPos.z) * scale
    });

    const fillPoly = (poly, fill, stroke = null, lw = 1) => {
      if (!poly || poly.length < 3) return;
      ctx.beginPath();
      const p0 = toLocal(poly[0][0], poly[0][1]);
      ctx.moveTo(p0.x, p0.y);
      for (let i = 1; i < poly.length; i++) {
        const pt = toLocal(poly[i][0], poly[i][1]);
        ctx.lineTo(pt.x, pt.y);
      }
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    };

    const drawStrokeRibbon = (st, color, borderColor = null) => {
      if (!st || !st.pts || st.pts.length < 2) return;
      ctx.beginPath();
      const p0 = toLocal(st.pts[0][0], st.pts[0][1]);
      ctx.moveTo(p0.x, p0.y);
      for (let i = 1; i < st.pts.length; i++) {
        const pt = toLocal(st.pts[i][0], st.pts[i][1]);
        ctx.lineTo(pt.x, pt.y);
      }
      if (st.closed) ctx.closePath();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const lw = Math.max(1.5, (st.width || 28) * scale);
      if (borderColor) {
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = lw + 2.2;
        ctx.stroke();
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.stroke();
    };

    if (mp) {
      const landTL = toLocal(-496, -302);
      ctx.fillStyle = "#353942";
      ctx.fillRect(landTL.x, landTL.y, 892 * scale, 432 * scale);

      if (mp.FOREST_VALLEY_POLY) fillPoly(mp.FOREST_VALLEY_POLY, "#1f3d28", "#122417", 1.2);
      fillPoly(mp.BOARDWALK_POLY, "#4c463d", "#181a1e", 1.2);

      if (mp.PED_STROKES) {
        for (let i = 0; i < mp.PED_STROKES.length; i++) {
          drawStrokeRibbon(mp.PED_STROKES[i], "#7d7452", null);
        }
      }

      if (mp.PINK_STROKES) {
        for (let i = 0; i < mp.PINK_STROKES.length; i++) {
          drawStrokeRibbon(mp.PINK_STROKES[i], "#ec4899", "#181a1e");
        }
      }

      if (mp.ROAD_STROKES) {
        for (let i = 0; i < mp.ROAD_STROKES.length; i++) {
          drawStrokeRibbon(mp.ROAD_STROKES[i], "#646972", "#181a1e");
        }
        ctx.save();
        for (let i = 0; i < mp.ROAD_STROKES.length; i++) {
          const st = mp.ROAD_STROKES[i];
          const pts = st.pts || [];
          const cnt = st.closed ? pts.length : pts.length - 1;
          for (let k = 0; k < cnt; k++) {
            const a = toLocal(pts[k][0], pts[k][1]);
            const b = toLocal(pts[(k + 1) % pts.length][0], pts[(k + 1) % pts.length][1]);
            const lanes = (st.segLanes && st.segLanes[k]) || 2;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.setLineDash(lanes === 4 ? [] : [2.5, 2.5]);
            ctx.strokeStyle = lanes === 4 ? "rgba(232,184,40,0.85)" : "rgba(232,184,40,0.55)";
            ctx.lineWidth = lanes === 4 ? 1.2 : 0.75;
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      for (let i = 0; i < mp.BUILDINGS.length; i++) {
        const b = mp.BUILDINGS[i];
        if (b.type === "parking") fillPoly(b.poly, "#3a4d60", "#181a1e", 1.0);
        else if (b.type === "kiosk") fillPoly(b.poly, "#314b70", "#181a1e", 0.8);
        else if (b.type === "hero_house") fillPoly(b.poly, "#3d4670", "#12151a", 1.1);
        else if (b.type === "bar") fillPoly(b.poly, "#5c3b36", "#12151a", 1.0);
        else if (b.type === "garage_only") fillPoly(b.poly, "#395240", "#12151a", 1.0);
        else fillPoly(b.poly, "#2a2e35", "#181a1e", 0.7);
      }
    }

    const gpsDest = mapState.waypoint || targetPos;
    if ((window._pauseExtraState?.gpsRoute !== false) && gpsDest) {
      const gp = toLocal(gpsDest.x, gpsDest.z);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(gp.x, gp.y);
      ctx.strokeStyle = "rgba(255, 162, 0, 0.85)";
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = "rgba(225,230,238,0.62)";
    for (const v of vehicles) {
      const p = toLocal(v.x, v.z);
      if (p.x * p.x + p.y * p.y > 68 * 68) continue;
      ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }

    for (const poi of window.MissionsData.RADAR_POIS) {
      let lx = (poi.x - playerPos.x) * scale;
      let ly = (poi.z - playerPos.z) * scale;
      const dist = Math.hypot(lx, ly);
      const maxR = 60;
      if (dist > maxR) {
        lx = (lx / dist) * maxR;
        ly = (ly / dist) * maxR;
      }
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(-rot);
      drawPoiSymbol(ctx, poi.icon);
      ctx.restore();
    }

    if (mapState.waypoint) {
      let wx = (mapState.waypoint.x - playerPos.x) * scale;
      let wy = (mapState.waypoint.z - playerPos.z) * scale;
      const wd = Math.hypot(wx, wy);
      if (wd > 60) {
        wx = (wx / wd) * 60;
        wy = (wy / wd) * 60;
      }
      ctx.save();
      ctx.translate(wx, wy);
      ctx.fillStyle = "#000000";
      ctx.strokeStyle = "#ffa200";
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(0, -5.5);
      ctx.lineTo(5.5, 0);
      ctx.lineTo(0, 5.5);
      ctx.lineTo(-5.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (sideTarget) {
      let sx = (sideTarget.x - playerPos.x) * scale;
      let sy = (sideTarget.z - playerPos.z) * scale;
      const sd = Math.hypot(sx, sy);
      if (sd > 60) {
        sx = (sx / sd) * 60;
        sy = (sy / sd) * 60;
      }
      const sLetter = sideTarget.letter || "?";
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(-rot);
      ctx.lineJoin = "round";
      ctx.font = "700 16px Helvetica, Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 4.6;
      ctx.strokeText(sLetter, 0, 1);
      ctx.fillStyle = "#38bdf8";
      ctx.fillText(sLetter, 0, 1);
      ctx.restore();
    }

    if (targetPos) {
      let tx = (targetPos.x - playerPos.x) * scale;
      let ty = (targetPos.z - playerPos.z) * scale;
      const td = Math.hypot(tx, ty);
      if (td > 60) {
        tx = (tx / td) * 60;
        ty = (ty / td) * 60;
      }
      const mLetter = targetPos.letter || "M";
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(-rot);
      ctx.lineJoin = "round";
      ctx.font = "700 17px Helvetica, Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 4.8;
      ctx.strokeText(mLetter, 0, 1);
      ctx.fillStyle = "#f2b705";
      ctx.fillText(mLetter, 0, 1);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(0, -61);
    ctx.rotate(-rot);
    ctx.lineJoin = "round";
    ctx.font = "400 13px Helvetica, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 4.0;
    ctx.strokeText("N", 0, 0.8);
    ctx.fillStyle = "#ffffff";
    ctx.fillText("N", 0, 0.8);
    ctx.restore();

    ctx.restore();

    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 7.5);
    ctx.lineTo(cx + 5.8, cy + 5.8);
    ctx.lineTo(cx, cy + 2.4);
    ctx.lineTo(cx - 5.8, cy + 5.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function updateGameSnapshot(info = {}) {
    Object.assign(gameSnapshot, info);
    if (pauseOpen) {
      updatePauseFooterClock();
      if (activePauseTab === "estatisticas") renderStatsPanel();
    }
  }

  function showWebGLError(detail) {
    document.getElementById("hud-layer")?.classList.remove("visible");
    const startEl = document.getElementById("start-screen");
    if (startEl) { startEl.classList.add("hidden"); startEl.style.display = "none"; }
    const msgEl = document.getElementById("webgl-error-msg");
    if (msgEl && detail) msgEl.textContent = detail;
    document.getElementById("webgl-error-panel")?.classList.add("visible");
    setLoading(null);
  }

  let _lastCoordsStr = "";
  function updateCoords(x, y, z, zoneName = "") {
    const el = document.getElementById("hud-coords");
    if (!el) return;
    const zPart = zoneName ? `  ·  ${zoneName}` : "";
    const txt = `X ${Number(x).toFixed(1)}  Y ${Number(y).toFixed(1)}  Z ${Number(z).toFixed(1)}${zPart}`;
    if (txt !== _lastCoordsStr) {
      _lastCoordsStr = txt;
      el.textContent = txt;
    }
  }

  // --- Wanted Stars (PSP 0..5), Auto-Save, Rádio & Modal de Compras (só nome + €) ---
  let autoSaveTimer = null;
  function showAutoSave(label = "GUARDADO") {
    const el = document.getElementById("hud-autosave-badge");
    const txt = document.getElementById("hud-autosave-txt");
    if (!el) return;
    if (txt) txt.textContent = label || "GUARDADO";
    el.classList.add("visible");
    if (autoSaveTimer) clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => el.classList.remove("visible"), 2400);
  }

  let lastWantedLv = -1;
  let lastWantedChasing = null;
  function setWantedLevel(level, chasing = false) {
    const lv = Math.max(0, Math.min(5, Math.round(level || 0)));
    const isChasing = !!(chasing || lv >= 3);
    if (lv === lastWantedLv && isChasing === lastWantedChasing) return;
    lastWantedLv = lv;
    lastWantedChasing = isChasing;
    const box = document.getElementById("hud-wanted");
    if (!box) return;
    box.classList.toggle("visible", lv > 0);
    box.classList.toggle("chasing", isChasing && lv > 0);
    if (lv <= 0) {
      box.innerHTML = "";
      return;
    }
    let html = "";
    for (let i = 1; i <= 5; i++) {
      html += `<span class="wanted-star${i <= lv ? " active" : ""}">★</span>`;
    }
    box.innerHTML = html;
  }

  let radioBannerTimer = null;
  function showRadioBanner(name, sub = "") {
    const el = document.getElementById("hud-radio-banner");
    const nm = document.getElementById("radio-banner-name");
    const sb = document.getElementById("radio-banner-sub");
    if (!el) return;
    if (nm) nm.textContent = name || "Rádio Desligado";
    if (sb) sb.textContent = sub || "";
    el.classList.add("visible");
    if (radioBannerTimer) clearTimeout(radioBannerTimer);
    radioBannerTimer = setTimeout(() => el.classList.remove("visible"), 3200);
  }

  function updateSpeedoRadio(text) {
    lastRadioText = text || "";
    const el = document.getElementById("speedo-radio");
    const radioKey = isPadPromptActive() ? getPadButtonMap().radio : "R";
    if (el) el.textContent = text ? `📻 ${text} · [${radioKey}]` : `📻 RÁDIO DESLIGADO · [${radioKey}]`;
  }

  const shopState = { open: false, items: [], selectedIdx: 0, onBuy: null, onClose: null, listenerBound: false };

  function syncShopSelection() {
    const listEl = document.getElementById("shop-items-list");
    if (!listEl) return;
    const rows = Array.from(listEl.querySelectorAll(".shop-item-row"));
    if (!rows.length) return;
    shopState.selectedIdx = ((shopState.selectedIdx % rows.length) + rows.length) % rows.length;
    rows.forEach((btn, i) => {
      btn.classList.toggle("selected", i === shopState.selectedIdx);
      if (i === shopState.selectedIdx) {
        try { btn.scrollIntoView({ block: "nearest" }); } catch (_) {}
      }
    });
  }

  function moveShopSelection(delta) {
    if (!shopState.open || !shopState.items.length) return;
    shopState.selectedIdx = (shopState.selectedIdx + delta + shopState.items.length) % shopState.items.length;
    syncShopSelection();
    window.AudioEngine?.playUiClick?.();
  }

  function confirmShopSelection() {
    if (!shopState.open || !shopState.items.length) return;
    const it = shopState.items[shopState.selectedIdx];
    if (it && shopState.onBuy) shopState.onBuy(it);
  }

  const elevatorState = { open: false, currentFloor: 1, selectedIdx: 1, onPick: null, listenerBound: false };
  const ELEVATOR_FLOORS = [
    { floor: 2, label: "2.º" },
    { floor: 1, label: "1.º" },
    { floor: 0, label: "R/C" }
  ];

  function ensureElevatorModal() {
    let modal = document.getElementById("elevator-modal");
    if (modal) return modal;
    modal = document.createElement("div");
    modal.id = "elevator-modal";
    modal.style.cssText = "position:fixed;inset:0;z-index:940;display:none;align-items:center;justify-content:center;background:rgba(8,10,14,0.48);font-family:Helvetica,Arial,sans-serif;";
    modal.innerHTML = `<div style="min-width:130px;background:#101318;border:1.5px solid #2f3542;border-radius:10px;padding:10px;box-shadow:0 20px 50px rgba(0,0,0,0.65);color:#f8fafc;">
      <div id="elevator-floors-list" style="display:flex;flex-direction:column;gap:8px;"></div>
    </div>`;
    document.body.appendChild(modal);
    return modal;
  }

  function syncElevatorSelection() {
    const list = document.getElementById("elevator-floors-list");
    if (!list) return;
    Array.from(list.children).forEach((btn, idx) => {
      const f = ELEVATOR_FLOORS[idx];
      const isSel = idx === elevatorState.selectedIdx;
      const isCur = f && f.floor === elevatorState.currentFloor;
      btn.style.borderColor = isSel ? "#f2b705" : "#2f3542";
      btn.style.background = isCur ? "#f2b705" : "#171c24";
      btn.style.color = isCur ? "#0b0e14" : "#f8fafc";
    });
  }

  function moveElevatorSelection(delta) {
    if (!elevatorState.open) return;
    elevatorState.selectedIdx = (elevatorState.selectedIdx + delta + ELEVATOR_FLOORS.length) % ELEVATOR_FLOORS.length;
    syncElevatorSelection();
  }

  function confirmElevatorSelection() {
    if (!elevatorState.open) return;
    const f = ELEVATOR_FLOORS[elevatorState.selectedIdx];
    const cb = elevatorState.onPick;
    closeElevatorMenu(true);
    if (f && cb) cb(f.floor);
  }

  function closeElevatorMenu(silent = false) {
    const modal = document.getElementById("elevator-modal");
    elevatorState.open = false;
    elevatorState.onPick = null;
    if (modal) modal.style.display = "none";
  }

  function openElevatorMenu(currentFloor = 1, onPick = null) {
    const modal = ensureElevatorModal();
    if (pauseOpen) setPause(false);
    closeShop(true);
    if (document.pointerLockElement) {
      try { document.exitPointerLock?.(); } catch (_) {}
    }
    elevatorState.open = true;
    elevatorState.currentFloor = Math.max(0, Math.min(2, currentFloor | 0));
    elevatorState.selectedIdx = Math.max(0, ELEVATOR_FLOORS.findIndex(f => f.floor === elevatorState.currentFloor));
    elevatorState.onPick = onPick;

    if (!elevatorState.listenerBound) {
      elevatorState.listenerBound = true;
      modal.addEventListener("click", (e) => { if (e.target === modal) closeElevatorMenu(); });
      window.addEventListener("keydown", (e) => {
        if (!elevatorState.open) return;
        if (e.code === "Escape" || e.code === "KeyE") {
          e.preventDefault(); e.stopImmediatePropagation(); closeElevatorMenu(); return;
        }
        if (e.code === "ArrowUp" || e.code === "ArrowLeft" || e.code === "KeyW") {
          e.preventDefault(); e.stopImmediatePropagation(); moveElevatorSelection(-1); return;
        }
        if (e.code === "ArrowDown" || e.code === "ArrowRight" || e.code === "KeyS") {
          e.preventDefault(); e.stopImmediatePropagation(); moveElevatorSelection(1); return;
        }
        if (e.code === "Enter" || e.code === "Space") {
          e.preventDefault(); e.stopImmediatePropagation(); confirmElevatorSelection(); return;
        }
        if (e.code === "Digit1" || e.code === "Digit2" || e.code === "Digit3") {
          const targetFloor = Number(e.code.slice(-1)) - 1;
          const idx = ELEVATOR_FLOORS.findIndex(f => f.floor === targetFloor);
          if (idx >= 0) elevatorState.selectedIdx = idx;
          e.preventDefault(); e.stopImmediatePropagation(); confirmElevatorSelection();
        }
      }, true);
    }

    const list = document.getElementById("elevator-floors-list");
    list.innerHTML = "";
    ELEVATOR_FLOORS.forEach((f, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.style.cssText = "width:100%;padding:10px 26px;border-radius:7px;border:2px solid #2f3542;background:#171c24;color:#f8fafc;font-size:18px;font-weight:800;cursor:pointer;text-align:center;";
      btn.textContent = f.label;
      btn.addEventListener("mouseenter", () => { elevatorState.selectedIdx = idx; syncElevatorSelection(); });
      btn.addEventListener("click", () => { elevatorState.selectedIdx = idx; confirmElevatorSelection(); });
      list.appendChild(btn);
    });
    syncElevatorSelection();
    modal.style.display = "flex";
  }

  function handleGamepadMenu(action) {
    if (elevatorState.open) {
      if (action === "up" || action === "left") moveElevatorSelection(-1);
      else if (action === "down" || action === "right") moveElevatorSelection(1);
      else if (action === "confirm") confirmElevatorSelection();
      else if (action === "cancel") closeElevatorMenu();
      return true;
    }
    if (keypadState.open) {
      if (action === "up") moveKeypadSelection(0, -1);
      else if (action === "down") moveKeypadSelection(0, 1);
      else if (action === "left") moveKeypadSelection(-1, 0);
      else if (action === "right") moveKeypadSelection(1, 0);
      else if (action === "confirm") {
        const btns = Array.from(document.querySelectorAll("#keypad-grid button[data-kp]"));
        const btn = btns[keypadState.selectedIdx];
        if (btn) submitKeypadKey(btn.getAttribute("data-kp"));
      } else if (action === "cancel") closeKeypad();
      return true;
    }
    if (videoclipState.open) {
      if (action === "confirm" || action === "cancel") {
        document.getElementById("videoclip-continue-btn")?.click();
      }
      return true;
    }
    if (shopState.open) {
      if (action === "up") moveShopSelection(-1);
      else if (action === "down") moveShopSelection(1);
      else if (action === "confirm") confirmShopSelection();
      else if (action === "cancel") closeShop();
      return true;
    }
    if (!pauseOpen || liveEditorMode) return false;
    const pinPage = document.getElementById("editor-pin-page");
    if (action === "cancel") {
      if (pinPage && pinPage.classList.contains("open")) closeEditorGate();
      else setPause(false);
      return true;
    }
    const keyMap = {
      up: "ArrowUp",
      down: "ArrowDown",
      left: "ArrowLeft",
      right: "ArrowRight",
      confirm: "Enter",
      tabPrev: "KeyQ",
      tabNext: "KeyE",
      subtab: "Tab"
    };
    const code = keyMap[action];
    if (code) {
      window.dispatchEvent(new KeyboardEvent("keydown", { code, key: code, bubbles: true, cancelable: true }));
      return true;
    }
    return false;
  }

  function updateShopMoney(amount) {
    const el = document.getElementById("shop-modal-money");
    if (el) el.textContent = `€${Math.max(0, Math.round(amount || 0))}`;
  }

  function closeShop(silent = false) {
    const modal = document.getElementById("shop-modal");
    document.body.classList.remove("shop-active");
    if (!shopState.open && !modal?.classList.contains("visible")) return;
    shopState.open = false;
    modal?.classList.remove("visible");
    const cb = shopState.onClose;
    shopState.items = [];
    shopState.onBuy = null;
    shopState.onClose = null;
    if (!silent && cb) cb();
  }

  function openShop({ title = "Balcão", money = 0, items = [], onBuy = null, onClose = null } = {}) {
    const modal = document.getElementById("shop-modal");
    const titleEl = document.getElementById("shop-modal-title");
    const listEl = document.getElementById("shop-items-list");
    if (!modal || !listEl) return;
    if (pauseOpen) setPause(false);
    document.body.classList.add("shop-active");

    if (!shopState.listenerBound) {
      shopState.listenerBound = true;
      document.getElementById("shop-close-btn")?.addEventListener("click", () => closeShop());
      modal.addEventListener("click", (e) => { if (e.target === modal) closeShop(); });
      window.addEventListener("keydown", (e) => {
        if (!shopState.open) return;
        if (e.code === "Escape" || e.code === "KeyE") {
          e.preventDefault();
          e.stopImmediatePropagation();
          closeShop();
          return;
        }
        if (e.code === "ArrowUp" || e.code === "ArrowDown") {
          e.preventDefault();
          e.stopImmediatePropagation();
          moveShopSelection(e.code === "ArrowDown" ? 1 : -1);
          return;
        }
        if (e.code === "Enter" || e.code === "Space") {
          e.preventDefault();
          e.stopImmediatePropagation();
          confirmShopSelection();
          return;
        }
        if (/^Digit[1-9]$/.test(e.code)) {
          const idx = Number(e.code.slice(-1)) - 1;
          const it = shopState.items[idx];
          if (it && shopState.onBuy) {
            e.preventDefault();
            e.stopImmediatePropagation();
            shopState.onBuy(it);
          }
        }
      }, true);
    }

    if (document.pointerLockElement) {
      try { document.exitPointerLock?.(); } catch (_) {}
    }

    shopState.open = true;
    shopState.items = Array.isArray(items) ? items.slice() : [];
    shopState.selectedIdx = 0;
    shopState.onBuy = onBuy;
    shopState.onClose = onClose;

    if (titleEl) titleEl.textContent = title;
    updateShopMoney(money);
    // Mostra o ícone monocromático, o nome do artigo e o preço (€)
    listEl.innerHTML = "";
    shopState.items.forEach((item, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "shop-item-row" + (idx === 0 ? " selected" : "");
      const iconHtml = item.icon ? `<img class="shop-item-icon" src="${escapeHtml(item.icon)}" alt="">` : "";
      btn.innerHTML = `<span class="shop-item-left">${iconHtml}<span class="shop-item-name">${escapeHtml(item.name)}</span></span><span class="shop-item-price">€${Math.round(item.price || 0)}</span>`;
      btn.addEventListener("mouseenter", () => {
        shopState.selectedIdx = idx;
        syncShopSelection();
      });
      btn.addEventListener("click", () => {
        shopState.selectedIdx = idx;
        if (shopState.onBuy) shopState.onBuy(item);
      });
      listEl.appendChild(btn);
    });
    modal.classList.add("visible");
  }

  function showMissionToast(title, detail) {
    const msg = detail ? `${title}: ${detail}` : String(title || "");
    pushEventHistory(title || "História", detail || title);
    showFeedback(msg, "ok", true);
  }

  let lightningTimer = null;
  function triggerLightningFlash(durationMs = 450) {
    const el = document.getElementById("lightning-flash-overlay");
    if (!el) return;
    el.classList.remove("active");
    void el.offsetWidth;
    el.classList.add("active");
    if (lightningTimer) clearTimeout(lightningTimer);
    lightningTimer = setTimeout(() => el.classList.remove("active"), Math.max(220, durationMs));
  }

  function setStakeoutProgress(pct, label = "A vigiar o Mendigo de carro...") {
    const box = document.getElementById("stakeout-hud");
    const lbl = document.getElementById("stakeout-label");
    const fill = document.getElementById("stakeout-fill");
    if (!box) return;
    if (pct === null || pct === undefined) {
      box.classList.remove("visible");
      return;
    }
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    if (lbl) lbl.textContent = `${label} · ${clamped}%`;
    if (fill) fill.style.width = `${clamped}%`;
    box.classList.add("visible");
  }

  const keypadState = { open: false, expected: "4105", entered: "", selectedIdx: 0, onSuccess: null, listenerBound: false };

  function syncKeypadSelection() {
    const btns = Array.from(document.querySelectorAll("#keypad-grid button[data-kp]"));
    btns.forEach((btn, idx) => {
      const sel = idx === keypadState.selectedIdx;
      btn.style.borderColor = sel ? "#f2b705" : "";
      btn.style.background = sel ? "rgba(242,183,5,0.25)" : "";
      btn.style.outline = sel ? "2px solid #f2b705" : "";
    });
  }

  function moveKeypadSelection(dx, dy) {
    if (!keypadState.open) return;
    let col = keypadState.selectedIdx % 3;
    let row = Math.floor(keypadState.selectedIdx / 3);
    col = (col + dx + 3) % 3;
    row = (row + dy + 4) % 4;
    keypadState.selectedIdx = row * 3 + col;
    syncKeypadSelection();
  }

  function updateKeypadDisplay() {
    const disp = document.getElementById("keypad-display");
    if (!disp) return;
    const pad = keypadState.entered.padEnd(4, "_").split("").join(" ");
    disp.textContent = pad;
  }

  function closeKeypad() {
    keypadState.open = false;
    keypadState.entered = "";
    keypadState.onSuccess = null;
    document.getElementById("keypad-modal")?.classList.remove("visible");
  }

  function submitKeypadKey(k) {
    if (!keypadState.open) return;
    const status = document.getElementById("keypad-status");
    const card = document.getElementById("keypad-card");
    if (k === "clr") {
      keypadState.entered = "";
      if (status) status.textContent = "";
      updateKeypadDisplay();
      window.AudioEngine?.playKeypadBeep?.("key");
      return;
    }
    if (k === "ok") {
      if (keypadState.entered === keypadState.expected) {
        const cb = keypadState.onSuccess;
        closeKeypad();
        if (cb) cb();
      } else {
        if (status) status.textContent = "Código incorreto — verifica o papel do mendigo.";
        if (card) {
          card.classList.remove("shake");
          void card.offsetWidth;
          card.classList.add("shake");
        }
        keypadState.entered = "";
        updateKeypadDisplay();
        window.AudioEngine?.playKeypadBeep?.("err");
      }
      return;
    }
    if (/^\d$/.test(k) && keypadState.entered.length < 4) {
      keypadState.entered += k;
      if (status) status.textContent = "";
      updateKeypadDisplay();
      window.AudioEngine?.playKeypadBeep?.("key");
      if (keypadState.entered.length === 4 && keypadState.entered === keypadState.expected) {
        setTimeout(() => { if (keypadState.open) submitKeypadKey("ok"); }, 180);
      }
    }
  }

  function openKeypad({ title = "Porta N.º 31", hint = "", expected = "4105", onSuccess = null } = {}) {
    const modal = document.getElementById("keypad-modal");
    if (!modal) return;
    if (!keypadState.listenerBound) {
      keypadState.listenerBound = true;
      document.getElementById("keypad-close-btn")?.addEventListener("click", closeKeypad);
      modal.addEventListener("click", (e) => { if (e.target === modal) closeKeypad(); });
      document.getElementById("keypad-grid")?.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-kp]");
        if (btn) submitKeypadKey(btn.getAttribute("data-kp"));
      });
      window.addEventListener("keydown", (e) => {
        if (!keypadState.open) return;
        if (e.code === "Escape" || e.code === "KeyE") {
          e.preventDefault(); e.stopImmediatePropagation(); closeKeypad(); return;
        }
        if (e.code === "Backspace") {
          e.preventDefault(); e.stopImmediatePropagation(); submitKeypadKey("clr"); return;
        }
        if (e.code === "Enter" || e.code === "NumpadEnter") {
          e.preventDefault(); e.stopImmediatePropagation(); submitKeypadKey("ok"); return;
        }
        if (/^[0-9]$/.test(e.key)) {
          e.preventDefault(); e.stopImmediatePropagation(); submitKeypadKey(e.key);
        }
      }, true);
    }
    if (document.pointerLockElement) {
      try { document.exitPointerLock?.(); } catch (_) {}
    }
    keypadState.open = true;
    keypadState.expected = String(expected || "4105");
    keypadState.entered = "";
    keypadState.selectedIdx = 0;
    keypadState.onSuccess = onSuccess;
    const tEl = document.getElementById("keypad-title");
    const hEl = document.getElementById("keypad-hint");
    const stEl = document.getElementById("keypad-status");
    if (tEl) tEl.textContent = title;
    if (hEl) hEl.textContent = hint;
    if (stEl) stEl.textContent = "";
    updateKeypadDisplay();
    syncKeypadSelection();
    modal.classList.add("visible");
  }

  const qrState = { open: false, listenerBound: false };

  function closeQrPoster() {
    qrState.open = false;
    document.getElementById("qr-poster-modal")?.classList.remove("visible");
  }

  function openQrPoster({ dataUrl, handle, url, spotName, foundCount, totalCount } = {}) {
    const modal = document.getElementById("qr-poster-modal");
    if (!modal) return;
    if (!qrState.listenerBound) {
      qrState.listenerBound = true;
      document.getElementById("qr-close-btn")?.addEventListener("click", closeQrPoster);
      modal.addEventListener("click", (e) => { if (e.target === modal) closeQrPoster(); });
      window.addEventListener("keydown", (e) => {
        if (!qrState.open) return;
        if (e.code === "Escape" || e.code === "KeyE" || e.code === "Space" || e.code === "Enter") {
          e.preventDefault(); e.stopImmediatePropagation(); closeQrPoster();
        }
      }, true);
    }
    if (document.pointerLockElement) {
      try { document.exitPointerLock?.(); } catch (_) {}
    }
    qrState.open = true;
    const imgEl = document.getElementById("qr-poster-img");
    const spEl = document.getElementById("qr-poster-spot");
    const cntEl = document.getElementById("qr-poster-count");
    const hEl = document.getElementById("qr-poster-handle");
    const lnkEl = document.getElementById("qr-poster-link");
    if (imgEl && dataUrl) imgEl.src = dataUrl;
    if (spEl) spEl.textContent = spotName || "Cartaz de Rua";
    if (cntEl) cntEl.textContent = `Cartazes QR: ${foundCount || 1}/${totalCount || 10}`;
    if (hEl) hEl.textContent = handle || "@odiopuronomeupeito";
    if (lnkEl && url) lnkEl.href = url;
    modal.classList.add("visible");
  }

  const videoclipState = { open: false, onContinue: null, listenerBound: false };

  function closeVideoclipCut() {
    videoclipState.open = false;
    document.getElementById("videoclip-cut-overlay")?.classList.remove("visible");
    const cb = videoclipState.onContinue;
    videoclipState.onContinue = null;
    if (cb) cb();
  }

  function openVideoclipCut(onContinue = null) {
    const modal = document.getElementById("videoclip-cut-overlay");
    if (!modal) { if (onContinue) onContinue(); return; }
    if (!videoclipState.listenerBound) {
      videoclipState.listenerBound = true;
      document.getElementById("videoclip-continue-btn")?.addEventListener("click", closeVideoclipCut);
      window.addEventListener("keydown", (e) => {
        if (!videoclipState.open) return;
        if (e.code === "Enter" || e.code === "Space" || e.code === "Escape") {
          e.preventDefault(); e.stopImmediatePropagation(); closeVideoclipCut();
        }
      }, true);
    }
    if (document.pointerLockElement) {
      try { document.exitPointerLock?.(); } catch (_) {}
    }
    videoclipState.open = true;
    videoclipState.onContinue = onContinue;
    modal.classList.add("visible");
  }

  return {
    mount,
    setPause,
    isPaused: () => pauseOpen,
    isLiveEditor: () => pauseOpen && liveEditorMode,
    isEditorMode: () => editorMode,
    isSavedAsEditor: () => savedAsEditor,
    setEditorMode,
    switchPauseTab,
    refreshBriefing,
    showMissionTitleCorner,
    showMissionPassed,
    showMissionToast,
    showNpcChatter,
    setPrompt,
    showFeedback,
    setEquippedItem,
    setPostureState,
    setStaminaLow,
    setFightCrosshair,
    setLoading,
    showWebGLError,
    drawRadar,
    updateCoords,
    updateGameSnapshot,
    getWaypoint: () => mapState.waypoint,
    applySavedGraphics: () => emitGraphics(null, false),
    syncFilterUI,
    renderPlaylistUI,
    setWantedLevel,
    showAutoSave,
    showRadioBanner,
    updateSpeedoRadio,
    openShop,
    closeShop,
    openElevatorMenu,
    closeElevatorMenu,
    isElevatorMenuOpen: () => elevatorState.open,
    handleGamepadMenu,
    setGamepadActive,
    setKeyboardActive,
    findActiveGamepad,
    getGamepadState: () => ({ ...gamepadMeta, connected: isPadPromptActive(), rawConnected: gamepadMeta.connected, map: getPadButtonMap() }),
    isShopOpen: () => shopState.open,
    isOverlayModalOpen: () => !!(shopState.open || elevatorState.open || keypadState.open || qrState.open || videoclipState.open),
    updateShopMoney,
    openKeypad,
    closeKeypad,
    openQrPoster,
    closeQrPoster,
    openVideoclipCut,
    closeVideoclipCut,
    setStakeoutProgress,
    triggerLightningFlash
  };
})();
