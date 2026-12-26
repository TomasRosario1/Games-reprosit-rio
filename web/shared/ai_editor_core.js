/* ============================================================================
   MINI-BLENDER EDITOR + ASSISTENTE IA HÍBRIDO (PT-PT + OLLAMA RX 7600 XT)
   Liga-se a qualquer motor (Versão A Three.js ou Versão B Babylon.js) via adapter
   ============================================================================ */
window.EditorAICore = (() => {
  let adapter = null;
  let undoStack = [];
  let selectedObj = null;
  let deleteArmed = false;
  let deleteArmTimer = null;

  function resetDeleteConfirm() {
    deleteArmed = false;
    if (deleteArmTimer) { clearTimeout(deleteArmTimer); deleteArmTimer = null; }
    const delBtn = document.getElementById("ed-delete-btn");
    if (delBtn) {
      delBtn.textContent = "Eliminar";
      delBtn.classList.remove("confirm-danger");
    }
  }

  function logAI(who, text) {
    const log = document.getElementById("ai-chat-log");
    if (!log) return;
    const div = document.createElement("div");
    div.className = who === "user" ? "ai-msg-user" : "ai-msg-bot";
    div.textContent = (who === "user" ? "Tu: " : "IA Editor: ") + text;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  }

  function syncSelectionUI(info) {
    selectedObj = info;
    resetDeleteConfirm();
    const lbl = document.getElementById("ed-selected-name");
    if (lbl) lbl.textContent = info ? `${info.name} (${info.type || "objeto"})` : "Nenhum (ativa \"Vista 3D Ao Vivo\" e clica num objeto)";
    const applyBtn = document.getElementById("ed-apply-btn");
    const delBtn = document.getElementById("ed-delete-btn");
    if (applyBtn) applyBtn.disabled = !info;
    if (delBtn) delBtn.disabled = !info;
    if (!info) return;
    const setVal = (id, v) => {
      const el = document.getElementById(id);
      if (el && v !== undefined) el.value = Number(v).toFixed(2);
    };
    setVal("ed-pos-x", info.x);
    setVal("ed-pos-y", info.y);
    setVal("ed-pos-z", info.z);
    setVal("ed-scl-x", info.sx);
    setVal("ed-scl-y", info.sy);
    setVal("ed-scl-z", info.sz);
    const col = document.getElementById("ed-color");
    if (col && info.color) col.value = info.color;
  }

  function applyTransformFromUI() {
    if (!adapter || !selectedObj) return;
    const snap = { ...selectedObj };
    undoStack.push({ type: "transform", id: selectedObj.id, prev: snap });
    const next = {
      x: parseFloat(document.getElementById("ed-pos-x").value) || 0,
      y: parseFloat(document.getElementById("ed-pos-y").value) || 0,
      z: parseFloat(document.getElementById("ed-pos-z").value) || 0,
      sx: Math.max(0.1, parseFloat(document.getElementById("ed-scl-x").value) || 1),
      sy: Math.max(0.1, parseFloat(document.getElementById("ed-scl-y").value) || 1),
      sz: Math.max(0.1, parseFloat(document.getElementById("ed-scl-z").value) || 1),
      color: document.getElementById("ed-color").value
    };
    const updated = adapter.updateSelected(next);
    if (updated) {
      syncSelectionUI(updated);
      if (window.UIShell?.showFeedback) window.UIShell.showFeedback(`Alterações aplicadas a ${updated.name}`, "ok", true);
    }
  }

  function spawnFromUI() {
    if (!adapter) return;
    const kind = document.getElementById("ed-spawn-kind").value;
    const created = adapter.spawnAsset(kind);
    if (created) {
      undoStack.push({ type: "spawn", id: created.id });
      syncSelectionUI(created);
      logAI("bot", `Objeto "${created.name}" criado à tua frente.`);
      if (window.UIShell?.showFeedback) window.UIShell.showFeedback(`Criado: ${created.name}`, "ok", true);
    }
  }

  function undo() {
    if (!adapter || undoStack.length === 0) {
      logAI("bot", "Nada para anular.");
      if (window.UIShell?.showFeedback) window.UIShell.showFeedback("Nada para anular", "warn", false);
      return;
    }
    const last = undoStack.pop();
    if (last.type === "transform") {
      const res = adapter.restoreObject(last.id, last.prev);
      if (res) syncSelectionUI(res);
      logAI("bot", "Última edição revertida.");
      if (window.UIShell?.showFeedback) window.UIShell.showFeedback("Última edição anulada (Undo)", "info", true);
    } else if (last.type === "spawn") {
      adapter.deleteObject(last.id);
      syncSelectionUI(null);
      logAI("bot", "Último objeto criado removido.");
      if (window.UIShell?.showFeedback) window.UIShell.showFeedback("Último objeto removido (Undo)", "info", true);
    }
  }

  function exportSceneJSON() {
    if (!adapter) return;
    const data = adapter.exportCustomizations();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `pink_street_edicao_${window.GAME_VERSION || "a"}.json`;
    a.click();
    logAI("bot", "Ficheiro JSON do cenário exportado!");
    if (window.UIShell?.showFeedback) window.UIShell.showFeedback("Cenário exportado em JSON", "ok", true);
  }

  function saveLocalScene() {
    if (!adapter) return;
    const data = adapter.exportCustomizations();
    localStorage.setItem("album_exp_scene_" + (window.GAME_VERSION || "a"), JSON.stringify(data));
    logAI("bot", "Alterações guardadas localmente no navegador.");
    if (window.UIShell?.showFeedback) window.UIShell.showFeedback("Cena guardada localmente", "ok", true);
  }

  // Interpretação local rápida em Português (funciona 100% offline/imediato)
  function executeNaturalCommand(cmd) {
    const low = cmd.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (!adapter) return "Motor ainda não ligado.";

    // Mudar cor do objeto selecionado
    const colorMap = {
      rosa: "#ec4899", pink: "#ec4899",
      vermelho: "#e53935", bordeaux: "#c7332e",
      azul: "#1e90ff", verde: "#2ed573",
      amarelo: "#f2b705", ouro: "#f2b705",
      roxo: "#c850ff", preto: "#181a22", branco: "#f2f4f8", laranja: "#ff7f50"
    };

    if (low.includes("cria") || low.includes("adiciona") || low.includes("spawn") || low.includes("poe") || low.includes("mete")) {
      let kind = "candeeiro";
      if (low.includes("policia") || low.includes("psp")) kind = "police";
      else if (low.includes("taxi")) kind = "taxi";
      else if (low.includes("suv") || low.includes("jipe")) kind = "suv";
      else if (low.includes("pickup") || low.includes("carrinha carga")) kind = "pickup";
      else if (low.includes("carrinha") || low.includes("wagon") || low.includes("familiar")) kind = "wagon";
      else if (low.includes("compact")) kind = "compact";
      else if (low.includes("hatch")) kind = "hatch";
      else if (low.includes("sedan")) kind = "sedan";
      else if (low.includes("carro") || low.includes("monza")) kind = "monza";
      else if (low.includes("arvore")) kind = "arvore";
      else if (low.includes("mesa") || low.includes("esplanada")) kind = "mesa";
      else if (low.includes("neon") || low.includes("luz") || low.includes("holofote")) kind = "holofote";
      else if (low.includes("banco")) kind = "banco";
      const obj = adapter.spawnAsset(kind);
      if (obj) {
        undoStack.push({ type: "spawn", id: obj.id });
        syncSelectionUI(obj);
        return `Criei "${obj.name}" diretamente à frente da tua câmara.`;
      }
    }

    if (low.includes("teleporta") || low.includes("vai para") || low.includes("leva")) {
      if (low.includes("casa") || low.includes("piano") || low.includes("direito")) { adapter.teleport("casa"); return "Teleportado para o 1.º Direito (Sala / Piano · Pink Street)."; }
      if (low.includes("music") || low.includes("box")) { adapter.teleport("musicbox"); return "Teleportado para a entrada do Bar Music Box na Pink Street."; }
      if (low.includes("elocuente") || low.includes("elecuente") || low.includes("disco")) { adapter.teleport("elecuente"); return "Teleportado para a Discoteca Elocuente."; }
      if (low.includes("garagem") || low.includes("video")) { adapter.teleport("garagem"); return "Teleportado para a Garagem do Videoclip."; }
      if (low.includes("pensao") || low.includes("amor")) { adapter.teleport("pensao"); return "Teleportado para a Pensão Amor na Pink Street."; }
      if (low.includes("tasca") || low.includes("fado")) { adapter.teleport("tasca"); return "Teleportado para a Tasca do Cais."; }
      if (low.includes("parque") || low.includes("estacion")) { adapter.teleport("parque"); return "Teleportado para o Parque de Estacionamento do Cais do Sodré."; }
      if (low.includes("pink") || low.includes("rosa") || low.includes("carvalho")) { adapter.teleport("pink_street"); return "Teleportado para o coração da Pink Street (Rua Nova do Carvalho)."; }
      if (low.includes("cais") || low.includes("tejo") || low.includes("rio") || low.includes("24 de julho")) { adapter.teleport("cais"); return "Teleportado para a frente ribeirinha do Cais do Sodré."; }
    }

    if (low.includes("filtro")) {
      if (low.includes("retro") || low.includes("1998")) { window.FiltersSystem.selectPreset("retro_1998"); return "Filtro alterado para Retro · Clássico 1998."; }
      if (low.includes("cinza") || low.includes("urbano") || low.includes("2008")) { window.FiltersSystem.selectPreset("cinza_urbano"); return "Filtro alterado para Cinza Urbano · 2008."; }
      if (low.includes("fria") || low.includes("nevoa") || low.includes("2001")) { window.FiltersSystem.selectPreset("noite_azul_humida"); return "Filtro alterado para Noite Fria · Névoa 2001."; }
      if (low.includes("neon") || low.includes("80")) { window.FiltersSystem.selectPreset("neon_tropical"); return "Filtro alterado para Néon Retro · Anos 80."; }
      if (low.includes("rosa") || low.includes("samuka")) { window.FiltersSystem.selectPreset("samuka_pink"); return "Filtro alterado para DJ Samuka · Rosa Club."; }
      if (low.includes("noir") || low.includes("preto")) { window.FiltersSystem.selectPreset("noir_pb"); return "Filtro alterado para Cinema Noir P&B."; }
      window.FiltersSystem.selectPreset("noite_sodio_quente");
      return "Filtro alterado para Noite Quente · Sódio 2004.";
    }

    if (low.includes("escuro") || low.includes("apaga") || low.includes("luz")) {
      const dark = low.includes("escuro") || low.includes("apaga") || low.includes("menos");
      adapter.adjustLighting(dark ? -0.25 : 0.25);
      return dark ? "Reduzi a intensidade da iluminação ambiente para noite mais fechada." : "Aumentei os focos luminosos da cena.";
    }

    // Alteração no objeto selecionado (cor, escala, mover)
    if (selectedObj) {
      const prev = { ...selectedObj };
      let changed = false;
      const patch = { ...selectedObj };

      for (const [k, hex] of Object.entries(colorMap)) {
        if (low.includes(k)) {
          patch.color = hex;
          changed = true;
        }
      }
      if (low.includes("maior") || low.includes("aumenta") || low.includes("grande")) {
        patch.sx *= 1.35; patch.sy *= 1.35; patch.sz *= 1.35;
        changed = true;
      }
      if (low.includes("menor") || low.includes("pequeno") || low.includes("reduz")) {
        patch.sx *= 0.72; patch.sy *= 0.72; patch.sz *= 0.72;
        changed = true;
      }
      if (low.includes("sobe") || low.includes("cima")) { patch.y += 1.0; changed = true; }
      if (low.includes("desce") || low.includes("baixo")) { patch.y -= 1.0; changed = true; }
      if (low.includes("apagar objeto") || low.includes("remove") || low.includes("elimina")) {
        adapter.deleteObject(selectedObj.id);
        syncSelectionUI(null);
        return "Objeto selecionado removido da cena.";
      }

      if (changed) {
        undoStack.push({ type: "transform", id: selectedObj.id, prev });
        const upd = adapter.updateSelected(patch);
        if (upd) syncSelectionUI(upd);
        return `Modifiquei "${selectedObj.name}" conforme pediste!`;
      }
    }

    return "Comando recebido. Experimenta clicar num objeto 3D à tua frente e pedir: «pinta de rosa», «aumenta», «cria um táxi», «cria holofote», «filtro retro» ou «vai para Elocuente».";
  }

  async function askAI() {
    const input = document.getElementById("ai-prompt-input");
    const useOllama = document.getElementById("ai-use-ollama")?.checked;
    const modelName = document.getElementById("ai-ollama-model")?.value || "qwen2.5:7b";
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    logAI("user", text);

    if (useOllama) {
      logAI("bot", `A consultar Ollama local (${modelName}) na tua RX 7600 XT...`);
      try {
        const res = await fetch("http://127.0.0.1:11434/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: modelName,
            stream: false,
            prompt: `És um editor 3D Mini-Blender dentro do jogo Álbum Experimental (Pink Street, Lisboa). Responde em 1 frase curta em Português Europeu e inclui uma ação simples se aplicável. Objeto selecionado: ${selectedObj ? selectedObj.name : "nenhum"}. Pedido do criador: ${text}`
          })
        });
        if (res.ok) {
          const data = await res.json();
          const localRes = executeNaturalCommand(text);
          logAI("bot", (data.response || "").trim() || localRes);
          return;
        }
      } catch (_) {
        logAI("bot", "Ollama local (127.0.0.1:11434) não respondeu — a aplicar motor IA integrado:");
      }
    }

    const reply = executeNaturalCommand(text);
    logAI("bot", reply);
  }

  function init(engineAdapter) {
    adapter = engineAdapter;
    const bind = (id, ev, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener(ev, fn);
    };
    bind("ed-apply-btn", "click", applyTransformFromUI);
    bind("ed-spawn-btn", "click", spawnFromUI);
    bind("ed-undo-btn", "click", undo);
    bind("ed-save-btn", "click", saveLocalScene);
    bind("ed-export-btn", "click", exportSceneJSON);
    // Prevenção de erros em 2 passos ao eliminar (Don Norman — Error Prevention)
    bind("ed-delete-btn", "click", () => {
      if (!selectedObj || !adapter) return;
      const delBtn = document.getElementById("ed-delete-btn");
      if (!deleteArmed) {
        deleteArmed = true;
        if (delBtn) {
          delBtn.textContent = "Confirmar Eliminar?";
          delBtn.classList.add("confirm-danger");
        }
        if (window.UIShell?.showFeedback) window.UIShell.showFeedback("Clica outra vez para confirmar a eliminação", "warn", true);
        if (deleteArmTimer) clearTimeout(deleteArmTimer);
        deleteArmTimer = setTimeout(resetDeleteConfirm, 3000);
        return;
      }
      const removedName = selectedObj.name;
      adapter.deleteObject(selectedObj.id);
      syncSelectionUI(null);
      logAI("bot", `Objeto "${removedName}" removido.`);
      if (window.UIShell?.showFeedback) window.UIShell.showFeedback(`Removido: ${removedName}`, "info", true);
    });
    syncSelectionUI(null);
    bind("ai-send-btn", "click", askAI);
    bind("ai-prompt-input", "keydown", (e) => {
      if (e.key === "Enter") askAI();
    });
    document.querySelectorAll("[data-tp]").forEach(btn => {
      btn.addEventListener("click", () => {
        if (adapter) adapter.teleport(btn.dataset.tp);
        if (window.UIShell && !window.UIShell.isLiveEditor()) window.UIShell.setPause(false);
      });
    });
    document.querySelectorAll("[data-mission-jump]").forEach(btn => {
      btn.addEventListener("click", () => {
        if (adapter && adapter.jumpToMission) adapter.jumpToMission(btn.dataset.missionJump);
        if (window.UIShell) window.UIShell.setPause(false);
      });
    });
    logAI("bot", "Editor Mini-Blender + IA pronto. Clica em qualquer objeto 3D em frente ou escreve um pedido!");
  }

  return {
    init,
    syncSelectionUI,
    logAI
  };
})();
