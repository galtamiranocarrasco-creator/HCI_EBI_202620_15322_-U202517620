/**
 * ui-helpers.js - Accesibilidad (A+/A-, Modo Sol), Alertas y Chatbot Genérico
 */
document.addEventListener('DOMContentLoaded', () => {
  initAccessibility();
  initGenericChatbot();
});

function initAccessibility() {
  let fontSize = parseInt(localStorage.getItem('eco_font_size')) || 16;
  document.documentElement.style.setProperty('--base-font-size', `${fontSize}px`);

  const sunActive = localStorage.getItem('eco_sun_mode') === 'true';
  if (sunActive) {
    document.body.classList.add('sunlight-mode');
    const sunBtn = document.getElementById('btnSunMode');
    if (sunBtn) sunBtn.classList.add('active');
  }

  const btnUp = document.getElementById('btnFontUp');
  const btnDown = document.getElementById('btnFontDown');
  const btnSun = document.getElementById('btnSunMode');

  if (btnUp) {
    btnUp.addEventListener('click', () => {
      if (fontSize < 24) {
        fontSize += 2;
        document.documentElement.style.setProperty('--base-font-size', `${fontSize}px`);
        localStorage.setItem('eco_font_size', fontSize);
      }
    });
  }

  if (btnDown) {
    btnDown.addEventListener('click', () => {
      if (fontSize > 12) {
        fontSize -= 2;
        document.documentElement.style.setProperty('--base-font-size', `${fontSize}px`);
        localStorage.setItem('eco_font_size', fontSize);
      }
    });
  }

  if (btnSun) {
    btnSun.addEventListener('click', () => {
      document.body.classList.toggle('sunlight-mode');
      const isOn = document.body.classList.contains('sunlight-mode');
      btnSun.classList.toggle('active', isOn);
      localStorage.setItem('eco_sun_mode', isOn);
    });
  }
}

function showAlert(message, type = 'success') {
  const alertBox = document.getElementById('globalAlert');
  if (!alertBox) return;

  alertBox.className = `alert-box show alert-${type}`;
  alertBox.innerHTML = `
    <div>${message}</div>
    <button type="button" onclick="this.parentElement.classList.remove('show')" style="background:none;border:none;font-weight:bold;cursor:pointer;font-size:1.1rem;color:inherit;">✕</button>
  `;
  alertBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function initGenericChatbot() {
  const role = document.body.dataset.role || 'login';
  const toggleBtn = document.getElementById('chatbotToggle');
  const chatWindow = document.getElementById('chatbotWindow');
  const closeBtn = document.getElementById('closeChat');
  const sendBtn = document.getElementById('sendChatBtn');
  const chatInput = document.getElementById('chatInput');
  const messagesBox = document.getElementById('chatMessages');
  const quickBox = document.getElementById('chatQuickReplies');

  if (!toggleBtn || !chatWindow) return;

  const guideByRole = {
    login: {
      welcome: '¡Hola! Soy el Ayudante Rápido. Elige tu perfil para entrar a tu pantalla.',
      buttons: ['¿Cómo ingreso?', 'Soy generador', 'Soy recolector']
    },
    generador: {
      welcome: '¡Hola! Aquí puedes pedir recojo o ir a la pantalla de tu historial y puntos.',
      buttons: ['¿Cómo pido recojo?', 'Ver mis puntos', 'Luz del sol']
    },
    recolector: {
      welcome: '¡Hola! Acepta un punto para ir a la pantalla de ruta, o revisa tu historial.',
      buttons: ['¿Cómo acepto?', 'Volver atrás', '¿Qué pasa si demoro?']
    },
    municipalidad: {
      welcome: 'Panel Municipal: revisa la gráfica de 10 recojos/día o entra a Ver Detalle Completo.',
      buttons: ['Ver detalle', 'Límite de 10', 'Luz del sol']
    }
  };

  const currentGuide = guideByRole[role] || guideByRole.login;
  addChatMessage(currentGuide.welcome, 'bot');

  if (quickBox) {
    quickBox.innerHTML = currentGuide.buttons
      .map(label => `<button type="button" class="quick-btn">${label}</button>`)
      .join('');

    quickBox.querySelectorAll('.quick-btn').forEach(btn => {
      btn.addEventListener('click', () => processGenericReply(btn.textContent));
    });
  }

  toggleBtn.addEventListener('click', () => chatWindow.classList.toggle('open'));
  if (closeBtn) closeBtn.addEventListener('click', () => chatWindow.classList.remove('open'));

  if (sendBtn && chatInput) {
    sendBtn.addEventListener('click', () => {
      if (chatInput.value.trim()) {
        processGenericReply(chatInput.value.trim());
        chatInput.value = '';
      }
    });
    chatInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter' && chatInput.value.trim()) {
        processGenericReply(chatInput.value.trim());
        chatInput.value = '';
      }
    });
  }

  function addChatMessage(text, sender) {
    const div = document.createElement('div');
    div.className = `chat-msg chat-${sender}`;
    div.textContent = text;
    messagesBox.appendChild(div);
    messagesBox.scrollTop = messagesBox.scrollHeight;
  }

  function processGenericReply(userText) {
    addChatMessage(userText, 'user');
    const txt = userText.toLowerCase();
    let answer = 'Usa los botones superiores A+/A- para la letra o "☀️ Modo Sol" bajo luz fuerte.';

    if (txt.includes('ingreso')) {
      answer = 'Selecciona tu segmento, escribe tu nombre y pulsa Ingresar (o usa los botones rápidos).';
    } else if (txt.includes('pido recojo') || txt.includes('generador')) {
      answer = 'Marca los materiales, cantidad en kg, ubicación y horario. Al confirmar ganarás 10 pts por kg.';
    } else if (txt.includes('puntos')) {
      answer = 'Pulsa el botón "📋 Ver mi Historial y Puntos" para ir a la pantalla donde salen todas tus entregas.';
    } else if (txt.includes('acepto') || txt.includes('recolector')) {
      answer = 'Al pulsar "Aceptar Recojo" pasarás automáticamente a la pantalla con el mapa de ruta.';
    } else if (txt.includes('volver')) {
      answer = 'En cada pantalla tienes el botón "⬅️ Volver atrás" para regresar a buscar nuevos recojos.';
    } else if (txt.includes('demoro')) {
      answer = 'Si pasa el tiempo estimado sin pulsar "Recojo Completado", saldrá una alerta de error recordándotelo.';
    } else if (txt.includes('detalle')) {
      answer = 'Pulsa "📄 Ver Detalle Completo" para abrir la pantalla de reportes y descargar el archivo.';
    } else if (txt.includes('límite') || txt.includes('10')) {
      answer = 'El sistema permite hasta 10 recojos por día; la gráfica de barras muestra el avance diario.';
    }

    setTimeout(() => addChatMessage(answer, 'bot'), 250);
  }
}