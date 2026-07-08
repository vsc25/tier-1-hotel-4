/* ============================================
   CROSSCLOUDA T1 - HOTEL VERTICAL
   AI Chat Flow Decision Tree (chatflow.js)
   Room Enquiry, Banquet Enquiry, Restaurant, FAQ
   Rule-based, zero LLM API cost
   ============================================ */

(function() {
  'use strict';

  // ============================================
  // LOAD FAQs FROM DATABASE
  // Replaces the hardcoded fallback above with the
  // live faqs table content, so answers can be
  // updated in the DB without a code deploy. Silently
  // keeps the fallback if the request fails.
  // ============================================
  function loadFaqsFromDb() {
    fetch('backend/get_faqs.php', {
      method: 'GET',
      credentials: 'same-origin',
      headers: { 'X-Requested-With': 'XMLHttpRequest' }
    })
      .then(function(response) {
        if (!response.ok) throw new Error('get_faqs.php returned ' + response.status);
        return response.json();
      })
      .then(function(data) {
        if (data && data.success && data.faqs && Object.keys(data.faqs).length > 0) {
          faqs = data.faqs;
        }
      })
      .catch(function(error) {
        console.warn('Live FAQ load failed, using built-in fallback:', error);
      });
  }

  loadFaqsFromDb();

  // ============================================
  // STATE MACHINE
  // ============================================
  let currentFlow = null;
  let currentStep = 0;
  let leadData = {};
  let flowStartTime = null;

  // ============================================
  // FLOW DEFINITIONS - HOTEL VERTICAL
  // ============================================
  const flows = {
    // Room Enquiry Flow
    room: {
      name: 'room_enquiry',
      steps: [
        { field: 'check_in', question: { en: 'When would you like to check in? (Please enter date in DD/MM/YYYY format)', hi: 'Aap kab check-in karna chahenge? (Kripya DD/MM/YYYY format mein date darj karein)' }, validate: 'date' },
        { field: 'check_out', question: { en: 'When would you like to check out? (DD/MM/YYYY)', hi: 'Aap kab check-out karna chahenge? (DD/MM/YYYY)' }, validate: 'date' },
        { field: 'room_type', question: { en: 'Which room type do you prefer?', hi: 'Aap kaunsa kamra pasand karenge?' }, options: [
          { en: 'Standard Room', hi: 'Standard Kamra', value: 'standard' },
          { en: 'Deluxe Room', hi: 'Deluxe Kamra', value: 'deluxe' },
          { en: 'Presidential Suite', hi: 'Presidential Suite', value: 'suite' }
        ]},
        { field: 'adults', question: { en: 'How many adults will be staying?', hi: 'Kitne vayask rahne wale hain?' }, validate: 'number' },
        { field: 'children', question: { en: 'How many children? (0 if none)', hi: 'Kitne bachche? (Agar koi nahi to 0)' }, validate: 'number' },
        { field: 'budget', question: { en: 'What is your budget per night? (in INR)', hi: 'Aapka prati raat budget kya hai? (INR mein)' }, validate: 'number' },
        { field: 'name', question: { en: 'May I have your full name?', hi: 'Kripya apna pura naam batayein?' }, validate: 'name' },
        { field: 'whatsapp', question: { en: 'Please share your WhatsApp number for confirmation.', hi: 'Kripya apna WhatsApp number share karein confirmation ke liye.' }, validate: 'phone' }
      ]
    },

    // Banquet Enquiry Flow
    banquet: {
      name: 'banquet_enquiry',
      steps: [
        { field: 'event_type', question: { en: 'What type of event are you planning?', hi: 'Aap kis prakaar ka event plan kar rahe hain?' }, options: [
          { en: 'Wedding', hi: 'Shaadi', value: 'wedding' },
          { en: 'Corporate Event', hi: 'Corporate Event', value: 'corporate' },
          { en: 'Birthday Party', hi: 'Janamdin Party', value: 'birthday' },
          { en: 'Other', hi: 'Anya', value: 'other' }
        ]},
        { field: 'event_date', question: { en: 'What date are you considering? (DD/MM/YYYY)', hi: 'Aap kaunsi date soch rahe hain? (DD/MM/YYYY)' }, validate: 'date' },
        { field: 'guests', question: { en: 'How many guests are you expecting?', hi: 'Aap kitne mehmaan ki umeed kar rahe hain?' }, validate: 'number' },
        { field: 'food_pref', question: { en: 'Food preference?', hi: 'Bhojan pasand?' }, options: [
          { en: 'Vegetarian', hi: 'Shakahari', value: 'veg' },
          { en: 'Non-Vegetarian', hi: 'Mansahari', value: 'nonveg' },
          { en: 'Both', hi: 'Dono', value: 'both' }
        ]},
        { field: 'per_plate', question: { en: 'What is your per-plate budget? (in INR)', hi: 'Aapka prati plate budget kya hai? (INR mein)' }, validate: 'number' },
        { field: 'name', question: { en: 'May I have your full name?', hi: 'Kripya apna pura naam batayein?' }, validate: 'name' },
        { field: 'whatsapp', question: { en: 'Please share your WhatsApp number.', hi: 'Kripya apna WhatsApp number batayein.' }, validate: 'phone' }
      ]
    },

    // Restaurant Reservation Flow
    restaurant: {
      name: 'restaurant_lead',
      steps: [
        { field: 'res_date', question: { en: 'For which date would you like to reserve? (DD/MM/YYYY)', hi: 'Aap kab ke liye reserve karna chahenge? (DD/MM/YYYY)' }, validate: 'date' },
        { field: 'time_slot', question: { en: 'Preferred time slot?', hi: 'Pasandeeda samay slot?' }, options: [
          { en: 'Breakfast (7-10 AM)', hi: 'Nashta (7-10 AM)', value: 'breakfast' },
          { en: 'Lunch (12-3 PM)', hi: 'Dopahar ka Bhojan (12-3 PM)', value: 'lunch' },
          { en: 'Dinner (7-11 PM)', hi: 'Raat ka Bhojan (7-11 PM)', value: 'dinner' }
        ]},
        { field: 'covers', question: { en: 'How many people?', hi: 'Kitne log?' }, validate: 'number' },
        { field: 'occasion', question: { en: 'Is this for a special occasion?', hi: 'Kya yeh khaas avasar ke liye hai?' }, options: [
          { en: 'Regular Dining', hi: 'Saamaanya Bhojan', value: 'regular' },
          { en: 'Birthday', hi: 'Janamdin', value: 'birthday' },
          { en: 'Anniversary', hi: 'Saalgirah', value: 'anniversary' },
          { en: 'Business Meeting', hi: 'Vyavasaayik Baithak', value: 'business' },
          { en: 'Other', hi: 'Anya', value: 'other' }
        ]},
        { field: 'name', question: { en: 'May I have your name?', hi: 'Kripya apna naam batayein?' }, validate: 'name' },
        { field: 'phone', question: { en: 'Please share your phone number.', hi: 'Kripya apna phone number batayein.' }, validate: 'phone' }
      ]
    }
  };

  // ============================================
  // FAQ DATABASE - HOTEL VERTICAL
  // This hardcoded copy is a FALLBACK ONLY, used if
  // the live fetch from backend/get_faqs.php (the
  // `faqs` DB table) fails - e.g. DB down, or the
  // site is opened as static files without the PHP
  // backend. Whenever the fetch succeeds, `faqs` is
  // replaced with the DB's copy so the database is
  // the single source of truth.
  // ============================================
  let faqs = {
    room: [
      { 
        keywords: ['check in', 'check-in', 'checkin', 'check out', 'checkout', 'check-out', 'timing', 'time'],
        en: 'Check-in time is 12:00 PM and check-out is 11:00 AM. Early check-in and late check-out are available upon request.',
        hi: 'Check-in samay 12:00 PM hai aur check-out 11:00 AM hai. Anurodh par jaldi check-in aur der check-out uplabdh hai.'
      },
      { 
        keywords: ['wifi', 'internet', 'network'],
        en: 'Yes, we offer complimentary high-speed WiFi throughout the property.',
        hi: 'Haan, hum poore property mein muft high-speed WiFi pradaan karte hain.'
      },
      { 
        keywords: ['parking', 'car', 'vehicle'],
        en: 'We offer complimentary valet parking for all our guests.',
        hi: 'Hum sabhi mehmaanon ke liye muft valet parking pradaan karte hain.'
      },
      { 
        keywords: ['breakfast', 'food', 'meal', 'included'],
        en: 'Complimentary breakfast is included with all room bookings. It is served from 7:00 AM to 10:30 AM at The Grand Table.',
        hi: 'Sabhi kamra booking ke saath muft nashta shaamil hai. Yah The Grand Table mein 7:00 AM se 10:30 AM tak serve kiya jaata hai.'
      },
      { 
        keywords: ['pet', 'dog', 'cat', 'animal'],
        en: 'We are pet-friendly! Please inform us in advance if you are bringing a pet. Additional charges may apply.',
        hi: 'Hum pet-friendly hain! Kripya pehle se jaankari dein agar aap pet laa rahe hain. Additional shulk lag sakta hai.'
      },
      { 
        keywords: ['cancel', 'refund', 'policy'],
        en: 'Free cancellation up to 24 hours before check-in. Cancellations within 24 hours may incur a one-night charge.',
        hi: 'Check-in se 24 ghante pehle tak muft cancellation. 24 ghante ke andar cancellation par ek raat ka shulk lag sakta hai.'
      },
      { 
        keywords: ['payment', 'upi', 'card', 'cash'],
        en: 'We accept all major credit/debit cards, UPI, and cash payments.',
        hi: 'Hum sabhi pramukh credit/debit cards, UPI, aur cash bhugtan sweekar karte hain.'
      }
    ],
    banquet: [
      { 
        keywords: ['capacity', 'guest', 'people', 'how many'],
        en: 'Our Grand Ballroom can accommodate up to 500 guests. We also have smaller halls for 50-150 guests.',
        hi: 'Hamara Grand Ballroom 500 mehmaanon ko sama sakta hai. Humare paas 50-150 mehmaanon ke liye chote hall bhi hain.'
      },
      { 
        keywords: ['catering', 'food', 'menu', 'cuisine'],
        en: 'We offer multi-cuisine catering with customizable menus. Our chefs can prepare Indian, Chinese, Continental, and more.',
        hi: 'Hum customizable menu ke saath multi-cuisine catering pradaan karte hain. Hamare chefs Indian, Chinese, Continental aur aur bhi bana sakte hain.'
      },
      { 
        keywords: ['decor', 'decoration', 'theme'],
        en: 'We provide in-house decoration services. Custom themes and setups are available at additional cost.',
        hi: 'Hum in-house decoration sevaayein pradaan karte hain. Custom themes aur setups additional laagat par uplabdh hain.'
      }
    ],
    restaurant: [
      { 
        keywords: ['timing', 'time', 'open', 'close'],
        en: 'The Grand Table is open from 7:00 AM to 11:00 PM daily. Room service is available 24/7.',
        hi: 'The Grand Table rojana 7:00 AM se 11:00 PM tak khula rahta hai. Room service 24/7 uplabdh hai.'
      },
      { 
        keywords: ['cuisine', 'food', 'menu', 'serve'],
        en: 'We serve Indian, Chinese, Continental, and Mughlai cuisines. We also have special dietary options available.',
        hi: 'Hum Indian, Chinese, Continental, aur Mughlai cuisines serve karte hain. Hamare paas vishesh dietary options bhi hain.'
      },
      { 
        keywords: ['reservation', 'book table', 'table booking'],
        en: 'You can reserve a table through this chat, by calling us, or by visiting in person. We recommend booking at least 2 hours in advance.',
        hi: 'Aap is chat ke madhyam se, humein call karke, ya vyakti roop se aakar table reserve kar sakte hain. Hum kam se kam 2 ghante pehle booking ki salah dete hain.'
      }
    ],
    general: [
      { 
        keywords: ['location', 'address', 'where', 'reach'],
        en: 'We are located at 123 Hotel Road, City Center. Landmark: Next to Central Mall. We are 5 km from the railway station and 12 km from the airport.',
        hi: 'Hum 123 Hotel Road, City Center mein sthit hain. Landmark: Central Mall ke paas. Hum railway station se 5 km aur airport se 12 km door hain.'
      },
      { 
        keywords: ['airport', 'pickup', 'drop', 'transfer'],
        en: 'Airport transfers are available on request. Please contact us 24 hours in advance to arrange.',
        hi: 'Airport transfers anurodh par uplabdh hain. Kripya vyavastha karne ke liye 24 ghante pehle sampark karein.'
      },
      { 
        keywords: ['pool', 'swimming', 'gym', 'fitness'],
        en: 'Yes, we have a rooftop swimming pool and a fully-equipped fitness center. Both are complimentary for guests.',
        hi: 'Haan, hamare paas ek rooftop swimming pool aur ek poortah se equipped fitness center hai. Dono mehmaanon ke liye muft hain.'
      },
      { 
        keywords: ['spa', 'massage', 'wellness'],
        en: 'Our wellness spa offers a range of treatments including massages, facials, and aromatherapy. Advance booking recommended.',
        hi: 'Hamara wellness spa massages, facials, aur aromatherapy sahit kai prakaar ke treatments pradaan karta hai. Advance booking salah di jaati hai.'
      }
    ]
  };

  // ============================================
  // VALIDATION FUNCTIONS
  // ============================================
  const validators = {
    date: function(input) {
      const regex = /^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/;
      return regex.test(input.trim());
    },
    number: function(input) {
      const num = parseInt(input.trim(), 10);
      return !isNaN(num) && num >= 0 && num <= 9999;
    },
    name: function(input) {
      return input.trim().length >= 2 && input.trim().length <= 100;
    },
    phone: function(input) {
      const cleaned = input.replace(/\D/g, '');
      return cleaned.length >= 10 && cleaned.length <= 15;
    },
    email: function(input) {
      const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return regex.test(input.trim());
    }
  };

  // ============================================
  // FLOW MANAGEMENT
  // ============================================
  function startFlow(flowName) {
    currentFlow = flowName;
    currentStep = 0;
    leadData = { enquiry_type: flowName, source: 'chat_widget' };
    flowStartTime = Date.now();

    askCurrentQuestion();
  }

  function askCurrentQuestion() {
    if (!currentFlow || !flows[currentFlow]) return;

    const flow = flows[currentFlow];
    if (currentStep >= flow.steps.length) {
      completeFlow();
      return;
    }

    const step = flow.steps[currentStep];
    const lang = window.widgetAPI ? window.widgetAPI.getLanguage() : 'en';
    const question = step.question[lang] || step.question.en;

    // Show typing indicator
    window.widgetAPI.showTyping();

    setTimeout(function() {
      window.widgetAPI.hideTyping();

      if (step.options) {
        const buttons = step.options.map(function(opt) {
          return {
            label: opt[lang] || opt.en,
            action: 'flowOption',
            value: opt.value
          };
        });
        window.widgetAPI.addMessage(question, false, { buttons: buttons });
      } else {
        window.widgetAPI.addMessage(question, false);
      }
    }, 600);
  }

  function handleFlowOption(value) {
    if (!currentFlow) return;

    const flow = flows[currentFlow];
    const step = flow.steps[currentStep];

    // Store the value
    leadData[step.field] = value;

    // Show user selection
    const lang = window.widgetAPI ? window.widgetAPI.getLanguage() : 'en';
    const selectedOption = step.options.find(function(opt) { return opt.value === value; });
    const displayValue = selectedOption ? (selectedOption[lang] || selectedOption.en) : value;
    window.widgetAPI.addMessage(displayValue, true);

    // Move to next step
    currentStep++;
    askCurrentQuestion();
  }

  function handleTextInput(text) {
    if (!currentFlow) return false;

    const flow = flows[currentFlow];
    const step = flow.steps[currentStep];

    // Validate input
    if (step.validate && validators[step.validate]) {
      if (!validators[step.validate](text)) {
        const lang = window.widgetAPI ? window.widgetAPI.getLanguage() : 'en';
        const errorMsg = lang === 'hi' 
          ? 'Kripya ek maanya uttar darj karein.' 
          : 'Please enter a valid response.';
        window.widgetAPI.addMessage(errorMsg, false);
        return true;
      }
    }

    // Store the value
    leadData[step.field] = text.trim();

    // Move to next step
    currentStep++;
    askCurrentQuestion();
    return true;
  }

  function completeFlow() {
    const lang = window.widgetAPI ? window.widgetAPI.getLanguage() : 'en';

    window.widgetAPI.showTyping();

    setTimeout(function() {
      window.widgetAPI.hideTyping();

      // Submit lead
      if (window.submitLead) {
        window.submitLead(leadData)
          .then(function(data) {
            const thankYou = lang === 'hi' 
              ? 'Dhanyavaad! Hum aapko jald hi WhatsApp par sampark karenge.' 
              : 'Thank you! We will contact you on WhatsApp shortly.';
            window.widgetAPI.addMessage(thankYou, false);

            // Reset flow
            currentFlow = null;
            currentStep = 0;
            leadData = {};
          })
          .catch(function(error) {
            const errorMsg = lang === 'hi' 
              ? 'Kshama karein, kuchh galat ho gaya. Kripya dobara prayaas karein.' 
              : 'Sorry, something went wrong. Please try again.';
            window.widgetAPI.addMessage(errorMsg, false);
          });
      }
    }, 1000);
  }

  // ============================================
  // FAQ HANDLER
  // ============================================
  function handleFAQ(text) {
    const lang = window.widgetAPI ? window.widgetAPI.getLanguage() : 'en';
    const lowerText = text.toLowerCase();

    // Search all FAQ categories
    let bestMatch = null;
    let bestScore = 0;

    Object.keys(faqs).forEach(function(category) {
      faqs[category].forEach(function(faq) {
        let score = 0;
        faq.keywords.forEach(function(keyword) {
          if (lowerText.includes(keyword.toLowerCase())) {
            score++;
          }
        });
        if (score > bestScore) {
          bestScore = score;
          bestMatch = faq;
        }
      });
    });

    if (bestMatch && bestScore > 0) {
      window.widgetAPI.showTyping();
      setTimeout(function() {
        window.widgetAPI.hideTyping();
        window.widgetAPI.addMessage(bestMatch[lang] || bestMatch.en, false, {
          buttons: [
            { label: lang === 'hi' ? 'Aur Prashn' : 'More Questions', action: 'startFlow', value: 'faq' },
            { label: lang === 'hi' ? 'Kamra Poochtaach' : 'Room Enquiry', action: 'startFlow', value: 'room' },
            { label: lang === 'hi' ? 'Table Reserve Karein' : 'Reserve Table', action: 'startFlow', value: 'restaurant' }
          ]
        });
      }, 800);
      return true;
    }

    return false;
  }

  // ============================================
  // PUBLIC API
  // ============================================
  window.chatFlow = {
    handleOption: function(action, value) {
      if (action === 'startFlow') {
        startFlow(value);
      } else if (action === 'flowOption') {
        handleFlowOption(value);
      }
    },

    processMessage: function(text) {
      // If we're in a flow, handle as flow input
      if (currentFlow) {
        // Check if it's an option selection
        const flow = flows[currentFlow];
        const step = flow.steps[currentStep];
        if (step && step.options) {
          // Try to match text to an option
          const lang = window.widgetAPI ? window.widgetAPI.getLanguage() : 'en';
          const matchedOption = step.options.find(function(opt) {
            return opt[lang].toLowerCase() === text.toLowerCase() || 
                   opt.en.toLowerCase() === text.toLowerCase() ||
                   opt.value.toLowerCase() === text.toLowerCase();
          });
          if (matchedOption) {
            handleFlowOption(matchedOption.value);
            return;
          }
        }

        handleTextInput(text);
        return;
      }

      // Try FAQ matching
      if (handleFAQ(text)) {
        return;
      }

      // Default response
      const lang = window.widgetAPI ? window.widgetAPI.getLanguage() : 'en';
      window.widgetAPI.showTyping();
      setTimeout(function() {
        window.widgetAPI.hideTyping();
        const defaultResponse = lang === 'hi' 
          ? 'Main aapki madad ke liye yahan hoon! Kripya neeche diye gaye vikalpon mein se chunein:' 
          : 'I am here to help! Please choose from the options below:';
        window.widgetAPI.addMessage(defaultResponse, false, {
          buttons: [
            { label: lang === 'hi' ? 'Kamra Poochtaach' : 'Room Enquiry', action: 'startFlow', value: 'room' },
            { label: lang === 'hi' ? 'Bojh Poochtaach' : 'Banquet Enquiry', action: 'startFlow', value: 'banquet' },
            { label: lang === 'hi' ? 'Table Reserve Karein' : 'Reserve Table', action: 'startFlow', value: 'restaurant' },
            { label: lang === 'hi' ? 'Amoolya Prashn' : 'FAQs', action: 'startFlow', value: 'faq' }
          ]
        });
      }, 600);
    }
  };

})();
