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
    elapsed: 0,
    gameMinutes: 23 * 60,
    dayIndex: 4 // SEX
  };
  let eventHistory = [];
  let activePauseTab = "mapa";
  let activeStatCat = "geral";
  let activeControlCat = "teclado";
  let activeJogoPanel = "tp";
  let lastMapRenderTs = 0;

  const DAY_NAMES = ["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"];

  function formatGameClock(mins, dayIdx) {
    const mTotal = Math.max(0, Math.floor(Number.isFinite(mins) ? mins : 23 * 60));
    const hh = String(Math.floor((mTotal / 60) % 24)).padStart(2, "0");
    const mm = String(mTotal % 60).padStart(2, "0");
    const dName = DAY_NAMES[((dayIdx || 0) % DAY_NAMES.length + DAY_NAMES.length) % DAY_NAMES.length];
    return `${dName} / ${hh}:${mm}`;
  }

  function updatePauseFooterClock() {
    const el = document.getElementById("pause-footer-clock");
    if (!el) return;
    const clk = formatGameClock(gameSnapshot.gameMinutes, gameSnapshot.dayIndex);
    const eur = Math.max(0, Math.round(gameSnapshot.money || 0));
    el.textContent = `${clk} / €${eur}`;
  }

  function mount(opts = {}) {
    onGraphicsChange = opts.onGraphicsChange || null;
    onStoryStart = opts.onStoryStart || null;
    onResumeCallback = opts.onResume || null;

    const root = document.getElementById("viewport-4x3");
    if (!root) return;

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
          <span><strong>Pink Street · Lisboa</strong> · 1.º Direito · Bar «Music Box» · Pensão Amor · Discoteca «Elecuente» · Garagem</span>
          <span><strong>ESC</strong> Pausa · <strong>F10</strong> Editor · <strong>E</strong> Interagir · <strong>F</strong> Entrar/Sair Veículo</span>
        </div>
      </div>

      <!-- HUD IN-GAME (ESTATÍSTICAS, CAIXA DE ITEM E RADAR CIRCULAR) -->
      <div id="hud-layer">
        <div id="hud-coords" class="hud-coords">X 0.0 · Y 0.0 · Z 0.0</div>
        <div id="interaction-prompt"></div>
        <div id="hud-feedback-toast"></div>

        <div class="hud-topright">
          <div class="hud-sa-row">
            <div id="hud-item-box" class="hud-item-box has-weapon-img" title="Arma Equipada: Punho">
              <div id="hud-item-icon" class="hud-item-icon"><img class="hud-weapon-img" src="../assets/textures/hud_punho.png" alt="Punho"></div>
              <div id="hud-item-label" class="hud-item-label">Punho</div>
            </div>
            <div class="hud-stats-col">
              <div class="hud-clock-row">
                <span id="hud-fps" class="hud-fps">60 FPS</span>
              </div>
              <div id="hud-stamina-wrap" class="hud-bar-wrap stamina"><div id="hud-stamina-fill" class="hud-bar-fill"></div></div>
            </div>
          </div>
          <div class="hud-bar-wrap health"><div id="hud-health-fill" class="hud-bar-fill"></div></div>
          <div id="hud-money" class="hud-money">€000000050</div>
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

      <!-- MODO MUSICAL 5 PISTAS (ELECUENTE & PIANO) -->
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
            <div class="pm-split-menu">
              <div class="pm-rows-list" id="ctrl-cat-list">
                <div class="pm-row pm-nav-row selected" data-ctrl-cat="teclado"><span class="pm-lbl">Opções de Teclado / Rato</span></div>
                <div class="pm-row pm-nav-row" data-ctrl-cat="teclas"><span class="pm-lbl">Mapa de Teclas</span></div>
                <div class="pm-row pm-nav-row" data-ctrl-cat="comando"><span class="pm-lbl">Opções de Comando / Tátil</span></div>
              </div>
              <div class="pm-col-right">
                <div class="ctrl-subpane active" id="ctrl-pane-teclado">
                  <div class="pm-rows-list">
                    <div class="pm-row pm-opt-row selected" data-range-bar="ctrl-sens" data-step="0.1" data-desc="Ajusta a velocidade de rotação da câmara com o rato.">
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
                  </div>
                </div>
                <div class="ctrl-subpane" id="ctrl-pane-teclas">
                  <div class="pm-kv-grid">
                    <div class="pm-kv-row"><span class="pm-lbl">W A S D</span><span class="pm-val">Correr / Conduzir</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Alt</span><span class="pm-val">Andar Calmo</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Shift / Shift ×2</span><span class="pm-val">Sprint / Corrida Rápida</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">C</span><span class="pm-val">Agachar / Furtivo</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Espaço</span><span class="pm-val">Saltar / Travão de Mão</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">Clique Esquerdo</span><span class="pm-val">Combo 4 Socos</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">E</span><span class="pm-val">Interagir / Piano / Palco</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">F</span><span class="pm-val">Entrar / Sair de Veículo</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">H</span><span class="pm-val">Buzina no Veículo</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">M</span><span class="pm-val">Abrir Áudio &amp; Playlist</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">F G H J K</span><span class="pm-val">5 Pistas de Ritmo</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">F10</span><span class="pm-val">Editor 3D Ao Vivo</span></div>
                    <div class="pm-kv-row"><span class="pm-lbl">ESC</span><span class="pm-val">Menu / Voltar</span></div>
                  </div>
                </div>
                <div class="ctrl-subpane" id="ctrl-pane-comando">
                  <div class="pm-rows-list">
                    <div class="pm-row pm-opt-row selected" data-cycle-key="touchMode">
                      <span class="pm-lbl">Controlos Táteis</span>
                      <span class="pm-val" id="val-touchMode">Automático</span>
                    </div>
                    <div class="pm-row">
                      <span class="pm-lbl">Estado de Comando</span>
                      <span class="pm-val" id="ctrl-gamepad-status">Nenhum comando detetado</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- TAB ÁUDIO (SLIDERS PLANOS + PLAYLIST & MP3) -->
          <div class="tab-pane" id="tab-audio">
            <div class="pm-rows-list" id="audio-rows-list">
              <div class="pm-row pm-opt-row selected" data-range-bar="aud-sfx" data-step="0.05">
                <span class="pm-lbl">Nível de Efeitos (SFX)</span>
                <div class="pm-val pm-bar-wrap">
                  <div class="pm-bar-track" data-bar-target="aud-sfx"><div class="pm-bar-fill" id="bar-aud-sfx" style="width:90%;"></div></div>
                  <span class="pm-bar-num" id="aud-sfx-val">90%</span>
                </div>
              </div>
              <div class="pm-row pm-opt-row" data-range-bar="aud-music" data-step="0.05">
                <span class="pm-lbl">Nível de Música</span>
                <div class="pm-val pm-bar-wrap">
                  <div class="pm-bar-track" data-bar-target="aud-music"><div class="pm-bar-fill" id="bar-aud-music" style="width:85%;"></div></div>
                  <span class="pm-bar-num" id="aud-music-val">85%</span>
                </div>
              </div>
              <div class="pm-row pm-opt-row" data-range-bar="gfx-vol" data-step="0.05">
                <span class="pm-lbl">Volume Geral</span>
                <div class="pm-val pm-bar-wrap">
                  <div class="pm-bar-track" data-bar-target="gfx-vol"><div class="pm-bar-fill" id="bar-gfx-vol" style="width:72%;"></div></div>
                  <span class="pm-bar-num" id="gfx-vol-val">72%</span>
                </div>
              </div>
              <div class="pm-row pm-opt-row" data-cycle-key="audioOutput">
                <span class="pm-lbl">Saída de Áudio</span>
                <span class="pm-val" id="val-audioOutput">Estéreo</span>
              </div>
              <div class="pm-row pm-opt-row" data-action="stop-music">
                <span class="pm-lbl">Parar Música Atual</span>
                <span class="pm-val" id="aud-now-playing">Silencioso</span>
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

          <!-- TAB ECRÃ (TOGGLES LIGADO/DESLIGADO + 22 FILTROS VISUAIS) -->
          <div class="tab-pane" id="tab-ecra">
            <div class="pm-split-menu">
              <div class="pm-rows-list" id="display-rows-list">
                <div class="pm-row pm-opt-row selected" data-checkbox-target="gfx-subs" data-desc="Ativa ou desativa as legendas das personagens e cutscenes.">
                  <span class="pm-lbl">Legendas</span>
                  <span class="pm-val" id="val-gfx-subs">Ligado</span>
                </div>
                <div class="pm-row pm-opt-row" data-toggle-key="showRadar" data-desc="Mostra ou oculta o minimapa circular durante o jogo.">
                  <span class="pm-lbl">Radar</span>
                  <span class="pm-val" id="val-showRadar">Ligado</span>
                </div>
                <div class="pm-row pm-opt-row" data-toggle-key="showHud" data-desc="Mostra ou oculta os indicadores de vida, energia, dinheiro e coordenadas.">
                  <span class="pm-lbl">HUD</span>
                  <span class="pm-val" id="val-showHud">Ligado</span>
                </div>
                <div class="pm-row pm-opt-row" data-cycle-key="crosshairMode" data-desc="Estilo da mira no modo de combate corpo-a-corpo.">
                  <span class="pm-lbl">Mira de Combate</span>
                  <span class="pm-val" id="val-crosshairMode">Complexa</span>
                </div>
                <div class="pm-row pm-opt-row" data-toggle-key="gpsRoute" data-desc="Mostra a rota GPS a amarelo no mapa e no radar até ao objetivo.">
                  <span class="pm-lbl">Rota GPS</span>
                  <span class="pm-val" id="val-gpsRoute">Ligado</span>
                </div>
                <div class="pm-row pm-opt-row" data-checkbox-target="gfx-fps" data-desc="Exibe o contador de fotogramas por segundo (FPS) no topo direito.">
                  <span class="pm-lbl">Mostrar FPS</span>
                  <span class="pm-val" id="val-gfx-fps">Desligado</span>
                </div>
                <div class="pm-row pm-opt-row" data-action="reset-display" data-desc="Repõe as definições de ecrã e filtro visual para os valores de origem.">
                  <span class="pm-lbl">Padrão</span>
                  <span class="pm-val">Repor</span>
                </div>
              </div>

              <div class="pm-col-right">
                <div class="pm-subhead" style="margin-bottom:8px;">22 Filtros Visuais</div>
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
                    <span class="pm-lbl">Brilho</span>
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

          <!-- TAB GRÁFICOS (BARRAS PLANAS + DESCRIÇÃO À DIREITA + USO DE RECURSOS A VERDE) -->
          <div class="tab-pane" id="tab-graficos">
            <div class="pm-gfx-layout">
              <div class="pm-gfx-left">
                <div class="pm-rows-list" id="gfx-rows-list">
                  <div class="pm-row pm-opt-row selected" data-cycle-key="presetCycle" data-desc="Seleciona rapidamente entre desempenho para telemóvel, equilíbrio clássico ou detalhe máximo.">
                    <span class="pm-lbl">Qualidade Geral</span>
                    <span class="pm-val" id="val-gfx-preset">Médio</span>
                  </div>
                  <div class="pm-row pm-opt-row" data-range-bar="gfx-res" data-step="0.1" data-desc="Altera a nitidez e a memória de vídeo usada para renderizar o cenário 3D.">
                    <span class="pm-lbl">Escala de Resolução</span>
                    <div class="pm-val pm-bar-wrap">
                      <div class="pm-bar-track" data-bar-target="gfx-res"><div class="pm-bar-fill" id="bar-gfx-res" style="width:40%;"></div></div>
                      <span class="pm-bar-num" id="gfx-res-val">90%</span>
                    </div>
                  </div>
                  <div class="pm-row pm-opt-row" data-range-bar="gfx-lod" data-step="10" data-desc="Define a distância máxima de visão e o alcance da neblina noturna em Lisboa.">
                    <span class="pm-lbl">Distância de Visão</span>
                    <div class="pm-val pm-bar-wrap">
                      <div class="pm-bar-track" data-bar-target="gfx-lod"><div class="pm-bar-fill" id="bar-gfx-lod" style="width:35%;"></div></div>
                      <span class="pm-bar-num" id="gfx-lod-val">165m</span>
                    </div>
                  </div>
                  <div class="pm-row pm-opt-row" data-range-bar="gfx-npc-radius" data-step="5" data-desc="Raio de atividade, frases feitas e simulação dos peões à volta da personagem.">
                    <span class="pm-lbl">Raio de NPCs</span>
                    <div class="pm-val pm-bar-wrap">
                      <div class="pm-bar-track" data-bar-target="gfx-npc-radius"><div class="pm-bar-fill" id="bar-gfx-npc-radius" style="width:22%;"></div></div>
                      <span class="pm-bar-num" id="gfx-npc-radius-val">38m</span>
                    </div>
                  </div>
                  <div class="pm-row pm-opt-row" data-checkbox-target="gfx-shadows" data-desc="Ativa sombras dinâmicas projetadas pelos edifícios, veículos e candeeiros.">
                    <span class="pm-lbl">Sombras Dinâmicas</span>
                    <span class="pm-val" id="val-gfx-shadows">Desligado</span>
                  </div>
                  <div class="pm-row pm-opt-row" data-checkbox-target="gfx-barriers" data-desc="Mostra as linhas vermelhas de limite de colisão nos passeios e becos.">
                    <span class="pm-lbl">Barreiras Visíveis</span>
                    <span class="pm-val" id="val-gfx-barriers">Ligado</span>
                  </div>
                  <div class="pm-row pm-opt-row" data-action="gfx-auto" data-desc="Deteta automaticamente o dispositivo (telemóvel ou computador) e aplica as definições ideais.">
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
                <div id="gfx-desc-text" class="pm-desc-text">Seleciona rapidamente entre desempenho para telemóvel, equilíbrio clássico ou detalhe máximo.</div>
              </div>
            </div>
          </div>

          <!-- TAB JOGO (RETOMAR, TELETRANSPORTE, EDITOR 3D + IA, SÍTIO DE TESTES, SAIR) -->
          <div class="tab-pane" id="tab-jogo">
            <div class="pm-split-menu">
              <div class="pm-rows-list" id="jogo-menu-list">
                <div class="pm-row pm-nav-row" data-jogo-action="resume"><span class="pm-lbl">Retomar Jogo</span></div>
                <div class="pm-row pm-nav-row selected" data-jogo-panel="tp"><span class="pm-lbl">Viagem Rápida (Mapa)</span></div>
                <div class="pm-row pm-nav-row" data-jogo-panel="editor"><span class="pm-lbl">Editor 3D (Mini-Blender + IA)</span></div>
                <div class="pm-row pm-nav-row" data-jogo-action="sandbox"><span class="pm-lbl">Sítio de Testes</span></div>
                <div class="pm-row pm-nav-row" data-jogo-action="exit"><span class="pm-lbl">Voltar ao Menu Inicial</span></div>
              </div>

              <div class="pm-col-right">
                <div class="jogo-subpane active" id="jogo-pane-tp">
                  <div class="pm-subhead" style="margin-bottom:10px;">Teletransporte Imediato · Pink Street &amp; Interiores</div>
                  <div class="pm-tp-grid">
                    <button class="ui-btn" data-tp="casa">1.º Direito (Casa de Nero)</button>
                    <button class="ui-btn" data-tp="pink_street" style="border-color:#ec4899; color:#f9a8d4;">Pink Street</button>
                    <button class="ui-btn" data-tp="musicbox">Bar Music Box</button>
                    <button class="ui-btn" data-tp="pensao">Pensão Amor</button>
                    <button class="ui-btn" data-tp="elecuente">Discoteca Elecuente</button>
                    <button class="ui-btn" data-tp="tasca">Tasca do Cais</button>
                    <button class="ui-btn" data-tp="parque" style="border-color:#3b82f6; color:#93c5fd;">Parque Estacionamento</button>
                    <button class="ui-btn" data-tp="garagem">Garagem Videoclip</button>
                    <button class="ui-btn" data-tp="cais">Passadiço / Rio Tejo</button>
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

          <!-- INPUTS SINCRONIZADOS OCULTOS (COMPATIBILIDADE SETTINGS & FILTROS) -->
          <div style="display:none;" aria-hidden="true">
            <input id="gfx-res" type="range" min="0.5" max="1.5" step="0.1" value="0.9">
            <input id="gfx-lod" type="range" min="80" max="320" step="10" value="165">
            <input id="gfx-npc-radius" type="range" min="20" max="100" step="5" value="38">
            <input id="gfx-vol" type="range" min="0" max="1" step="0.05" value="0.72">
            <input id="aud-sfx" type="range" min="0" max="1" step="0.05" value="0.90">
            <input id="aud-music" type="range" min="0" max="1" step="0.05" value="0.85">
            <input id="ctrl-sens" type="range" min="0.4" max="2.0" step="0.1" value="1.0">
            <input id="gfx-subs" type="checkbox" checked>
            <input id="gfx-shadows" type="checkbox">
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
          <div id="pause-footer-clock">SEX / 23:00 / €50</div>
          <div id="pause-footer-hints" class="pause-hints">
            <span class="pm-hint"><kbd class="pm-key">←</kbd><kbd class="pm-key">→</kbd> MOVER</span>
            <span class="pm-hint"><kbd class="pm-key">ENTER</kbd> SELECIONAR</span>
            <span class="pm-hint"><kbd class="pm-key">ESC</kbd> VOLTAR</span>
          </div>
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
      tab.addEventListener("click", () => switchPauseTab(tab.dataset.tab));
    });

    document.getElementById("pause-resume-btn")?.addEventListener("click", () => setPause(false));
    document.getElementById("pause-exit-game-btn")?.addEventListener("click", () => {
      window.location.href = "../index.html?menu=1";
    });
    document.getElementById("pause-live-toggle")?.addEventListener("click", () => {
      liveEditorMode = !liveEditorMode;
      document.getElementById("pause-modal")?.classList.toggle("editor-live", liveEditorMode);
    });
    document.getElementById("btn-switch-story")?.addEventListener("click", () => {
      window.location.href = "../index.html?menu=1";
    });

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
    const bindRange = (id, key, labelId, mult = 1, suffix = "") => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("input", () => {
        window.FiltersSystem.updateParam(key, el.value);
        if (labelId) {
          const lb = document.getElementById(labelId);
          if (lb) lb.textContent = Math.round(el.value * mult) + suffix;
        }
      });
    };
    bindRange("flt-int", "intensity", "flt-int-val", 100, "%");
    bindRange("flt-con", "contrast");
    bindRange("flt-sat", "saturate");
    bindRange("flt-bri", "brightness");
    bindRange("flt-scn", "scan");

    // Gráficos (sincronizados via localStorage com o painel Opções do Menu Inicial!)
    const SETTINGS_KEY = "album_exp_settings_v1";
    const DEFAULT_GFX = { preset: "med", res: 0.9, lod: 165, npcRadius: 38, vol: 0.72, subs: true, shadows: false, showFps: false, showBarriers: true };
    let savedGfx = { ...DEFAULT_GFX };
    try {
      const rawGfx = localStorage.getItem(SETTINGS_KEY);
      if (rawGfx) {
        const parsed = JSON.parse(rawGfx);
        // Migração leve v2: se estava no preset "med" antigo com sombras ativas, aplica o novo "med" leve (60 FPS em portáteis)
        if (parsed.preset === "med" && parsed.shadows === true && !parsed.perfV2) {
          parsed.shadows = false; parsed.res = 0.9; parsed.lod = 165; parsed.npcRadius = 38; parsed.perfV2 = true;
        }
        savedGfx = { ...DEFAULT_GFX, ...parsed };
      }
      const legacyFps = localStorage.getItem("album_exp_show_fps");
      if (legacyFps !== null && (!rawGfx || JSON.parse(rawGfx).showFps === undefined)) {
        savedGfx.showFps = legacyFps === "1";
      }
    } catch (_) {}

    const setElVal = (id, v) => { const e = document.getElementById(id); if (e) e.value = v; };
    const setElChk = (id, v) => { const e = document.getElementById(id); if (e) e.checked = !!v; };
    setElVal("gfx-res", savedGfx.res);
    setElVal("gfx-lod", savedGfx.lod);
    setElVal("gfx-npc-radius", savedGfx.npcRadius);
    setElVal("gfx-vol", savedGfx.vol);
    setElChk("gfx-subs", savedGfx.subs);
    setElChk("gfx-shadows", savedGfx.shadows);
    setElChk("gfx-barriers", savedGfx.showBarriers);

    const highlightGfxPreset = (presetId) => {
      document.querySelectorAll("[data-gfx-preset]").forEach(b => {
        b.classList.toggle("primary", b.dataset.gfxPreset === presetId);
      });
    };
    highlightGfxPreset(savedGfx.preset);

    document.querySelectorAll("[data-gfx-preset]").forEach(btn => {
      btn.addEventListener("click", () => {
        const p = btn.dataset.gfxPreset;
        const map = { low: { res: 0.7, lod: 120, shadows: false, label: "Baixo" }, med: { res: 0.9, lod: 165, shadows: false, label: "Médio" }, high: { res: 1.0, lod: 220, shadows: true, label: "Alto" } }[p];
        if (!map) return;
        document.getElementById("gfx-res").value = map.res;
        document.getElementById("gfx-lod").value = map.lod;
        document.getElementById("gfx-shadows").checked = map.shadows;
        highlightGfxPreset(p);
        emitGraphics(p);
        showFeedback(`Gráficos: ${map.label}`, "ok", true);
      });
    });
    ["gfx-res", "gfx-lod", "gfx-shadows"].forEach(id => {
      document.getElementById(id)?.addEventListener("input", () => { highlightGfxPreset("custom"); emitGraphics("custom"); });
      document.getElementById(id)?.addEventListener("change", () => { highlightGfxPreset("custom"); emitGraphics("custom"); });
    });
    ["gfx-npc-radius", "gfx-vol", "gfx-subs", "gfx-barriers"].forEach(id => {
      document.getElementById(id)?.addEventListener("input", () => emitGraphics());
      document.getElementById(id)?.addEventListener("change", () => emitGraphics());
    });

    // Contador FPS opcional (oculto por omissão; só aparece se o jogador ativar em Opções ou Gráficos / LOD)
    const applyFpsVisibility = (show) => {
      const fpsEl = document.getElementById("hud-fps");
      if (fpsEl) fpsEl.classList.toggle("visible", !!show);
      try {
        localStorage.setItem("album_exp_show_fps", show ? "1" : "0");
        const cur = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
        cur.showFps = !!show;
        localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...DEFAULT_GFX, ...cur }));
      } catch (_) {}
    };
    const gfxFpsCb = document.getElementById("gfx-fps");
    if (gfxFpsCb) {
      gfxFpsCb.checked = !!savedGfx.showFps;
      gfxFpsCb.addEventListener("change", () => {
        applyFpsVisibility(gfxFpsCb.checked);
        showFeedback(gfxFpsCb.checked ? "Contador FPS ativado" : "Contador FPS oculto", "info", true);
      });
    }
    applyFpsVisibility(!!savedGfx.showFps);
    emitGraphics(savedGfx.preset, false);

    // Upload MP3 e Parar Música
    document.getElementById("music-stop-btn")?.addEventListener("click", () => {
      if (window.AudioEngine) window.AudioEngine.stopMusic();
      renderPlaylistUI();
      showFeedback("Música parada", "info", true);
    });
    document.getElementById("music-upload-input")?.addEventListener("change", async (e) => {
      if (!e.target.files?.length || !window.AudioEngine) return;
      await window.AudioEngine.addLocalFiles(e.target.files);
      renderPlaylistUI();
    });
  }

  function emitGraphics(presetOverride = null, persist = true) {
    const res = parseFloat(document.getElementById("gfx-res")?.value || 1);
    const lod = parseFloat(document.getElementById("gfx-lod")?.value || 185);
    const npcRadius = parseFloat(document.getElementById("gfx-npc-radius")?.value || 50);
    const vol = parseFloat(document.getElementById("gfx-vol")?.value || 0.72);
    const subs = !!document.getElementById("gfx-subs")?.checked;
    const shadows = !!document.getElementById("gfx-shadows")?.checked;
    const showFps = !!document.getElementById("gfx-fps")?.checked;
    const showBarriers = document.getElementById("gfx-barriers") ? !!document.getElementById("gfx-barriers").checked : true;

    const s = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
    s("gfx-res-val", Math.round(res * 100) + "%");
    s("gfx-lod-val", Math.round(lod) + "m");
    s("gfx-npc-radius-val", Math.round(npcRadius) + "m");
    s("gfx-vol-val", Math.round(vol * 100) + "%");

    if (persist) {
      try {
        const prev = JSON.parse(localStorage.getItem("album_exp_settings_v1") || "{}");
        const preset = presetOverride || prev.preset || "med";
        localStorage.setItem("album_exp_settings_v1", JSON.stringify({
          preset, res, lod, npcRadius, vol, subs, shadows, showFps, showBarriers
        }));
        localStorage.setItem("album_exp_show_fps", showFps ? "1" : "0");
      } catch (_) {}
    }

    if (window.AudioEngine) window.AudioEngine.setVolume(vol);
    if (onGraphicsChange) onGraphicsChange({ res, lod, npcRadius, vol, subs, shadows, showFps, showBarriers });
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
    const lbl = document.getElementById("flt-int-val");
    if (lbl) lbl.textContent = Math.round(st.intensity * 100) + "%";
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
      <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 8px; margin-bottom:4px; opacity:${unlocked ? "1" : "0.52"}; background:rgba(255,255,255,${isActive ? "0.14" : "0.04"}); border:1px solid rgba(255,255,255,${isActive ? "0.35" : "0.1"});">
        <span style="font-size:12px;">${unlocked ? "" : "🔒 "}${i + 1}. ${t.title} <small style="color:${unlocked ? "#f2b705" : "#f87171"};">(${unlocked ? t.source : "Completa a música anterior"})</small></span>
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
      });
    });
  }

  function switchPauseTab(tabName) {
    document.querySelectorAll(".pause-tab").forEach(t => t.classList.toggle("active", t.dataset.tab === tabName));
    document.querySelectorAll(".tab-pane").forEach(p => p.classList.toggle("active", p.id === "tab-" + tabName));
    if (tabName === "musicas") renderPlaylistUI();
    if (tabName === "filtros") syncFilterUI();
  }

  function setPause(open, tabName = null, live = false) {
    pauseOpen = open;
    liveEditorMode = open ? live : false;
    const modal = document.getElementById("pause-modal");
    if (!modal) return;
    modal.classList.toggle("open", open);
    modal.classList.toggle("editor-live", liveEditorMode);
    if (open && tabName) switchPauseTab(tabName);
    if (open && document.pointerLockElement) document.exitPointerLock();
    if (!open && onResumeCallback) onResumeCallback();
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
      if (s) s.textContent = "Concluíste todas as 3 missões de «Ódio Puro no Meu Peito» na Pink Street! Podes explorar a Rua Nova do Carvalho e os bares, conduzir pela Av. 24 de Julho e Rua do Alecrim, treinar no piano do 1.º Direito, atuar na Elecuente ou editar o cenário com o Mini-Blender + IA (F10).";
      if (ul) ul.innerHTML = "";
      if (tip) tip.textContent = "Dica: Usa F10 para testar o Mini-Blender + IA em Vista 3D Ao Vivo.";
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
  function escapeHtml(str) {
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function inferPromptIcon(text) {
    const low = text.toLowerCase();
    if (low.includes("piano")) return "🎹";
    if (low.includes("elevador")) return "🛗";
    if (low.includes("candeeiro") || low.includes("luz")) return "💡";
    if (low.includes("palco") || low.includes("elecuente") || low.includes("dj")) return "🎤";
    if (low.includes("falar") || low.includes("gerente") || low.includes("missão")) return "💬";
    if (low.includes("sair") || low.includes("entrar") || low.includes("buzina") || low.includes("conduz")) return "🚗";
    return "✦";
  }

  function setPrompt(text) {
    const el = document.getElementById("interaction-prompt");
    if (!el) return;
    if (text === lastPromptText) return;
    lastPromptText = text || "";
    if (text) {
      const icon = inferPromptIcon(text);
      const formatted = escapeHtml(text).replace(/\[([A-Za-z0-9\/\s]+)\]/g, (_, k) => `<kbd class="keycap">${k.trim()}</kbd>`);
      el.innerHTML = `<span class="prompt-icon">${icon}</span><span>${formatted}</span>`;
      el.classList.add("visible");
    } else {
      el.classList.remove("visible");
    }
  }

  // Toast de Feedback imediato no topo central (Don Norman — Feedback)
  let feedbackTimer = null;
  function showFeedback(text, tone = "info", playClick = false) {
    const el = document.getElementById("hud-feedback-toast");
    if (!el || !text) return;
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

  // Reflexo imediato de estado na caixa do item (Punho / Furtivo / Volante)
  // Reflexo imediato de estado na caixa de arma/item (Punho PNG transparente / Volante)
  const FIST_ICON_HTML = '<img class="hud-weapon-img" src="../assets/textures/hud_punho.png" alt="Punho">';
  let currentPosture = "";
  function setPostureState(mode) {
    if (mode === currentPosture) return;
    currentPosture = mode;
    const boxEl = document.getElementById("hud-item-box");
    const iconEl = document.getElementById("hud-item-icon");
    const lblEl = document.getElementById("hud-item-label");
    if (!iconEl || !lblEl) return;
    if (mode === "drive") {
      if (boxEl) {
        boxEl.classList.remove("has-weapon-img");
        boxEl.title = "A Conduzir";
      }
      iconEl.textContent = "🚗";
      lblEl.textContent = "Volante";
    } else {
      if (boxEl) {
        boxEl.classList.add("has-weapon-img");
        boxEl.title = mode === "crouch" ? "Furtivo · Punho" : "Arma Equipada: Punho";
      }
      iconEl.innerHTML = FIST_ICON_HTML;
      lblEl.textContent = mode === "crouch" ? "Furtivo" : "Punho";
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

  // Radar circular acompanha SEMPRE a orientação do CORPO da personagem (bodyYaw), não a câmara!
  // Desenha diretamente a planta vetorial exata do PDF (880.4m × 644.0m) com estética clássica!
  function drawRadar(playerPos, bodyYaw, targetPos, vehicles = [], npcs = []) {
    const canvas = document.getElementById("radar-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const mp = window.PinkStreetMasterplan;
    const scale = mp ? 0.28 : 0.72; // px por metro (mostra ~240m de raio na planta oficial 880×644m!)
    const rot = bodyYaw + Math.PI;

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
      // Mancha urbana da Península (termina em Z = +130.0 para o Tejo envolver os flancos do Passadiço!)
      const landTL = toLocal(-496, -302);
      ctx.fillStyle = "#353942";
      ctx.fillRect(landTL.x, landTL.y, 892 * scale, 432 * scale);

      // Grande Passadiço ribeirinho junto ao Tejo
      fillPoly(mp.BOARDWALK_POLY, "#4c463d", "#181a1e", 1.2);

      // Passagens pedonais em calçada amarela (por baixo das estradas principais)
      if (mp.PED_STROKES) {
        for (let i = 0; i < mp.PED_STROKES.length; i++) {
          drawStrokeRibbon(mp.PED_STROKES[i], "#7d7452", null);
        }
      }

      // PINK STREET (por baixo das estradas de carros para a estrada principal passar sempre por cima!)
      if (mp.PINK_STROKES) {
        for (let i = 0; i < mp.PINK_STROKES.length; i++) {
          drawStrokeRibbon(mp.PINK_STROKES[i], "#ec4899", "#181a1e");
        }
      }

      // Rede fechada de estradas principais para carros (SEMPRE POR CIMA da Pink Street — 4 vias no Cais Sul / 2 vias no resto!)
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

      // Edifícios encostados parede-a-parede, Parques de Estacionamento e Barracas do Passadiço
      for (let i = 0; i < mp.BUILDINGS.length; i++) {
        const b = mp.BUILDINGS[i];
        if (b.type === "parking") {
          fillPoly(b.poly, "#3a4d60", "#181a1e", 1.0);
        } else if (b.type === "kiosk") {
          fillPoly(b.poly, "#314b70", "#181a1e", 0.8);
        } else if (b.type === "hero_house") {
          fillPoly(b.poly, "#3d4670", "#12151a", 1.1);
        } else if (b.type === "bar") {
          fillPoly(b.poly, "#5c3b36", "#12151a", 1.0);
        } else if (b.type === "garage_only") {
          fillPoly(b.poly, "#395240", "#12151a", 1.0);
        } else {
          fillPoly(b.poly, "#2a2e35", "#181a1e", 0.7);
        }
      }
    }

    // Veículos próximos (discretos em cinzento-claro)
    ctx.fillStyle = "rgba(225,230,238,0.62)";
    for (const v of vehicles) {
      const p = toLocal(v.x, v.z);
      if (p.x * p.x + p.y * p.y > 68 * 68) continue;
      ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }

    // Ícones 100% PRETO E BRANCO SEM QUADRADOS — apenas o delinear preto à volta da própria silhueta (estilo clássico!)
    const drawPoiSymbol = (icon) => {
      ctx.lineJoin = "round";
      ctx.lineCap = "round";

      if (icon === "house") {
        // Casa (silhueta branca com contorno preto espesso)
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
        // Portinha preta recortada
        ctx.fillStyle = "#000000";
        ctx.fillRect(-1.4, 1.5, 2.8, 3.9);
      } else if (icon === "parking") {
        // Parque de Estacionamento — sinal quadrado azul oficial com moldura branca e "P" branco (igual aos sinais 3D, distinto das letras de missão!)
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
        // Bar (Taça de cocktail branca com contorno preto seguindo o formato da taça!)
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
        // Contorno preto espesso primeiro
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = 4.2;
        traceGlass(); ctx.stroke();
        traceStem();  ctx.stroke();
        // Preenchimento branco puro por cima
        ctx.fillStyle = "#ffffff";
        traceGlass(); ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.7;
        traceStem();  ctx.stroke();
        // Azeitona preta no topo do copo
        ctx.fillStyle = "#000000";
        ctx.beginPath();
        ctx.arc(1.2, -3.2, 1.1, 0, Math.PI * 2);
        ctx.fill();
      } else if (icon === "club") {
        // Discoteca (Dupla nota musical ♫ branca delineada a preto)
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
        // Garagem (Chave inglesa branca delineada a preto — estilo clássico)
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
        // Ponte 25 de Abril (silhueta branca com 2 torres e cabo suspenso delineada a preto)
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
        // Marco genérico branco delineado a preto
        ctx.beginPath();
        ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
        ctx.strokeStyle = "#000000"; ctx.lineWidth = 3.6; ctx.stroke();
        ctx.fillStyle = "#ffffff"; ctx.fill();
      }
    };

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
      drawPoiSymbol(poi.icon);
      ctx.restore();
    }

    // Missão ativa — LETRA SOLTA BRANCA COM CONTORNO PRETO ESPESSO (100% estilo estilo clássico urbano!)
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
      // Letras de missão em dourado vivo (#f2b705) e 100% únicas (A/M/C/E/R/G) — nunca se confundem com P (Parque) ou N (Norte)!
      ctx.fillStyle = "#f2b705";
      ctx.fillText(mLetter, 0, 1);
      ctx.restore();
    }

    // Marcador Norte "N" real do estilo clássico urbano — letra N branca com delinear preto a rodar no aro!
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

    // Seta central do jogador (branca pura com contorno preto espesso estilo estilo clássico urbano)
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

  return {
    mount,
    setPause,
    isPaused: () => pauseOpen,
    isLiveEditor: () => pauseOpen && liveEditorMode,
    switchPauseTab,
    refreshBriefing,
    showMissionTitleCorner,
    showMissionPassed,
    showNpcChatter,
    setPrompt,
    showFeedback,
    setPostureState,
    setStaminaLow,
    setFightCrosshair,
    setLoading,
    showWebGLError,
    drawRadar,
    updateCoords,
    applySavedGraphics: () => emitGraphics(null, false),
    syncFilterUI,
    renderPlaylistUI
  };
})();
