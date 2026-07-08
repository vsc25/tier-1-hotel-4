/* ============================================
   CROSSCLOUDA T1 - HOTEL VERTICAL
   AI Chat Widget UI (widget.js)
   Bubble, Panel, Keyboard Handling, Language Toggle
   ============================================ */

(function() {
  'use strict';

  // ============================================
  // DOM REFERENCES
  // ============================================
  const chatBubble = document.getElementById('chatBubble');
  const chatPanel = document.getElementById('chatPanel');
  const chatMessages = document.getElementById('chatMessages');
  const chatInput = document.getElementById('chatInput');
  const chatSendBtn = document.getElementById('chatSendBtn');
  const typingIndicator = document.getElementById('typingIndicator');
  const langEn = document.getElementById('langEn');
  const langHi = document.getElementById('langHi');

  // ============================================
  // STATE
  // ============================================
  let isChatOpen = false;
  let currentLanguage = 'en';
  let chatHistory = [];
  let sessionStartTime = null;
  let messageCount = 0;

  // ============================================
  // LANGUAGE STRINGS
  // ============================================
  const strings = {
    en: {
      welcome: "Hello! Welcome to GrandStay. I'm your AI assistant. How can I help you today?",
      chooseLanguage: "Please choose your preferred language:",
      placeholder: "Type your message...",
      send: "Send",
      close: "Close chat",
      online: "Online",
      typing: "Typing...",
      bookNow: "Book Now",
      checkAvailability: "Check Availability",
      roomEnquiry: "Room Enquiry",
      banquetEnquiry: "Banquet Enquiry",
      restaurantReserve: "Reserve Table",
      faq: "FAQs",
      thankYou: "Thank you! We will contact you on WhatsApp shortly.",
      error: "Sorry, something went wrong. Please try again.",
      invalidInput: "Please enter a valid response.",
      privacyNote: "Your information is secure and protected under DPDP Act 2023."
    },
    hi: {
      welcome: "Namaste! GrandStay mein aapka swagat hai. Main aapki AI sahaayak hoon. Main aapki kya madad kar sakti hoon?",
      chooseLanguage: "Kripya apni pasandeeda bhasha chunein:",
      placeholder: "Apna sandesh likhein...",
      send: "Bhejein",
      close: "Chat band karein",
      online: "Online",
      typing: "Type kar rahi hoon...",
      bookNow: "Abhi Book Karein",
      checkAvailability: "Upalabdhata Jaanchein",
      roomEnquiry: "Kamra Poochtaach",
      banquetEnquiry: "Bojh Poochtaach",
      restaurantReserve: "Table Reserve Karein",
      faq: "Amoolya Prashn",
      thankYou: "Dhanyavaad! Hum aapko jald hi WhatsApp par sampark karenge.",
      error: "Kshama karein, kuchh galat ho gaya. Kripya dobara prayaas karein.",
      invalidInput: "Kripya ek maanya uttar darj karein.",
      privacyNote: "Aapki jaankari surakshit hai aur DPDP Adhiniyam 2023 ke tahat surakshit hai."
    }
  };

  // ============================================
  // UTILITY FUNCTIONS
  // ============================================
  function getString(key) {
    return strings[currentLanguage][key] || strings['en'][key];
  }

  function getCurrentTime() {
    const now = new Date();
    return now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  }

  function generateMessageId() {
    return 'msg_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  // ============================================
  // MESSAGE RENDERING
  // ============================================
  function addMessage(text, isUser, options) {
    options = options || {};
    const messageId = generateMessageId();
    const messageDiv = document.createElement('div');
    messageDiv.className = isUser ? 'message message-user' : 'message message-bot';
    messageDiv.id = messageId;
    messageDiv.setAttribute('role', 'listitem');

    const bodyDiv = document.createElement('div');
    bodyDiv.innerHTML = text;
    messageDiv.appendChild(bodyDiv);

    // Add options buttons if provided (built via safe DOM methods,
    // not string concatenation, so labels/values never break markup)
    if (options.buttons && options.buttons.length > 0) {
      const optionsDiv = document.createElement('div');
      optionsDiv.className = 'chat-options';

      options.buttons.forEach(function(btn) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'chat-option-btn';
        button.setAttribute('data-action', btn.action);
        button.setAttribute('data-value', btn.value);
        button.textContent = btn.label;
        optionsDiv.appendChild(button);
      });

      messageDiv.appendChild(optionsDiv);
    }

    const timeDiv = document.createElement('div');
    timeDiv.className = 'message-time';
    timeDiv.textContent = getCurrentTime();
    messageDiv.appendChild(timeDiv);

    chatMessages.appendChild(messageDiv);
    scrollToBottom();

    // Store in history
    chatHistory.push({
      id: messageId,
      text: text,
      isUser: isUser,
      timestamp: new Date().toISOString(),
      language: currentLanguage
    });

    messageCount++;
    return messageId;
  }

  // Delegated click handler for all chat option buttons (language picker,
  // flow options, FAQ shortcuts, etc.) — avoids inline onclick entirely.
  if (chatMessages) {
    chatMessages.addEventListener('click', function(event) {
      const button = event.target.closest('.chat-option-btn');
      if (!button || !chatMessages.contains(button)) return;
      const action = button.getAttribute('data-action');
      const value = button.getAttribute('data-value');
      window.handleOptionClick(action, value);
    });
  }

  function showTypingIndicator() {
    typingIndicator.style.display = 'flex';
    scrollToBottom();
  }

  function hideTypingIndicator() {
    typingIndicator.style.display = 'none';
  }

  function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  // ============================================
  // CHAT TOGGLE
  // ============================================
  window.toggleChat = function() {
    isChatOpen = !isChatOpen;

    if (isChatOpen) {
      chatPanel.classList.add('open');
      chatPanel.setAttribute('aria-hidden', 'false');
      chatBubble.setAttribute('aria-label', getString('close'));

      // Initialize session on first open
      if (!sessionStartTime) {
        sessionStartTime = Date.now();
        initializeChat();
      }

      // Focus input after animation
      setTimeout(function() {
        chatInput.focus();
      }, 400);

      // Fetch CSRF token
      fetchCsrfToken();
    } else {
      chatPanel.classList.remove('open');
      chatPanel.setAttribute('aria-hidden', 'true');
      chatBubble.setAttribute('aria-label', 'Open chat assistant');
    }
  };

  window.openChatWidget = function() {
    if (!isChatOpen) {
      toggleChat();
    }
  };

  // ============================================
  // CHAT INITIALIZATION
  // ============================================
  function initializeChat() {
    chatMessages.innerHTML = '';

    // Show language selection first
    addMessage(getString('chooseLanguage'), false, {
      buttons: [
        { label: 'English', action: 'setLanguage', value: 'en' },
        { label: 'हिंदी', action: 'setLanguage', value: 'hi' }
      ]
    });
  }

  // ============================================
  // LANGUAGE SETTING
  // ============================================
  window.setLanguage = function(lang) {
    currentLanguage = lang;

    // Update UI
    if (langEn && langHi) {
      langEn.classList.toggle('active', lang === 'en');
      langHi.classList.toggle('active', lang === 'hi');
    }

    // Update placeholder
    chatInput.placeholder = getString('placeholder');

    // Store in session
    storeLanguagePreference(lang);

    // Sync the new language preference to the DB-backed session record
    fetchCsrfToken();

    // Clear and restart with welcome message
    chatMessages.innerHTML = '';

    showTypingIndicator();
    setTimeout(function() {
      hideTypingIndicator();
      addMessage(getString('welcome'), false, {
        buttons: [
          { label: getString('roomEnquiry'), action: 'startFlow', value: 'room' },
          { label: getString('banquetEnquiry'), action: 'startFlow', value: 'banquet' },
          { label: getString('restaurantReserve'), action: 'startFlow', value: 'restaurant' },
          { label: getString('faq'), action: 'startFlow', value: 'faq' }
        ]
      });
    }, 800);
  };

  // ============================================
  // OPTION CLICK HANDLER
  // ============================================
  window.handleOptionClick = function(action, value) {
    if (action === 'setLanguage') {
      setLanguage(value);
      return;
    }

    // Dispatch to chatflow.js
    if (window.chatFlow && window.chatFlow.handleOption) {
      window.chatFlow.handleOption(action, value);
    }
  };

  // ============================================
  // MESSAGE SENDING
  // ============================================
  window.sendChatMessage = function() {
    const text = chatInput.value.trim();
    if (!text) return;

    // Honeypot check
    const honeypot = document.getElementById('website');
    if (honeypot && honeypot.value) {
      console.warn('Honeypot triggered - possible bot');
      return;
    }

    // Time trap check (minimum 3 seconds between messages for bots)
    const now = Date.now();
    if (window.lastMessageTime && (now - window.lastMessageTime) < 3000 && messageCount > 2) {
      console.warn('Message rate too fast - possible bot');
    }
    window.lastMessageTime = now;

    // Add user message
    addMessage(text, true);
    chatInput.value = '';

    // Dispatch to chatflow.js for processing
    if (window.chatFlow && window.chatFlow.processMessage) {
      window.chatFlow.processMessage(text);
    }
  };

  window.handleChatKeypress = function(event) {
    if (event.key === 'Enter') {
      sendChatMessage();
    }
  };

  // ============================================
  // CSRF TOKEN MANAGEMENT
  // ============================================
  let csrfToken = null;

  function fetchCsrfToken() {
    fetch('backend/chat_proxy.php?lang=' + encodeURIComponent(currentLanguage), {
      method: 'GET',
      credentials: 'same-origin',
      headers: {
        'X-Requested-With': 'XMLHttpRequest'
      }
    })
    .then(function(response) { return response.json(); })
    .then(function(data) {
      if (data.csrf_token) {
        csrfToken = data.csrf_token;
      }
    })
    .catch(function(error) {
      console.warn('CSRF token fetch failed:', error);
    });
  }

  window.getCsrfToken = function() {
    return csrfToken;
  };

  // ============================================
  // SESSION STORAGE
  // ============================================
  function storeLanguagePreference(lang) {
    try {
      sessionStorage.setItem('gc_language', lang);
    } catch (e) {
      // Session storage not available
    }
  }

  function loadLanguagePreference() {
    try {
      return sessionStorage.getItem('gc_language');
    } catch (e) {
      return null;
    }
  }

  // ============================================
  // LEAD SUBMISSION
  // ============================================
  window.submitLead = function(leadData) {
    return new Promise(function(resolve, reject) {
      // DEMO MODE: no backend on GitHub Pages, skip straight to WhatsApp
      if (window.DEMO_MODE) {
        const msg = encodeURIComponent(JSON.stringify(leadData));
        window.open('https://wa.me/919876543210?text=' + msg, '_blank');
        resolve({ success: true, demo: true });
        return;
      }

      // Add honeypot check
      const honeypot = document.getElementById('website');
      if (honeypot && honeypot.value) {
        reject(new Error('Honeypot triggered'));
        return;
      }

      // Add time trap check
      if (sessionStartTime && (Date.now() - sessionStartTime) < 5000) {
        console.warn('Form submitted too quickly - possible bot');
      }

      // Get Turnstile token if available
      const turnstileToken = window.turnstileToken || '';

      const payload = Object.assign({}, leadData, {
        language: currentLanguage,
        csrf_token: csrfToken,
        turnstile_token: turnstileToken,
        honeypot: honeypot ? honeypot.value : '',
        session_time: Date.now() - (sessionStartTime || Date.now()),
        message_count: messageCount
      });

      fetch('backend/save_lead.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken || '',
          'X-Requested-With': 'XMLHttpRequest'
        },
        credentials: 'same-origin',
        body: JSON.stringify(payload)
      })
      .then(function(response) {
        if (!response.ok) {
          throw new Error('Network response was not ok');
        }
        return response.json();
      })
      .then(function(data) {
        if (data.success) {
          // Trigger wa.me redirect
          if (data.wa_url) {
            window.open(data.wa_url, '_blank');
          }
          resolve(data);
        } else {
          reject(new Error(data.error || 'Submission failed'));
        }
      })
      .catch(function(error) {
        console.error('Lead submission error:', error);
        reject(error);
      });
    });
  };

  // ============================================
  // INITIALIZATION
  // ============================================
  function init() {
    // Load saved language preference
    const savedLang = loadLanguagePreference();
    if (savedLang) {
      currentLanguage = savedLang;
      if (langEn && langHi) {
        langEn.classList.toggle('active', savedLang === 'en');
        langHi.classList.toggle('active', savedLang === 'hi');
      }
    }

    // Set initial placeholder
    if (chatInput) {
      chatInput.placeholder = getString('placeholder');
    }

    // Focus trap for chat panel
    if (chatPanel) {
      chatPanel.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && isChatOpen) {
          toggleChat();
        }
      });
    }
  }

  // Run initialization when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Expose API for chatflow.js
  window.widgetAPI = {
    addMessage: addMessage,
    showTyping: showTypingIndicator,
    hideTyping: hideTypingIndicator,
    getLanguage: function() { return currentLanguage; },
    getString: getString,
    getCurrentTime: getCurrentTime
  };

})();
