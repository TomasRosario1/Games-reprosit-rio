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
        st.textContent = `#pause-modal .pause-title, #pause-modal .pause-tab.active, #pause-modal .ui-btn.primary { border-color: ${savedTheme.accentColor}; } #pause-modal .pause-title, #pause-modal .pause-tab.active { color: ${savedTheme.accentColor}; } #pause-modal .ui-btn.primary { background: ${savedTheme.accentColor}; color: #000; }`;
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

      <!-- MODO MUSICAL 5 PISTAS (ELECUENTE & PIANO) -->
      <div id="rhythm-overlay">
        <div id="rhythm-setup">
          <!-- ECRÃ 1: FOLHA DE CADERNO DE LINHAS COM MARGEM VERMELHA (ESCOLHA DA MÚSICA) -->
          <section id="rhythm-step-tracks" class="rhythm-screen rhythm-notebook-screen active" aria-label="Escolha da música">
            <div class="rhythm-notebook-margin" aria-hidden="true"></div>
            <div class="rhythm-notebook-holes" aria-hidden="true">
              <span></span><span></span><span></span><span></span>
            </div>
            <header class="rhythm-notebook-header">
              <div class="rhythm-notebook-head-left">
                <h2 id="rhythm-mode-title">TREINO NO PIANO</h2>
                <span id="rhythm-unlock-info" class="rhythm-progress-text">Progresso: 1/10</span>
              </div>
              <button id="rhythm-close-btn" class="rhythm-btn-ink" type="button">SAIR</button>
            </header>
            <div id="rhythm-notebook-list" class="rhythm-notebook-list" role="listbox" aria-label="Músicas disponíveis"></div>
            <input type="hidden" id="rhythm-track-select" value="0">
            <footer class="rhythm-notebook-footer">
              <div id="rhythm-progress-bar" class="rhythm-progress-bar" aria-label="Progresso de músicas"></div>
              <div class="rhythm-notebook-actions">
                <button id="rhythm-preview-btn" class="rhythm-btn-ink" type="button"><span class="rhythm-ico">▶</span> OUVIR</button>
                <button id="rhythm-next-diff-btn" class="rhythm-btn-ink-primary" type="button">DIFICULDADE →</button>
              </div>
            </footer>
          </section>

          <!-- ECRÃ 2: DIFICULDADE EM ECRÃ INTEIRO COM LETRAS CHEIAS DE GRAFITI -->
          <section id="rhythm-step-diff" class="rhythm-screen rhythm-diff-screen" aria-label="Escolha da dificuldade">
            <header class="rhythm-diff-topbar">
              <button id="rhythm-back-tracks-btn" class="rhythm-btn-sec" type="button">← MÚSICAS</button>
              <div id="rhythm-diff-track-name" class="rhythm-diff-track-name">01. Dancho — Federais na Porta</div>
              <button id="rhythm-close-btn-2" class="rhythm-btn-sec" type="button">SAIR</button>
            </header>

            <div class="rhythm-diff-center">
              <div class="rhythm-graffiti-heading">DIFICULDADE</div>
              <div class="rhythm-diff-row" role="group" aria-label="Dificuldade">
                <button type="button" class="rhythm-diff-btn" data-diff="facil" aria-pressed="false">
                  <span class="rhythm-graffiti-word">FÁCIL</span>
                  <span class="rhythm-diff-sub">RITMO CALMO · 1:00–1:30</span>
                </button>
                <button type="button" class="rhythm-diff-btn active" data-diff="medio" aria-pressed="true">
                  <span class="rhythm-graffiti-word">MÉDIO</span>
                  <span class="rhythm-diff-sub">EQUILIBRADO · 1:00–2:00</span>
                </button>
                <button type="button" class="rhythm-diff-btn" data-diff="extrime" aria-pressed="false">
                  <span class="rhythm-graffiti-word">DIFÍCIL</span>
                  <span class="rhythm-diff-sub">INTENSO · 1:00–2:30</span>
                </button>
              </div>
              <input type="hidden" id="rhythm-diff-select" value="medio">
            </div>

            <div class="rhythm-diff-bottom">
              <div class="rhythm-keys-row" aria-hidden="true">
                <span class="rhythm-key-cap" style="background:#EF4444">F</span>
                <span class="rhythm-key-cap" style="background:#F59E0B">G</span>
                <span class="rhythm-key-cap" style="background:#22C55E">H</span>
                <span class="rhythm-key-cap" style="background:#0EA5E9">J</span>
                <span class="rhythm-key-cap" style="background:#C04CFD">K</span>
              </div>
              <button id="rhythm-start-btn" class="rhythm-cta-btn" type="button"><span class="rhythm-ico">▶</span> COMEÇAR ATUAÇÃO</button>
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

      <!-- MENU DE PAUSA / BRIEFING / EDITOR + IA / GRÁFICOS / 22 FILTROS / MÚSICAS -->
      <div id="pause-modal">
        <div class="pause-header">
          <div class="pause-title">Menu · Álbum Experimental</div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button id="pause-live-toggle" class="ui-btn">Vista 3D Ao Vivo</button>
            <button id="pause-resume-btn" class="ui-btn primary">← Voltar ao Jogo [ESC]</button>
            <button id="pause-exit-game-btn" class="ui-btn danger">Sair do Jogo</button>
          </div>
        </div>
        <div class="pause-tabs">
          <button class="pause-tab active" data-tab="briefing">Briefing</button>
          <button class="pause-tab" data-tab="editor">Mini-Blender + IA</button>
          <button class="pause-tab" data-tab="graficos">Gráficos / LOD</button>
          <button class="pause-tab" data-tab="filtros">Filtros (22)</button>
          <button class="pause-tab" data-tab="musicas">Músicas (MP3)</button>
          <button class="pause-tab" data-tab="controlos">Controlos</button>
        </div>
        <div class="pause-body">
          <!-- TAB BRIEFING -->
          <div class="tab-pane active" id="tab-briefing">
            <div class="ui-card">
              <h3 id="brief-title">Missão 1 · Noite no Music Box</h3>
              <p id="brief-summary" style="margin-bottom:8px;"></p>
              <ul id="brief-steps" style="padding-left:18px; margin-bottom:8px;"></ul>
              <p id="brief-tip" style="color:#f2b705;"></p>
            </div>
            <div class="ui-card">
              <h3>Ações Rápidas & História · Pink Street</h3>
              <div style="display:flex; flex-wrap:wrap; gap:6px;">
                <button class="ui-btn" id="btn-switch-story">Menu Inicial</button>
                <button class="ui-btn" data-tp="casa">1.º Direito</button>
                <button class="ui-btn" data-tp="pink_street" style="border-color:#ec4899; color:#f9a8d4;">Pink Street</button>
                <button class="ui-btn" data-tp="musicbox">Music Box</button>
                <button class="ui-btn" data-tp="elecuente">Elecuente</button>
                <button class="ui-btn" data-tp="garagem">Garagem</button>
                <button class="ui-btn" data-tp="cais">Cais / Tejo</button>
                <a class="ui-btn" href="../sandbox/index.html" style="text-decoration:none; border-color:rgba(255,255,255,0.28);">Sítio de Testes</a>
              </div>
            </div>
          </div>

          <!-- TAB MINI-BLENDER + IA -->
          <div class="tab-pane" id="tab-editor">
            <div class="ui-card">
              <h3>Objeto Selecionado (clica no cenário 3D em Vista Ao Vivo)</h3>
              <p id="ed-selected-name" style="color:#f2b705; margin-bottom:8px;">Nenhum (ativa "Vista 3D Ao Vivo" e clica num objeto)</p>
              <div class="ui-grid-3">
                <div class="ui-field"><label>Pos X</label><input id="ed-pos-x" type="number" step="0.5" value="0"></div>
                <div class="ui-field"><label>Pos Y</label><input id="ed-pos-y" type="number" step="0.5" value="0"></div>
                <div class="ui-field"><label>Pos Z</label><input id="ed-pos-z" type="number" step="0.5" value="0"></div>
                <div class="ui-field"><label>Escala X</label><input id="ed-scl-x" type="number" step="0.1" value="1"></div>
                <div class="ui-field"><label>Escala Y</label><input id="ed-scl-y" type="number" step="0.1" value="1"></div>
                <div class="ui-field"><label>Escala Z</label><input id="ed-scl-z" type="number" step="0.1" value="1"></div>
              </div>
              <div style="display:flex; gap:6px; align-items:center; margin-top:6px;">
                <input id="ed-color" type="color" value="#f2b705" style="width:42px; height:30px; background:none; border:1px solid rgba(255,255,255,0.2);">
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
                <button class="ui-btn" data-tp="casa">TP 1.º Direito</button>
                <button class="ui-btn" data-tp="pink_street" style="border-color:#ec4899; color:#f9a8d4;">TP Pink Street</button>
                <button class="ui-btn" data-tp="musicbox">TP Music Box</button>
                <button class="ui-btn" data-tp="pensao">TP Pensão Amor</button>
                <button class="ui-btn" data-tp="elecuente">TP Elecuente</button>
                <button class="ui-btn" data-tp="tasca">TP Tasca Cais</button>
                <button class="ui-btn" data-tp="parque" style="border-color:#3b82f6; color:#93c5fd;">TP Parque Estac.</button>
                <button class="ui-btn" data-tp="garagem">TP Garagem</button>
                <button class="ui-btn" data-tp="cais">TP Cais / Tejo</button>
                <button id="ed-save-btn" class="ui-btn">Guardar Local</button>
                <button id="ed-export-btn" class="ui-btn">Exportar JSON</button>
              </div>
            </div>

            <div class="ui-card">
              <h3>Assistente IA (Local + Ollama RX 7600 XT)</h3>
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

          <!-- TAB GRÁFICOS / LOD -->
          <div class="tab-pane" id="tab-graficos">
            <div class="ui-card">
              <h3>Definições Gráficas</h3>
              <div class="ui-grid-3" style="margin-bottom:10px;">
                <button class="ui-btn" data-gfx-preset="low">Baixo (Portátil)</button>
                <button class="ui-btn primary" data-gfx-preset="med">Médio (Clássico)</button>
                <button class="ui-btn" data-gfx-preset="high">Alto (RX 7600 XT)</button>
              </div>
              <div class="ui-field">
                <label><span>Escala de Resolução</span><span id="gfx-res-val">100%</span></label>
                <input id="gfx-res" type="range" min="0.5" max="1.5" step="0.1" value="1.0">
              </div>
              <div class="ui-field">
                <label><span>Distância LOD / Neblina (Fog)</span><span id="gfx-lod-val">185m</span></label>
                <input id="gfx-lod" type="range" min="80" max="320" step="10" value="185">
              </div>
              <div class="ui-field">
                <label><span>Raio Personalidade NPCs</span><span id="gfx-npc-radius-val">50m</span></label>
                <input id="gfx-npc-radius" type="range" min="20" max="100" step="5" value="50">
              </div>
              <div class="ui-field">
                <label><span>Volume Geral</span><span id="gfx-vol-val">72%</span></label>
                <input id="gfx-vol" type="range" min="0" max="1" step="0.05" value="0.72">
              </div>
              <div style="display:flex; flex-wrap:wrap; gap:14px; font-size:12px; margin-top:6px;">
                <label style="cursor:pointer;"><input id="gfx-subs" type="checkbox" checked> Legendas Ativas</label>
                <label style="cursor:pointer;"><input id="gfx-shadows" type="checkbox" checked> Sombras Dinâmicas</label>
                <label style="cursor:pointer;"><input id="gfx-fps" type="checkbox"> Mostrar FPS</label>
                <label style="cursor:pointer;"><input id="gfx-barriers" type="checkbox" checked> Ver Barreiras Invisíveis (Vermelho)</label>
              </div>
            </div>
          </div>

          <!-- TAB 22 FILTROS -->
          <div class="tab-pane" id="tab-filtros">
            <div class="ui-card">
              <h3>22 Filtros Visuais (Clássico · Retro · Lisboa · Banda · Cinema)</h3>
              <div class="filter-grid">${filtersHTML}</div>
              <div class="ui-field">
                <label><span>Intensidade do Filtro</span><span id="flt-int-val">100%</span></label>
                <input id="flt-int" type="range" min="0" max="1" step="0.05" value="1">
              </div>
              <div class="ui-grid-2">
                <div class="ui-field"><label>Contraste</label><input id="flt-con" type="range" min="0.7" max="1.6" step="0.02" value="1.14"></div>
                <div class="ui-field"><label>Saturação</label><input id="flt-sat" type="range" min="0" max="1.8" step="0.02" value="1.18"></div>
                <div class="ui-field"><label>Brilho</label><input id="flt-bri" type="range" min="0.7" max="1.35" step="0.02" value="1.02"></div>
                <div class="ui-field"><label>Scanlines CRT</label><input id="flt-scn" type="range" min="0" max="0.6" step="0.02" value="0.14"></div>
              </div>
            </div>
          </div>

          <!-- TAB MÚSICAS MP3 -->
          <div class="tab-pane" id="tab-musicas">
            <div class="ui-card">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; gap:8px;">
                <h3 style="margin:0;">Playlist Real (/musicas + Carregar MP3 Local)</h3>
                <button id="music-stop-btn" class="ui-btn">Parar Música</button>
              </div>
              <p style="margin-bottom:8px; font-size:12px; color:rgba(255,255,255,0.72);">A música só toca durante o concerto (mín. 1:00 · máx. 2:30 em Extrime) ou quando clicares em Tocar aqui — assim que paras o concerto, a música para logo. Completa cada faixa para desbloquear a seguinte!</p>
              <div id="music-playlist-list" style="margin-bottom:10px;"></div>
              <input id="music-upload-input" type="file" accept="audio/*" multiple style="font-size:12px; color:#fff;">
              <p style="margin-top:6px; color:rgba(255,255,255,0.65);">Os ficheiros .mp3/.ogg/.wav carregados ficam guardados automaticamente em IndexedDB.</p>
            </div>
          </div>

          <!-- TAB CONTROLOS -->
          <div class="tab-pane" id="tab-controlos">
            <div class="ui-card">
              <h3>Controlos do Jogo</h3>
              <div class="ui-grid-2">
                <p><strong>W A S D</strong> — Correr (Jog) / Conduzir</p>
                <p><strong>Alt</strong> — Andar Calmo (Ginga Urbana)</p>
                <p><strong>Shift / Shift ×2</strong> — Sprint / Corrida Rápida</p>
                <p><strong>C</strong> — Agachar / Furtivo</p>
                <p><strong>Espaço</strong> — Saltar / Travão de Mão (Drift)</p>
                <p><strong>Rato (Clique)</strong> — Combo 4 Socos (Modo Luta)</p>
                <p><strong>E</strong> — Interagir / Falar / Elevador / Piano / Palco</p>
                <p><strong>F</strong> — Entrar / Roubar / Sair de Veículo</p>
                <p><strong>H</strong> — Buzina no Veículo · <strong>M</strong> — Músicas</p>
                <p><strong>F10</strong> — Mini-Blender + IA · <strong>F G H J K</strong> — 5 Pistas</p>
                <p><strong>ESC</strong> — Pausa / Briefing / Definições</p>
              </div>
            </div>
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
    document.getElementById("rhythm-close-btn-2")?.addEventListener("click", () => window.Rhythm5Lane.close(true));
    document.getElementById("rhythm-abort-btn")?.addEventListener("click", () => window.Rhythm5Lane.close(true));
    document.getElementById("rhythm-next-diff-btn")?.addEventListener("click", () => {
      window.AudioEngine?.playUiClick?.();
      window.Rhythm5Lane.goToDifficultyStep();
    });
    document.getElementById("rhythm-back-tracks-btn")?.addEventListener("click", () => {
      window.AudioEngine?.playUiClick?.();
      window.Rhythm5Lane.goToTrackStep();
    });
    document.getElementById("rhythm-start-btn")?.addEventListener("click", () => window.Rhythm5Lane.startShow());
    document.getElementById("rhythm-preview-btn")?.addEventListener("click", () => window.Rhythm5Lane.previewTrack());
    document.querySelectorAll("#rhythm-setup .rhythm-diff-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const diff = btn.dataset.diff || "medio";
        if (window.Rhythm5Lane?.setDifficulty) window.Rhythm5Lane.setDifficulty(diff);
        if (window.AudioEngine?.playUiClick) window.AudioEngine.playUiClick();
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
