/**
 * APP.JS - Lógica de Control y Persistencia Educativa
 * Gestiona el estado de la aplicación, navegación por URL, modo embed y generación del Cuaderno .txt
 */

document.addEventListener("DOMContentLoaded", () => {
  // 1. Obtener parámetros de la URL
  const urlParams = new URLSearchParams(window.location.search);
  const currentUnitParam = parseInt(urlParams.get("unit")) || 1;
  const isEmbedMode = urlParams.get("embed") === "1";

  // 2. Estado local de la sesión del estudiante
  let currentModule = MODULES_DATA.find(m => m.unit === currentUnitParam) || MODULES_DATA[0];
  let studentData = {
    name: "",
    initialResponses: {},
    activityData: {},
    transferResponses: {},
    finalResponses: {},
    metaResponses: {}
  };

  // Cargar respaldo temporal de localStorage si existe
  loadFromLocalStorage();

  // 3. Configurar modo embed si corresponde
  if (isEmbedMode) {
    document.body.classList.add("embed-mode");
  }

  // 4. Inicializar Interfaz
  renderTabs();
  renderModule(currentModule);
  renderTeacherSnippets();
  setupEventListeners();

  /**
   * Renderiza la barra de navegación de pestañas (Oculta en modo embed)
   */
  function renderTabs() {
    const navTabsContainer = document.getElementById("nav-tabs");
    if (!navTabsContainer) return;
    navTabsContainer.innerHTML = "";

    MODULES_DATA.forEach(mod => {
      const btn = document.createElement("button");
      btn.className = `tab-btn ${mod.id === currentModule.id ? "active" : ""}`;
      btn.innerText = `Módulo ${mod.unit}`;
      btn.addEventListener("click", () => {
        currentModule = mod;
        const newUrl = `?mode=student&unit=${mod.unit}${isEmbedMode ? "&embed=1" : ""}`;
        window.history.pushState({}, "", newUrl);
        renderTabs();
        renderModule(currentModule);
      });
      navTabsContainer.appendChild(btn);
    });
  }

  /**
   * Carga los datos del módulo activo en el DOM
   */
  function renderModule(mod) {
    // Encabezados
    document.getElementById("mod-id-badge").innerText = `Módulo ${mod.unit}`;
    document.getElementById("mod-title").innerText = mod.title;
    document.getElementById("mod-purpose").innerText = mod.purpose;

    // Paso 1: Pregunta Inicial
    document.getElementById("mod-initial-question").innerText = mod.initialQuestion;
    const initialInput = document.getElementById("initial-reflection");
    initialInput.value = studentData.initialResponses[mod.id] || "";

    // Paso 2: Actividad Interactiva
    renderInteractiveActivity(mod);

    // Paso 3: Transferencia
    renderTransferActivity(mod);

    // Paso 4: Final y Metacognición
    document.getElementById("lbl-final-question").innerText = mod.finalQuestion;
    document.getElementById("lbl-meta-question").innerText = mod.metaQuestion;
    
    document.getElementById("final-reflection").value = studentData.finalResponses[mod.id] || "";
    document.getElementById("meta-reflection").value = studentData.metaResponses[mod.id] || "";
    
    // Restaurar nombre
    const nameInput = document.getElementById("input-student-name");
    if (nameInput) nameInput.value = studentData.name || "";
  }

  /**
   * Renderiza la Actividad Interactiva según el ID del módulo
   */
  function renderInteractiveActivity(mod) {
    const container = document.getElementById("interactive-activity-container");
    const feedbackBox = document.getElementById("activity-feedback");
    feedbackBox.className = "feedback-box hidden";
    container.innerHTML = "";

    // Inicializar estado de actividad si no existe
    if (!studentData.activityData[mod.id]) {
      studentData.activityData[mod.id] = {};
    }

    if (mod.id === "m1" || mod.id === "m4") {
      // Actividad M1 & M4: Clasificación por asignación
      const items = mod.id === "m1" ? mod.activity.items : mod.activity.criteria;
      
      let html = `<p class="step-instruction">${mod.activity.instruction}</p>`;
      html += `<div class="drag-container">
        <div class="drop-zone" id="zone-where"><h4>WHERE (Filtra filas)</h4></div>
        <div class="drop-zone" id="zone-having"><h4>HAVING (Filtra grupos)</h4></div>
      </div>`;
      html += `<div class="cards-pool" id="cards-pool"><h4>Tarjetas por clasificar:</h4></div>`;
      html += `<button id="btn-check-m1" class="btn btn-action">Verificar Clasificación</button>`;
      
      container.innerHTML = html;

      const pool = document.getElementById("cards-pool");
      const zoneWhere = document.getElementById("zone-where");
      const zoneHaving = document.getElementById("zone-having");

      items.forEach(item => {
        const card = document.createElement("div");
        card.className = "draggable-card";
        card.id = `card-${item.id}`;
        card.innerHTML = `
          <span>${item.text}</span>
          <div class="card-actions">
            <button class="btn-assign" data-target="WHERE">WHERE</button>
            <button class="btn-assign" data-target="HAVING">HAVING</button>
          </div>
        `;

        // Asignación de clicks
        card.querySelectorAll(".btn-assign").forEach(btn => {
          btn.addEventListener("click", (e) => {
            const target = e.target.getAttribute("data-target");
            studentData.activityData[mod.id][item.id] = target;
            saveToLocalStorage();
            
            if (target === "WHERE") {
              zoneWhere.appendChild(card);
            } else {
              zoneHaving.appendChild(card);
            }
          });
        });

        // Posicionar en su zona si ya fue guardado previamente
        const savedTarget = studentData.activityData[mod.id][item.id];
        if (savedTarget === "WHERE") {
          zoneWhere.appendChild(card);
        } else if (savedTarget === "HAVING") {
          zoneHaving.appendChild(card);
        } else {
          pool.appendChild(card);
        }
      });

      document.getElementById("btn-check-m1").addEventListener("click", () => {
        let correctCount = 0;
        let hints = [];

        items.forEach(item => {
          const userTarget = studentData.activityData[mod.id][item.id];
          const expectedTarget = mod.id === "m1" ? item.correct : item.target;
          if (userTarget === expectedTarget) {
            correctCount++;
          } else {
            hints.push(`• <strong>${item.text}</strong>: ${item.hint}`);
          }
        });

        if (correctCount === items.length) {
          showFeedback(feedbackBox, "¡Excelente! Has clasificado todas las condiciones correctamente.", "success");
        } else {
          let msg = `Has clasificado correctamente ${correctCount} de ${items.length}.<br><br><strong>Pistas de revisión:</strong><br>` + hints.join("<br>");
          showFeedback(feedbackBox, msg, "warning");
        }
      });

    } else if (mod.id === "m2") {
      // Actividad M2: Armador de SQL
      const act = mod.activity;
      let html = `<p class="step-instruction">${act.instruction}</p>`;
      html += `<div class="sql-builder-workspace">
        <div class="sql-line"><span class="sql-keyword">SELECT</span> curso, 
          <select id="sel-agregacion" class="sql-select">
            <option value="">[Seleccionar agregación]</option>
            ${act.tokens.agregacion.map(t => `<option value="${t}">${t}</option>`).join("")}
          </select>(nota) AS promedio
        </div>
        <div class="sql-line"><span class="sql-keyword">FROM</span> examenes</div>
        <div class="sql-line"><span class="sql-keyword">GROUP BY</span> 
          <select id="sel-columna" class="sql-select">
            <option value="">[Seleccionar columna]</option>
            ${act.tokens.columna.map(t => `<option value="${t}">${t}</option>`).join("")}
          </select>
        </div>
        <div class="sql-line"><span class="sql-keyword">HAVING</span> 
          <select id="sel-condicion" class="sql-select">
            <option value="">[Seleccionar condición]</option>
            ${act.tokens.condicion.map(t => `<option value="${t}">${t}</option>`).join("")}
          </select> >= 8;
        </div>
      </div>`;
      html += `<button id="btn-check-m2" class="btn btn-action">Validar Consulta SQL</button>`;

      container.innerHTML = html;

      // Restaurar respuestas si existen
      const saved = studentData.activityData[mod.id] || {};
      if (saved.agregacion) document.getElementById("sel-agregacion").value = saved.agregacion;
      if (saved.columna) document.getElementById("sel-columna").value = saved.columna;
      if (saved.condicion) document.getElementById("sel-condicion").value = saved.condicion;

      document.getElementById("btn-check-m2").addEventListener("click", () => {
        const selAgr = document.getElementById("sel-agregacion").value;
        const selCol = document.getElementById("sel-columna").value;
        const selCon = document.getElementById("sel-condicion").value;

        studentData.activityData[mod.id] = { agregacion: selAgr, columna: selCol, condicion: selCon };
        saveToLocalStorage();

        const isAgrOk = selAgr === act.correctAnswers.agregacion;
        const isColOk = selCol === act.correctAnswers.columna;
        const isConOk = selCon === act.correctAnswers.condicion;

        if (isAgrOk && isColOk && isConOk) {
          showFeedback(feedbackBox, "¡Consulta estructurada correctamente! El filtro HAVING evalúa exactamente la misma agregación que la lista del SELECT.", "success");
        } else {
          let hints = [];
          if (!isAgrOk) hints.push(`• <strong>Agregación:</strong> ${act.hints.agregacion}`);
          if (!isColOk) hints.push(`• <strong>GROUP BY:</strong> ${act.hints.columna}`);
          if (!isConOk) hints.push(`• <strong>HAVING:</strong> ${act.hints.condicion}`);
          showFeedback(feedbackBox, "Tu consulta contiene errores de lógica. Revisá lo siguiente:<br>" + hints.join("<br>"), "warning");
        }
      });

    } else if (mod.id === "m3") {
      // Actividad M3: Depurador de Código
      const act = mod.activity;
      let html = `<p class="step-instruction">${act.instruction}</p>`;
      html += `<div class="code-debug-card" id="code-debug-card">`;
      act.codeLines.forEach(line => {
        html += `<div class="code-line" data-id="${line.id}"><code>${line.code}</code></div>`;
      });
      html += `</div>`;

      html += `<div id="debug-options-container" class="debug-options hidden">
        <p><strong>¿Por qué esta línea contiene un error?</strong></p>
        <div class="radio-group">
          ${act.reasons.map(r => `
            <label class="radio-label">
              <input type="radio" name="reason-opt" value="${r.id}">
              ${r.text}
            </label>
          `).join("")}
        </div>
        <button id="btn-check-m3" class="btn btn-action">Confirmar Depuración</button>
      </div>`;

      container.innerHTML = html;

      const codeLines = container.querySelectorAll(".code-line");
      const optionsContainer = document.getElementById("debug-options-container");

      codeLines.forEach(lineEl => {
        lineEl.addEventListener("click", () => {
          codeLines.forEach(l => l.classList.remove("selected-error"));
          lineEl.classList.add("selected-error");
          const selectedId = lineEl.getAttribute("data-id");
          studentData.activityData[mod.id].selectedLine = selectedId;
          saveToLocalStorage();
          optionsContainer.classList.remove("hidden");
        });
      });

      // Restaurar si existe selección previa
      const savedLine = studentData.activityData[mod.id].selectedLine;
      if (savedLine) {
        const lineEl = container.querySelector(`[data-id="${savedLine}"]`);
        if (lineEl) {
          lineEl.classList.add("selected-error");
          optionsContainer.classList.remove("hidden");
        }
      }

      document.getElementById("btn-check-m3").addEventListener("click", () => {
        const selectedRadio = document.querySelector('input[name="reason-opt"]:checked');
        const selectedLine = studentData.activityData[mod.id].selectedLine;

        if (!selectedLine) {
          showFeedback(feedbackBox, "Por favor marcá primero la línea de código que contiene el error.", "warning");
          return;
        }

        if (!selectedRadio) {
          showFeedback(feedbackBox, "Por favor seleccioná una justificación para el error.", "warning");
          return;
        }

        const reasonId = selectedRadio.value;
        studentData.activityData[mod.id].selectedReason = reasonId;
        saveToLocalStorage();

        const isLineCorrect = selectedLine === act.errorLineId;
        const isReasonCorrect = act.reasons.find(r => r.id === reasonId)?.correct;

        if (isLineCorrect && isReasonCorrect) {
          showFeedback(feedbackBox, `¡Correcto! ${act.hints}`, "success");
        } else {
          showFeedback(feedbackBox, "Respuesta incorrecta. La cláusula HAVING se ejecuta y debe escribirse después de GROUP BY en la sintaxis SQL.", "warning");
        }
      });
    }
  }

  /**
   * Renderiza la Actividad de Transferencia según el ID del módulo
   */
  function renderTransferActivity(mod) {
    const container = document.getElementById("transfer-container");
    const feedbackBox = document.getElementById("transfer-feedback");
    const desc = document.getElementById("transfer-description");
    
    feedbackBox.className = "feedback-box hidden";
    container.innerHTML = "";
    desc.innerText = mod.transfer.instruction;

    if (mod.id === "m1") {
      let html = `<div class="options-group">`;
      mod.transfer.options.forEach(opt => {
        html += `<div class="option-card" data-id="${opt.id}">
          <pre>${opt.sql}</pre>
        </div>`;
      });
      html += `</div>`;
      container.innerHTML = html;

      const cards = container.querySelectorAll(".option-card");
      cards.forEach(card => {
        card.addEventListener("click", () => {
          const optId = card.getAttribute("data-id");
          const selectedOpt = mod.transfer.options.find(o => o.id === optId);
          studentData.transferResponses[mod.id] = optId;
          saveToLocalStorage();

          if (selectedOpt.correct) {
            showFeedback(feedbackBox, selectedOpt.feedback, "success");
          } else {
            showFeedback(feedbackBox, selectedOpt.feedback, "warning");
          }
        });
      });

    } else {
      // m2, m3, m4: Textarea de aplicación abierta
      let html = `
        <div class="form-group">
          <textarea id="transfer-input" rows="4" class="form-textarea" placeholder="${mod.transfer.placeholder}"></textarea>
        </div>
        <button id="btn-save-transfer" class="btn btn-action">Guardar Respuesta de Transferencia</button>
      `;
      container.innerHTML = html;

      const textarea = document.getElementById("transfer-input");
      textarea.value = studentData.transferResponses[mod.id] || "";

      document.getElementById("btn-save-transfer").addEventListener("click", () => {
        const val = textarea.value.trim();
        if (!val) {
          showFeedback(feedbackBox, "Por favor escribí tu respuesta antes de guardar.", "warning");
          return;
        }

        studentData.transferResponses[mod.id] = val;
        saveToLocalStorage();

        let feedbackText = "¡Respuesta guardada con éxito!<br><br><strong>Respuesta de referencia sugerida:</strong><br>" + mod.transfer.sampleCorrect;
        showFeedback(feedbackBox, feedbackText, "success");
      });
    }
  }

  /**
   * Genera los snippets de iFrame para el Panel Docente
   */
  function renderTeacherSnippets() {
    const container = document.getElementById("iframe-snippets-container");
    if (!container) return;

    const baseUrl = window.location.origin + window.location.pathname;
    container.innerHTML = "";

    MODULES_DATA.forEach(mod => {
      const embedUrl = `${baseUrl}?embed=1&unit=${mod.unit}`;
      const iframeCode = `<iframe src="${embedUrl}" width="100%" height="750" frameborder="0" allowfullscreen></iframe>`;
      
      const div = document.createElement("div");
      div.className = "snippet-item";
      div.innerHTML = `
        <h4>Módulo ${mod.unit}: ${mod.title}</h4>
        <textarea class="snippet-code" readonly>${iframeCode}</textarea>
      `;
      container.appendChild(div);
    });
  }

  /**
   * Vincula los oyentes de eventos globales
   */
  function setupEventListeners() {
    // Inputs del estudiante
    const nameInput = document.getElementById("input-student-name");
    if (nameInput) {
      nameInput.addEventListener("input", (e) => {
        studentData.name = e.target.value;
        saveToLocalStorage();
      });
    }

    const initialInput = document.getElementById("initial-reflection");
    if (initialInput) {
      initialInput.addEventListener("input", (e) => {
        studentData.initialResponses[currentModule.id] = e.target.value;
        saveToLocalStorage();
      });
    }

    const finalInput = document.getElementById("final-reflection");
    if (finalInput) {
      finalInput.addEventListener("input", (e) => {
        studentData.finalResponses[currentModule.id] = e.target.value;
        saveToLocalStorage();
      });
    }

    const metaInput = document.getElementById("meta-reflection");
    if (metaInput) {
      metaInput.addEventListener("input", (e) => {
        studentData.metaResponses[currentModule.id] = e.target.value;
        saveToLocalStorage();
      });
    }

    // Modal Vista Docente
    const teacherToggle = document.getElementById("btn-teacher-toggle");
    const teacherPanel = document.getElementById("teacher-panel");
    const closeTeacher = document.getElementById("btn-close-teacher");

    if (teacherToggle && teacherPanel) {
      teacherToggle.addEventListener("click", () => {
        teacherPanel.classList.remove("hidden");
      });
    }

    if (closeTeacher && teacherPanel) {
      closeTeacher.addEventListener("click", () => {
        teacherPanel.classList.add("hidden");
      });
    }

    // Botón Descargar Cuaderno (.txt)
    const btnDownload = document.getElementById("btn-download-notebook");
    if (btnDownload) {
      btnDownload.addEventListener("click", downloadStudentNotebook);
    }
  }

  /**
   * Muestra mensajes de feedback
   */
  function showFeedback(element, message, type) {
    element.className = `feedback-box ${type}`;
    element.innerHTML = message;
  }

  /**
   * Persistencia en localStorage
   */
  function saveToLocalStorage() {
    localStorage.setItem("utu_having_student_data", JSON.stringify(studentData));
  }

  function loadFromLocalStorage() {
    const saved = localStorage.getItem("utu_having_student_data");
    if (saved) {
      try {
        studentData = JSON.parse(saved);
      } catch (e) {
        console.error("Error al cargar localStorage:", e);
      }
    }
  }

  /**
   * Genera y descarga el archivo .txt de evidencia del estudiante
   */
  function downloadStudentNotebook() {
    const studentName = studentData.name.trim() || "Estudiante_Anonimo";
    const dateStr = new Date().toLocaleDateString("es-UY");

    let content = `=================================================================\n`;
    let summaryHeader = `CUADERNO DE CAMPO VIRTUAL - EVIDENCIA DE APRENDIZAJE\n`;
    content += summaryHeader;
    content += `Asignatura: Base de Datos | Tema: HAVING en MySQL\n`;
    content += `Estudiante: ${studentName}\n`;
    content += `Fecha de generación: ${dateStr}\n`;
    content += `=================================================================\n\n`;

    MODULES_DATA.forEach(mod => {
      content += `-----------------------------------------------------------------\n`;
      content += `MÓDULO ${mod.unit}: ${mod.title}\n`;
      content += `-----------------------------------------------------------------\n`;
      content += `1. REFLEXIÓN INICIAL:\n`;
      content += `${studentData.initialResponses[mod.id] || "[Sin respuesta]"}\n\n`;

      content += `2. DESAFÍO DE TRANSFERENCIA / APLICACIÓN:\n`;
      const transferResp = studentData.transferResponses[mod.id];
      if (mod.id === "m1") {
        const selectedOpt = mod.transfer.options.find(o => o.id === transferResp);
        content += `Opción elegida: ${selectedOpt ? selectedOpt.id : "[Sin responder]"}\n`;
      } else {
        content += `${transferResp || "[Sin respuesta]"}\n`;
      }
      content += `\n`;

      content += `3. RESPUESTA FINAL:\n`;
      content += `${studentData.finalResponses[mod.id] || "[Sin respuesta]"}\n\n`;

      content += `4. REFLEXIÓN METACOGNITIVA:\n`;
      content += `${studentData.metaResponses[mod.id] || "[Sin respuesta]"}\n\n`;
    });

    content += `=================================================================\n`;
    content += `Fin del documento - UTU Bachillerato Tecnológico en Informática\n`;
    content += `=================================================================\n`;

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `Cuaderno_HAVING_${studentName.replace(/\s+/g, "_")}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
});