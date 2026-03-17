// Game State
let gameState = {
    restaurant: null,
    level: 1,
    score: 0,
    servedCount: 0,
    missionTarget: 5,
    queue: [],
    activeCustomer: null,
    isGameActive: false,
    ttsPlaying: false,
    patience: 100,
    recognition: null,
    levelCoins: 0,
    lastOrderFood: null
};

let totalCoins = parseInt(localStorage.getItem('voiceFeastCoins') || '0');
let patienceUpgradeLevel = parseInt(localStorage.getItem('voiceFeastPatienceUpgrade') || '0');
let hasGoldenCounter = localStorage.getItem('voiceFeastGoldenCounter') === 'true';
let hasMagicUniform = localStorage.getItem('voiceFeastMagicUniform') === 'true';

const sentenceHints = [
    "I'd like to have _____, please.",
    "Can I get _____?",
    "I'll go with _____.",
    "Could I order _____?",
    "I'll have _____, thanks.",
    "Give me _____, please.",
    "I'd like to order _____.",
    "May I have _____?",
    "Just _____ for me, thanks.",
    "Can I start with _____?"
];

// DOM Elements
const screens = {
    micRequest: document.getElementById('mic-request-screen'),
    start: document.getElementById('start-screen'),
    levelSelect: document.getElementById('level-select-screen'),
    game: document.getElementById('game-screen')
};

const ui = {
    restaurantSelection: document.getElementById('restaurant-selection'),
    level: document.getElementById('level-display'),
    score: document.getElementById('score-display'),
    coinsDisplay: document.getElementById('coins-display'),
    missionTarget: document.getElementById('mission-target'),
    servedCount: document.getElementById('served-count'),
    queue: document.getElementById('customer-queue'),
    activeCustomerArea: document.getElementById('active-customer-area'),
    foodOnCounter: document.getElementById('food-on-counter'),
    restaurantView: document.getElementById('restaurant-view'),
    speechFeedback: document.getElementById('speech-feedback'),
    micStatus: document.getElementById('mic-status'),
    modal: document.getElementById('modal-overlay'),
    modalTitle: document.getElementById('modal-title'),
    modalMessage: document.getElementById('modal-message'),
    modalBtn: document.getElementById('modal-action-btn'),
    modalMapBtn: document.getElementById('modal-map-btn'),
    countdownOverlay: document.getElementById('countdown-overlay'),
    countdownNumber: document.getElementById('countdown-number')
};

const mapBGM = new Audio('./Background%20music.mp3');
mapBGM.loop = true;
mapBGM.volume = 0.2; // Lowered volume

function tryPlayBGM() {
    if (!gameState.isGameActive) {
        mapBGM.play().catch(e => console.log('BGM autoplay prevented, waiting for user interaction.'));
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    // Try to play BGM immediately (may be blocked by browser)
    tryPlayBGM();
    
    // Fallback: start BGM on any first interaction with the page
    document.body.addEventListener('click', tryPlayBGM, { once: true });

    initStartScreen();
    
    // Instruction Modal Setup
    const instructionsBtn = document.getElementById('instructions-btn');
    const instructionsOverlay = document.getElementById('instructions-overlay');
    const closeInstructionsBtn = document.getElementById('close-instructions-btn');
    const gotItBtn = document.getElementById('got-it-btn');

    if (instructionsBtn && instructionsOverlay) {
        instructionsBtn.addEventListener('click', () => {
            instructionsOverlay.classList.remove('hidden');
        });
        const closeInstructions = () => {
            instructionsOverlay.classList.add('hidden');
        };
        closeInstructionsBtn.addEventListener('click', closeInstructions);
        gotItBtn.addEventListener('click', closeInstructions);
    }
    
    // Shop Modal Setup
    const shopBtn = document.getElementById('shop-btn');
    const shopOverlay = document.getElementById('shop-overlay');
    const closeShopBtn = document.getElementById('close-shop-btn');
    const leaveShopBtn = document.getElementById('leave-shop-btn');
    const buyPatienceBtn = document.getElementById('buy-patience-btn');
    const buyGoldenBtn = document.getElementById('buy-golden-btn');
    const buyUniformBtn = document.getElementById('buy-uniform-btn');

    function applyCosmetics() {
        // Golden Counter
        const counterArea = document.getElementById('counter-area');
        if (counterArea && hasGoldenCounter) {
            counterArea.style.borderTop = '10px solid #f1c40f'; // Gold border
            counterArea.style.backgroundColor = '#fdf8e3'; // Light gold background
        }
        
        // Magic Uniform (Hue rotate on start screen and any cook image)
        const cookImgs = document.querySelectorAll('img[src="cook.png"]');
        if (hasMagicUniform) {
            cookImgs.forEach(img => {
                img.style.filter = 'hue-rotate(270deg) drop-shadow(0 0 10px rgba(255,105,180,0.5))'; // Purple/Pink magical uniform
            });
        }
    }

    function updateShopUI() {
        if (!shopOverlay) return;
        document.getElementById('shop-coins-display').textContent = totalCoins;
        document.getElementById('patience-level-display').textContent = patienceUpgradeLevel;
        const patienceCost = 50 * (patienceUpgradeLevel + 1);
        document.getElementById('patience-cost-display').textContent = patienceCost;
        
        // Update Golden Counter Button
        if (hasGoldenCounter) {
            document.getElementById('golden-btn-text').textContent = 'Equipped';
            document.getElementById('golden-counter-status').textContent = 'Unlocked';
            document.getElementById('golden-counter-status').style.color = '#27ae60';
            buyGoldenBtn.disabled = true;
            buyGoldenBtn.style.background = '#bdc3c7';
            buyGoldenBtn.style.boxShadow = 'none';
        } else {
            buyGoldenBtn.disabled = false;
        }

        // Update Uniform Button
        if (hasMagicUniform) {
            document.getElementById('uniform-btn-text').textContent = 'Equipped';
            document.getElementById('chef-uniform-status').textContent = 'Unlocked';
            document.getElementById('chef-uniform-status').style.color = '#27ae60';
            buyUniformBtn.disabled = true;
            buyUniformBtn.style.background = '#bdc3c7';
            buyUniformBtn.style.boxShadow = 'none';
        } else {
            buyUniformBtn.disabled = false;
        }
    }

    if (shopBtn && shopOverlay) {
        shopBtn.addEventListener('click', () => {
            updateShopUI();
            shopOverlay.classList.remove('hidden');
        });
        const closeShop = () => shopOverlay.classList.add('hidden');
        closeShopBtn.addEventListener('click', closeShop);
        leaveShopBtn.addEventListener('click', closeShop);
        
        buyPatienceBtn.addEventListener('click', () => {
            const cost = 50 * (patienceUpgradeLevel + 1);
            if (totalCoins >= cost) {
                totalCoins -= cost;
                patienceUpgradeLevel++;
                localStorage.setItem('voiceFeastCoins', totalCoins);
                localStorage.setItem('voiceFeastPatienceUpgrade', patienceUpgradeLevel);
                updateShopUI();
                updateStartScreenCoins();
            } else {
                alert("Not enough coins!");
            }
        });

        buyGoldenBtn.addEventListener('click', () => {
            if (totalCoins >= 200 && !hasGoldenCounter) {
                totalCoins -= 200;
                hasGoldenCounter = true;
                localStorage.setItem('voiceFeastCoins', totalCoins);
                localStorage.setItem('voiceFeastGoldenCounter', 'true');
                applyCosmetics();
                updateShopUI();
                updateStartScreenCoins();
            } else if (totalCoins < 200) {
                alert("Not enough coins to unlock Golden Counter!");
            }
        });

        buyUniformBtn.addEventListener('click', () => {
            if (totalCoins >= 150 && !hasMagicUniform) {
                totalCoins -= 150;
                hasMagicUniform = true;
                localStorage.setItem('voiceFeastCoins', totalCoins);
                localStorage.setItem('voiceFeastMagicUniform', 'true');
                applyCosmetics();
                updateShopUI();
                updateStartScreenCoins();
            } else if (totalCoins < 150) {
                alert("Not enough coins to unlock Magic Uniform!");
            }
        });

        function updateStartScreenCoins() {
            const startScreenCoins = document.getElementById('start-screen-coins');
            if (startScreenCoins) {
                startScreenCoins.textContent = '🪙: ' + totalCoins;
            }
        }
    }

    // Apply any loaded cosmetics right away
    applyCosmetics();

    // Pre-load voices for text-to-speech
    if ('speechSynthesis' in window) {
        window.speechSynthesis.onvoiceschanged = () => {
            window.speechSynthesis.getVoices();
        };
    }
    
    // Setup Mic Request buttons
    document.getElementById('allow-mic-btn').addEventListener('click', handleMicPermission);
    document.getElementById('skip-mic-btn').addEventListener('click', skipMicPermission);

    // Treat Button Setup
    const treatBtn = document.getElementById('treat-btn');
    if (treatBtn) {
        treatBtn.addEventListener('click', () => {
            if (!gameState.isGameActive || !gameState.activeCustomer || gameState.activeCustomer.isCompleted) return;
            
            if (totalCoins >= 10) {
                // Deduct coins ONLY from total bank
                totalCoins -= 10;
                localStorage.setItem('voiceFeastCoins', totalCoins);
                
                updateHeader();
                
                // Restore patience fully
                gameState.patience = 100;
                updatePatienceBar();
                
                // Button visual feedback
                treatBtn.style.transform = 'scale(0.9)';
                setTimeout(() => { treatBtn.style.transform = 'scale(1)'; }, 100);
                
                // Little effect over the customer area
                const diningArea = document.getElementById('dining-area');
                if (diningArea) {
                    const flyingText = document.createElement('div');
                    flyingText.textContent = '💖 Patience Restored!';
                    flyingText.style.position = 'absolute';
                    flyingText.style.color = '#ff6b6b';
                    flyingText.style.fontWeight = 'bold';
                    flyingText.style.fontSize = '1.5em';
                    flyingText.style.textShadow = '1px 1px 0px white';
                    flyingText.style.animation = 'floatUp 1s ease-out forwards';
                    flyingText.style.zIndex = '100';
                    diningArea.appendChild(flyingText);
                    setTimeout(() => { flyingText.remove(); }, 1000);
                }

            } else {
                alert("Not enough coins to give a treat! (Requires 10 🪙)");
            }
        });
    }

    document.getElementById('quit-btn').addEventListener('click', () => location.reload());
    ui.modalBtn.addEventListener('click', handleModalAction);
    ui.modalMapBtn.addEventListener('click', () => location.reload());

    // Manual Input Handler
    const manualInput = document.getElementById('manual-input');
    if (manualInput) {
        manualInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const cmd = manualInput.value.trim().toLowerCase();
                if (cmd) {
                    processVoiceCommand(cmd);
                    manualInput.value = '';
                    ui.speechFeedback.textContent = `Typed: "${cmd}"`;
                    ui.speechFeedback.style.color = "#2c3e50";
                }
            }
        });
    }

    // File Protocol Warning
    if (location.protocol === 'file:') {
        const warning = document.createElement('div');
        warning.style.cssText = "position: fixed; top: 0; left: 0; width: 100%; background: #fffae6; color: #856404; padding: 12px; text-align: center; z-index: 1000; border-bottom: 1px solid #ffeeba; font-family: sans-serif;";
        warning.innerHTML = "⚠️ <strong>Microphone Warning:</strong> Browsers block microphone access for local files. Please run this project using a local server (e.g., Live Server extension).";
        document.body.prepend(warning);
    }

    // Auto-skip mic screen if already granted previously
    if (localStorage.getItem('micGranted') === 'true') {
        setupSpeechRecognition();
        showStartScreen();
    }
});

function showRandomHint() {
    if (!ui.speechFeedback) return;
    const hint = sentenceHints[Math.floor(Math.random() * sentenceHints.length)];
    ui.speechFeedback.textContent = `Try saying: "${hint}"`;
    ui.speechFeedback.style.color = "#666";
}

function handleMicPermission() {
    navigator.mediaDevices.getUserMedia({ audio: true })
        .then(stream => {
            // Permission granted, release the stream immediately since SpeechRecognition will request it
            stream.getTracks().forEach(track => track.stop());
            
            // Remember permission for future reloads
            localStorage.setItem('micGranted', 'true');
            
            // Proceed to game menu
            setupSpeechRecognition();
            showStartScreen();
        })
        .catch(err => {
            document.getElementById('mic-error-msg').textContent = "Microphone access denied. Please click 'Play with Keyboard Only'.";
            console.error(err);
        });
}

function skipMicPermission() {
    // Skip mic setup and proceed to menu
    ui.speechFeedback.textContent = "Mic disabled. Please use the text box to type orders.";
    showStartScreen();
}

function showStartScreen() {
    screens.micRequest.classList.add('hidden');
    screens.levelSelect.classList.add('hidden');
    screens.start.classList.remove('hidden');
    
    // Update main menu coin display
    let menuCoinsDisplay = document.getElementById('start-screen-coins');
    if (menuCoinsDisplay) {
        menuCoinsDisplay.textContent = `🪙: ${totalCoins}`;
    }
    
    tryPlayBGM();
}

function showLevelSelectScreen(restaurant) {
    gameState.restaurant = restaurant; // Save selected restaurant locally first
    
    // Check saved progress
    let savedProgress = JSON.parse(localStorage.getItem('voiceChefProgress') || '{}');
    let maxUnlockedLevel = savedProgress[restaurant.id] || 1;
    
    screens.start.classList.add('hidden');
    screens.levelSelect.classList.remove('hidden');
    tryPlayBGM();
    
    document.getElementById('level-select-title').textContent = `${restaurant.country} - Select Level`;
    const levelGrid = document.getElementById('level-grid');
    levelGrid.innerHTML = '';
    
    for (let i = 1; i <= 20; i++) {
        const btn = document.createElement('button');
        btn.textContent = `Level ${i}`;
        // DO NOT use restaurant-btn class here since it makes them absolute positioned pins!
        btn.classList.add('level-btn');
        btn.style.width = '100%';
        btn.style.padding = '15px 5px';
        btn.style.margin = '0';
        btn.style.fontSize = '1em';
        btn.style.borderRadius = '8px';
        btn.style.border = 'none';
        btn.style.fontWeight = 'bold';
        btn.style.cursor = 'pointer';
        
        if (i <= maxUnlockedLevel) {
            btn.style.background = 'var(--primary-color)';
            btn.style.color = 'white';
            btn.onclick = () => startGame(restaurant, i);
        } else {
            btn.style.background = '#bdc3c7'; // Grey out locked levels
            btn.style.color = '#7f8c8d';
            btn.style.cursor = 'not-allowed';
            btn.onclick = () => alert("Level locked! Complete previous levels to unlock.");
        }
        levelGrid.appendChild(btn);
    }
}

document.getElementById('back-to-map-btn').addEventListener('click', () => {
    screens.levelSelect.classList.add('hidden');
    screens.start.classList.remove('hidden');
});

function initStartScreen() {
    if (typeof restaurants === 'undefined') {
        console.error("Restaurant data not loaded.");
        return;
    }

    restaurants.forEach(rest => {
        const btn = document.createElement('div');
        // Add a specific class for the country to position it on the map
        btn.className = `restaurant-btn country-${rest.id}`;
        
        // Add flag emoji based on country
        let flag = '';
        if(rest.id === 'jp') flag = '🇯🇵<br>';
        if(rest.id === 'it') flag = '🇮🇹<br>';
        if(rest.id === 'cn') flag = '🇨🇳<br>';
        if(rest.id === 'us') flag = '🇺🇸<br>';
        if(rest.id === 'fr') flag = '🇫🇷<br>';

        btn.innerHTML = `<div class="pin-content">${flag}${rest.country}</div>`;
        btn.title = rest.name; // Show full restaurant name on hover
        btn.onclick = () => showLevelSelectScreen(rest);
        ui.restaurantSelection.appendChild(btn);
    });

    initMapDragging();
}

function initMapDragging() {
    const container = document.getElementById('restaurant-selection-container');
    
    // Center map initially
    setTimeout(() => {
        container.scrollLeft = (1900 - container.clientWidth) / 2;
        container.scrollTop = (1240 - container.clientHeight) / 2;
    }, 100);

    let isDown = false;
    let startX;
    let startY;
    let scrollLeft;
    let scrollTop;

    container.addEventListener('mousedown', (e) => {
        isDown = true;
        container.style.cursor = 'grabbing';
        startX = e.pageX - container.offsetLeft;
        startY = e.pageY - container.offsetTop;
        scrollLeft = container.scrollLeft;
        scrollTop = container.scrollTop;
    });

    container.addEventListener('mouseleave', () => {
        isDown = false;
        container.style.cursor = 'grab';
    });

    container.addEventListener('mouseup', () => {
        isDown = false;
        container.style.cursor = 'grab';
    });

    container.addEventListener('mousemove', (e) => {
        if (!isDown) return;
        e.preventDefault();
        const x = e.pageX - container.offsetLeft;
        const y = e.pageY - container.offsetTop;
        const walkX = (x - startX) * 2; // Scroll-fast
        const walkY = (y - startY) * 2;
        container.scrollLeft = scrollLeft - walkX;
        container.scrollTop = scrollTop - walkY;
    });
}

function setupSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
        ui.speechFeedback.textContent = "Browser does not support Speech API. Please use Chrome.";
        return;
    }

    gameState.recognition = new SpeechRecognition();
    gameState.recognition.continuous = true;
    gameState.recognition.lang = 'en-US';
    gameState.recognition.interimResults = false;
    gameState.recognition.maxAlternatives = 1;

    gameState.recognition.onstart = () => {
        ui.micStatus.classList.add('status-listening');
        ui.micStatus.textContent = "🎤 Listening for your order...";
        // Intentionally left blank here so the random hint doesn't flash rapidly on auto-restart
    };

    gameState.recognition.onerror = (event) => {
        ui.micStatus.classList.remove('status-listening');
        const errorMsg = event.error;
        ui.speechFeedback.style.color = "red";
        
        if (errorMsg === 'not-allowed') {
            ui.speechFeedback.textContent = "⚠️ Mic permission denied. Please allow access and refresh.";
        } else if (errorMsg === 'service-not-allowed') {
            ui.speechFeedback.innerHTML = "⚠️ <strong>Browser blocked voice service.</strong><br>1. You must run this using a local server (e.g., Live Server).<br>2. Google Chrome is highly recommended.";
        } else if (errorMsg === 'no-speech') {
            // Ignore no-speech errors, just keep listening
            return; 
        } else if (errorMsg === 'network') {
            ui.speechFeedback.textContent = "⚠️ Network error. Voice API requires internet.";
        } else {
            ui.speechFeedback.textContent = "⚠️ Error: " + errorMsg;
        }
        console.error("Speech Recognition Error:", event.error);
    };

    gameState.recognition.onend = () => {
        if (gameState.isGameActive && !gameState.ttsPlaying) {
            // Slight delay to prevent rapid loops if errors occur
            setTimeout(() => {
                try {
                    gameState.recognition.start();
                } catch(e) {
                    console.log("Mic already active");
                }
            }, 100); 
        } else if (!gameState.ttsPlaying) {
            ui.micStatus.classList.remove('status-listening');
            ui.micStatus.textContent = "🎤 Mic Off";
        }
    };

    gameState.recognition.onresult = (event) => {
        const last = event.results.length - 1;
        const command = event.results[last][0].transcript.trim().toLowerCase();
        
        console.log("Recognized:", command);
        ui.speechFeedback.style.color = "#2c3e50";
        ui.speechFeedback.textContent = `Heard: "${command}"`;
        
        processVoiceCommand(command);
    };
}

function startGame(restaurant, targetLevel = 1) {
    gameState.restaurant = restaurant;
    gameState.level = targetLevel;
    gameState.score = 0;
    gameState.servedCount = 0;
    gameState.failedCount = 0;
    gameState.totalCustomers = 5 + Math.floor(targetLevel * 2);
    gameState.customersSpawned = 0;
    gameState.queue = [];
    gameState.activeCustomer = null;
    gameState.isGameActive = true;
    gameState.patience = 100;
    gameState.levelCoins = 0;
    gameState.lastOrderFood = null;

    // UI Updates
    screens.levelSelect.classList.add('hidden');
    screens.start.classList.add('hidden');
    screens.game.classList.remove('hidden');
    ui.modal.classList.add('hidden');

    // Stop Map Background Music
    mapBGM.pause();
    mapBGM.currentTime = 0;
    
    // Set theme class (e.g. theme-jp, theme-kr)
    ui.restaurantView.className = ''; // Reset
    ui.restaurantView.classList.add('theme-' + restaurant.id);
    
    // Populate Counter Foods
    renderCounterFood();

    updateHeader();

    // Start Speech
    if (gameState.recognition) {
        try {
            gameState.recognition.start();
        } catch (e) {
            console.log("Recognition already started or failed");
        }
    }

    // Start Countdown before starting the loop
    const beginLevelSequence = () => {
        startCountdown(() => {
            startLevel();
        });
    };

    if (targetLevel === 1) {
        const instructionsOverlay = document.getElementById('instructions-overlay');
        const closeInstructionsBtn = document.getElementById('close-instructions-btn');
        const gotItBtn = document.getElementById('got-it-btn');
        
        instructionsOverlay.classList.remove('hidden');
        
        const closeHandler = () => {
            closeInstructionsBtn.removeEventListener('click', closeHandler);
            gotItBtn.removeEventListener('click', closeHandler);
            // Small timeout to allow the modal to disappear completely before countdown
            setTimeout(beginLevelSequence, 300);
        };
        
        closeInstructionsBtn.addEventListener('click', closeHandler);
        gotItBtn.addEventListener('click', closeHandler);
    } else {
        beginLevelSequence();
    }
}

function startCountdown(callback) {
    ui.countdownOverlay.classList.remove('hidden');
    let count = 3;
    ui.countdownNumber.textContent = count;

    const interval = setInterval(() => {
        count--;
        if (count > 0) {
            ui.countdownNumber.textContent = count;
        } else if (count === 0) {
            ui.countdownNumber.textContent = "GO!";
        } else {
            clearInterval(interval);
            ui.countdownOverlay.classList.add('hidden');
            callback();
        }
    }, 1000);
}

function startLevel() {
    // Fill queue
    gameState.queue = [];
    const initialSpawns = Math.min(3, gameState.totalCustomers);
    for (let i = 0; i < initialSpawns; i++) {
        gameState.queue.push(createCustomer());
        gameState.customersSpawned++;
    }

    renderQueue();
    nextCustomer();
    
    // Start patience timer
    if (gameState.timer) clearInterval(gameState.timer);
    gameState.timer = setInterval(gameLoop, 100);
}

const foodEmojis = {
    'Kimchi': '<img src="./Kimchi.png?v=2" style="height: 1.2em; width: auto; object-fit: contain; vertical-align: middle;">', 'Bibimbap': '<img src="./Bibimbap.png?v=2" style="height: 1.2em; width: auto; object-fit: contain; vertical-align: middle;">', 'Bulgogi': '🥩', 'Tteokbokki': '<img src="./tteokbokki.png?v=2" style="height: 1.2em; width: auto; object-fit: contain; vertical-align: middle;">', 'Japchae': '<img src="./Japchae.png?v=2" style="height: 1.2em; width: auto; object-fit: contain; vertical-align: middle;">',
    'Sushi': '🍣', 'Ramen': '🍜', 'Tempura': '🍤', 'Udon': '🍲', 'Sashimi': '🍱', 'Onigiri': '🍙',
    'Pizza': '🍕', 'Pasta': '🍝', 'Risotto': '🍚', 'Lasagna': '🥘', 'Gelato': '🍨', 'Espresso': '☕',
    'Dumpling': '🥟', 'Fried Rice': '🍛', 'Chow Mein': '🥡', 'Duck': '🍗', 'Spring Roll': '🌯', 'Tea': '🍵',
    'Burger': '🍔', 'Fries': '🍟', 'Hot Dog': '🌭', 'Steak': '🥩', 'Donut': '🍩', 'Cola': '🥤', 'Nuggets': '🍗',
    'Croissant': '🥐', 'Baguette': '🥖', 'Macaron': '<img src="./Macaron.png" style="height: 1.2em; width: auto; object-fit: contain; vertical-align: middle;">', 'Crepe': '<img src="./Crepe.png" style="height: 1.2em; width: auto; object-fit: contain; vertical-align: middle;">', 'Soufflé': '<img src="./Soufflé.png" style="height: 1.2em; width: auto; object-fit: contain; vertical-align: middle;">', 'Cheese': '🧀'
};

function renderCounterFood() {
    ui.foodOnCounter.innerHTML = '';
    gameState.restaurant.menu.forEach(item => {
        const foodDiv = document.createElement('div');
        foodDiv.className = 'counter-food-item';
        
        const emoji = foodEmojis[item] || '🍽️';
        foodDiv.innerHTML = `<div class="food-plate">${emoji}</div><div class="food-label">${item}</div>`;
        ui.foodOnCounter.appendChild(foodDiv);
    });
}

function gameLoop() {
    if (!gameState.isGameActive || !gameState.activeCustomer || gameState.activeCustomer.isCompleted) return;

    // Decrease patience
    // Base decay increased to make it faster initially, factoring in patience upgrade
    let decay = 0.25 - (patienceUpgradeLevel * 0.02);
    if (decay < 0.05) decay = 0.05; // Minimum decay rate
    
    gameState.patience -= decay;
    
    updatePatienceBar();

    if (gameState.patience <= 0) {
        handleCustomerLeave("Patience ran out!");
    }
}

function createCustomer() {
    const menu = gameState.restaurant.menu;
    
    // Calculate variety based on level (e.g. Lvl 1->1 item, Lvl 10->3 items, Lvl 20->5 items)
    let maxVariety = Math.min(menu.length, 1 + Math.floor((gameState.level - 1) / 4));
    let numItems = Math.floor(Math.random() * maxVariety) + 1;
    
    // Shuffle and pick specific food items
    let shuffledMenu = [...menu].sort(() => 0.5 - Math.random());
    
    // Prevent consecutive single-item repeats to keep early levels interesting
    if (numItems === 1 && gameState.lastOrderFood) {
        const nonRepeating = shuffledMenu.filter(item => item !== gameState.lastOrderFood);
        if (nonRepeating.length > 0) {
            shuffledMenu = nonRepeating;
        }
    }

    const selectedItems = shuffledMenu.slice(0, numItems);
    
    // Track the last single-item order
    if (numItems === 1) {
        gameState.lastOrderFood = selectedItems[0];
    } else {
        gameState.lastOrderFood = null;
    }

    const itemsMap = {};
    
    // Calculate max quantity based directly on level (Level 1 -> max 1, Level 20 -> max 20)
    const maxQuantityForLevel = Math.min(20, gameState.level);
    
    selectedItems.forEach(item => {
        itemsMap[item] = Math.floor(Math.random() * maxQuantityForLevel) + 1;
    });

    const orders = Object.keys(itemsMap).map(itemName => ({
        name: itemName,
        count: itemsMap[itemName],
        served: false
    }));

    return {
        id: Date.now() + Math.random(),
        avatar: getRandomAvatar(),
        orders: orders
    };
}

function getRandomAvatar() {
    // Return chef / waiter emojis for the boss
    const avatars = ['👨‍🍳', '👩‍🍳', '🧑‍🍳', '💁‍♂️', '💁‍♀️', '🤵‍♂️', '🤵‍♀️'];
    return avatars[Math.floor(Math.random() * avatars.length)];
}

function nextCustomer() {
    // Check if level should end:
    if (gameState.servedCount + gameState.failedCount >= gameState.totalCustomers) {
        const passRequirement = Math.ceil(gameState.totalCustomers / 2);
        endLevel(gameState.servedCount >= passRequirement);
        return;
    }

    if (gameState.queue.length === 0) {
        if (gameState.customersSpawned < gameState.totalCustomers) {
            gameState.queue.push(createCustomer());
            gameState.customersSpawned++;
        } else {
             // Fallback just in case
             const passRequirement = Math.ceil(gameState.totalCustomers / 2);
             endLevel(gameState.servedCount >= passRequirement);
             return;
        }
    }
    
    gameState.activeCustomer = gameState.queue.shift();
    gameState.patience = 100;
    
    // Add new one to queue end if needed
    if (gameState.customersSpawned < gameState.totalCustomers) {
        gameState.queue.push(createCustomer());
        gameState.customersSpawned++;
    }
    
    renderQueue();
    renderActiveCustomer();
    updatePatienceBar();
    showRandomHint();
}

function renderQueue() {
    if (!ui.queue) return;
    ui.queue.innerHTML = '';
}

function renderActiveCustomer() {
    const customer = gameState.activeCustomer;
    ui.activeCustomerArea.innerHTML = `
        <div class="customer-card form-layout">
            <div class="boss-emoji">${customer.avatar}</div>
            <div class="order-receipt">
                <div class="receipt-header">Order Form 📝</div>
                <div class="order-content">
                    <div class="order-list-section">
                        <h4>Items <span style="font-size:0.7em; color:#666;">(Click to hear)</span>:</h4>
                        <ul class="order-items">
                            ${customer.orders.map(item => 
                                `<li class="order-item ${item.served ? 'served' : ''}" onclick="playFoodPronunciation('${item.name.replace(/'/g, "\\'")}')" title="Click to hear pronunciation">${item.name} ${item.count > 1 ? ` <span style="color:var(--primary-color); font-weight:bold;">x${item.count}</span>` : ''}</li>`
                            ).join('')}
                        </ul>
                    </div>
                    <div class="patience-section">
                        <div class="patience-container">
                            <div class="patience-bar" id="current-patience" style="height: ${gameState.patience}%; background-color: ${gameState.patience < 30 ? '#ff4757' : (gameState.patience < 60 ? '#feca57' : '#1dd1a1')}"></div>
                        </div>
                        <div class="patience-icon-vertical">
                            <div>😃</div>
                            <div>😐</div>
                            <div>😡</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function updatePatienceBar() {
    const bar = document.getElementById('current-patience');
    if (bar) {
        bar.style.height = `${gameState.patience}%`; // Changed to height for vertical
        
        if (gameState.patience < 30) {
            bar.style.backgroundColor = '#ff4757'; // Red
        } else if (gameState.patience < 60) {
            bar.style.backgroundColor = '#feca57'; // Orange
        } else {
            bar.style.backgroundColor = '#1dd1a1'; // Green
        }
    }
}

function playFoodPronunciation(foodName) {
    if (!('speechSynthesis' in window)) return;
    
    // Cancel any currently playing speech
    window.speechSynthesis.cancel();
    gameState.ttsPlaying = false;

    const utterance = new SpeechSynthesisUtterance(foodName);
    utterance.rate = 0.9; // Just slightly slower for clarity
    utterance.pitch = 1.2; // slightly higher pitch to sound more feminine if strict voice not found
    
    const voices = window.speechSynthesis.getVoices();
    
    // Try to find a female English voice
    let femaleVoice = voices.find(v => {
        const name = v.name.toLowerCase();
        return v.lang.startsWith('en') && 
              (name.includes('female') || 
               name.includes('samantha') || 
               name.includes('victoria') || 
               name.includes('zira') || 
               name.includes('karen') || 
               name.includes('moira'));
    });

    // Fallback: Just grab a US English voice we know is usually female-sounding like Google US English
    if (!femaleVoice) {
        femaleVoice = voices.find(v => v.name === 'Google US English' || (v.lang === 'en-US' && !v.name.toLowerCase().includes('male')));
    }
    
    if (femaleVoice) {
        utterance.voice = femaleVoice;
    }

    // Pause mic recognition when speaking
    if (gameState.recognition && gameState.isGameActive) {
        gameState.ttsPlaying = true;
        try {
            gameState.recognition.stop();
            ui.micStatus.classList.remove('status-listening');
            ui.micStatus.textContent = "🔊 Playing Audio...";
        } catch(e) {}
    }

    utterance.onend = () => {
        // Resume mic recognition when done (only if nothing else is playing)
        if (gameState.recognition && gameState.isGameActive && !window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
            gameState.ttsPlaying = false;
            try {
                gameState.recognition.start();
                ui.micStatus.classList.add('status-listening');
                ui.micStatus.textContent = "🎤 Listening for your order...";
            } catch(e) {}
        }
    };

    utterance.onerror = () => {
        if (gameState.recognition && gameState.isGameActive && !window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
            gameState.ttsPlaying = false;
            try {
                gameState.recognition.start();
                ui.micStatus.classList.add('status-listening');
                ui.micStatus.textContent = "🎤 Listening for your order...";
            } catch(e) {}
        }
    };

    window.speechSynthesis.speak(utterance);
}

// Map common mistaken pronunciations
const foodAliases = {
    'kimchi': ['kimchi', 'kim chee', 'kim chi', 'keep me', 'kimi', 'kimmie', 'kim'],
    'bibimbap': ['bibimbap', 'bibim bap', 'bee bim bap', 'bimbap', 'beaping pop', 'be beam', 'bebing bop', 'bibingka'],
    'bulgogi': ['bulgogi', 'bull gogi', 'bull go gee', 'bulgo', 'bologna', 'bull run'],
    'tteokbokki': ['tteokbokki', 'tokboki', 'topokki', 'duck boki', 'tee ok', 'tok poki', 'teokbokki', 'toppoki', 'topoki', 'tobe ok', 'top pocket'],
    'japchae': ['japchae', 'chop chay', 'job chay', 'jap che', 'japchai', 'chapchae', 'chop chai', 'top chai', 'drop chain'],
    'sushi': ['sushi', 'soo shi', 'soosh', 'slushy', 'sue she'],
    'ramen': ['ramen', 'raw men', 'ray men', 'ramian', 'roman', 'raymond', 'rub in', 'rhyme it'],
    'tempura': ['tempura', 'tem pura', 'tempoor', 'ten pura', 'timpura', 'tempura'],
    'udon': ['udon', 'oo don', 'ou don', 'ooh don', 'new dawn', 'you don', 'hold on'],
    'sashimi': ['sashimi', 'sa shi mi', 'sash me', 'sashimi', 'she me'],
    'pizza': ['pizza', 'pizzas', 'peet za', 'pisa', 'pizz'],
    'pasta': ['pasta', 'pastas', 'pass ta', 'past', 'fast'],
    'risotto': ['risotto', 'rizo', 'ree zot', 'resotto', 'rizoto', 'results'],
    'lasagna': ['lasagna', 'lasanya', 'lozanya', 'lasagne', 'la zan ya'],
    'gelato': ['gelato', 'jelato', 'je la to', 'jello', 'gelat'],
    'dumpling': ['dumpling', 'dump ling', 'dumplings', 'dumping', 'plumb ring'],
    'fried rice': ['fried rice', 'fry rice', 'fried price', 'friday rice'],
    'chow mein': ['chow mein', 'chau min', 'chowman', 'chow min', 'shou mein', 'charmaine', 'tell me'],
    'duck': ['duck', 'dock', 'dark', 'dog', 'done', 'tuck'],
    'spring roll': ['spring roll', 'spring role', 'spring rolls'],
    'burger': ['burger', 'hamburger', 'berger', 'burgers', 'boiler'],
    'fries': ['fries', 'fry', 'french fries', 'prize', 'price', 'flies', 'tries'],
    'hot dog': ['hot dog', 'hotdog', 'hot dogs'],
    'steak': ['steak', 'stake', 'stick', 'state', 'stay'],
    'donut': ['donut', 'doughnut', 'do nut', 'donuts'],
    'cola': ['cola', 'coke', 'soda', 'color', 'collar', 'caller'],
    'nuggets': ['nuggets', 'nugget', 'chicken nuggets', 'chicken', 'nug'],
    'onigiri': ['onigiri', 'o ni gi ri', 'rice ball', 'one gear', 'only gear', 'honey gear'],
    'espresso': ['espresso', 'es presso', 'express so', 'express', 'coffee'],
    'tea': ['tea', 'tee', 't'],
    'cheese': ['cheese', 'cheeze', 'keys', 'she is'],
    'croissant': ['croissant', 'crescent', 'cross on', 'craw', 'cra'],
    'baguette': ['baguette', 'bag it', 'bag get', 'back it', 'bucket'],
    'macaron': ['macaron', 'macaroon', 'mac a ron', 'my car', 'mark'],
    'crepe': ['crepe', 'crape', 'crap', 'grape', 'great'],
    'soufflé': ['souffle', 'suflay', 'soo flay', 'shoe', 'soup']
};

function isCloseMatch(commandInput, targetName) {
    // Strip punctuation
    const command = commandInput.toLowerCase().replace(/[^\w\s]/gi, '');
    const target = targetName.toLowerCase();
    
    // 1. Exact or partial match (if the recognized voice contains the actual name)
    if (command.includes(target)) return target;
    
    // 2. Alias match (check if command contains common misheard versions)
    const aliases = foodAliases[target] || [];
    for (let alias of aliases) {
        if (command.includes(alias)) return alias;
    }

    // 3. Simple phonetic prefix matching
    // Breaks command into words and checks if any spoken word shares the first 4 letters with the target
    let words = command.split(' ');
    if (target.length >= 5) {
        const prefix = target.substring(0, 4);
        for (let w of words) {
            if (w.startsWith(prefix) || (w.length >= 4 && target.startsWith(w))) {
                return w;
            }
        }
    }

    // 4. Match length and similar spelling for short tricky words
    for (let w of words) {
        if (w.length >= 3 && target.length >= 3) {
            // Count matching characters in same position
            let matchCount = 0;
            for(let i=0; i < Math.min(w.length, target.length); i++) {
                if(w[i] === target[i]) matchCount++;
            }
            // If they share 60%+ of the same starting characters 
            if (matchCount / Math.max(w.length, target.length) >= 0.6) {
                return w;
            }
        }
    }

    return false;
}

function processVoiceCommand(command) {
    if (!gameState.activeCustomer) return;

    let currentCommand = command.toLowerCase().replace(/[^\w\s]/gi, ''); // track remaining unmatched words

    const orderingPhrases = [
        'id like to have', 'i would like to have', 'i want to have', 'i want',
        'can i get', 'can i have',
        'ill go with', 'i will go with',
        'could i order', 'could i get', 'could i have',
        'ill have', 'i will have',
        'give me', 'please give me',
        'id like to order', 'i would like to order', 'id like',
        'may i have', 'may i get',
        'just', 'for me', // "Just _____ for me, thanks"
        'can i start with', 'ill start with'
    ];

    let hasOrderingPhrase = orderingPhrases.some(phrase => currentCommand.includes(phrase.replace(/'/g, '')));

    if (!hasOrderingPhrase) {
        ui.micStatus.innerHTML = `❌ Please use a complete sentence!`;
        ui.micStatus.className = "status-stopped"; // Red highlight
        showRandomHint(); // Show a suggestion when they fail
        setTimeout(() => {
            if (gameState.recognition) {
                ui.micStatus.innerHTML = "🎤 Listening for your order...";
                ui.micStatus.className = "status-listening";
            }
        }, 2000);
        return;
    }

    let matched = false;
    
    const numberWords = {
        1: ['one', 'a', 'an', '1'],
        2: ['two', 'to', 'too', '2'],
        3: ['three', '3'],
        4: ['four', 'for', '4'],
        5: ['five', '5'],
        6: ['six', '6'],
        7: ['seven', '7'],
        8: ['eight', 'ate', '8'],
        9: ['nine', '9'],
        10: ['ten', '10'],
        11: ['eleven', '11'],
        12: ['twelve', '12'],
        13: ['thirteen', '13'],
        14: ['fourteen', '14'],
        15: ['fifteen', '15'],
        16: ['sixteen', '16'],
        17: ['seventeen', '17'],
        18: ['eighteen', '18'],
        19: ['nineteen', '19'],
        20: ['twenty', '20']
    };

    // Check against unserved orders. Allow checking off multiple items from a single voice string
    for (let i = 0; i < gameState.activeCustomer.orders.length; i++) {
        let item = gameState.activeCustomer.orders[i];
        if (!item.served) {
            let matchResult = isCloseMatch(currentCommand, item.name);
            
            if (matchResult) {
                // If it requires multiple, check if the spoken sentence contains the correct number word
                let quantityMatched = true;
                let usedNumberWord = "";
                
                if (item.count > 1) {
                    quantityMatched = false;
                    const possibleWords = numberWords[item.count] || [];
                    for (let word of possibleWords) {
                        if (currentCommand.includes(word)) {
                            quantityMatched = true;
                            usedNumberWord = word;
                            break;
                        }
                    }
                }
                
                if (quantityMatched) {
                    item.served = true;
                    matched = true;
                    // Remove both the food and the number word so we don't reuse them
                    currentCommand = currentCommand.replace(matchResult, '');
                    if (usedNumberWord) {
                        currentCommand = currentCommand.replace(usedNumberWord, '');
                    }
                }
            }
        }
    }

    if (matched) {
        renderActiveCustomer();
        checkOrderComplete();
    }
}

function checkOrderComplete() {
    if (gameState.activeCustomer.isCompleted) return; // Prevent double trigger

    const allServed = gameState.activeCustomer.orders.every(item => item.served);
    
    if (allServed) {
        gameState.activeCustomer.isCompleted = true; // Mark as done to prevent overlap
        
        // Add coin
        gameState.levelCoins++;
        
        // Play success sound per guest
        new Audio('./universfield-new-notification-037-485898.mp3').play().catch(e => console.log('Audio playback prevented:', e));
        
        gameState.servedCount++;
        
        updateHeader();
        
        // Wait 1 second (1000ms) before jumping to the next customer 
        // to let the player clearly see the last food item deleted/checked off
        setTimeout(() => {
            nextCustomer();
        }, 1000);
    }
}

function handleCustomerLeave(reason) {
    ui.speechFeedback.textContent = `Boss left! You took too long to order.`;
    
    // Penalty
    gameState.score -= 50;
    gameState.failedCount++;
    if (gameState.activeCustomer) {
        gameState.activeCustomer.isCompleted = true; // prevent double trigger
    }
    
    updateHeader();
    
    setTimeout(() => {
        nextCustomer();
    }, 1000);
}

function updateHeader() {
    ui.score.textContent = `Score: ${gameState.score}`;
    ui.level.textContent = `Level: ${gameState.level}`;
    if (ui.coinsDisplay) ui.coinsDisplay.textContent = `🪙: ${totalCoins + (gameState.levelCoins || 0)}`;
    const passRequirement = Math.ceil(gameState.totalCustomers / 2);
    ui.missionTarget.textContent = `Pass: Serve ${passRequirement}/${gameState.totalCustomers}`;
    ui.servedCount.textContent = `✔️ ${gameState.servedCount} | ❌ ${gameState.failedCount}`;
}

function endLevel(success) {
    gameState.isGameActive = false;
    clearInterval(gameState.timer);
    
    if (success) {
        // Unlock next level
        let savedProgress = JSON.parse(localStorage.getItem('voiceChefProgress') || '{}');
        let currentUnlocked = savedProgress[gameState.restaurant.id] || 1;
        if (gameState.level >= currentUnlocked && gameState.level < 20) {
            savedProgress[gameState.restaurant.id] = gameState.level + 1;
            localStorage.setItem('voiceChefProgress', JSON.stringify(savedProgress));
        }

        // Keep coins
        totalCoins += (gameState.levelCoins || 0);
        localStorage.setItem('voiceFeastCoins', totalCoins);
        const startScreenCoins = document.getElementById('start-screen-coins');
        if (startScreenCoins) {
            startScreenCoins.textContent = '🪙: ' + totalCoins;
        }
        
        if (gameState.level >= 20) {
            ui.modalTitle.textContent = "Region Cleared! 🏆";
            ui.modalMessage.innerHTML = `You mastered ${gameState.restaurant.name}! (${gameState.servedCount}/${gameState.totalCustomers} Served)<br><br><strong>Coins Earned: 🪙 ${gameState.levelCoins}</strong>`;
            ui.modalBtn.textContent = "Back to Menu";
        } else {
            ui.modalTitle.textContent = "Level Complete! 🎉";
            ui.modalMessage.innerHTML = `You successfully served ${gameState.servedCount}/${gameState.totalCustomers} customers!<br><br><strong>Coins Earned: 🪙 ${gameState.levelCoins}</strong>`;
            ui.modalBtn.textContent = "Next Level ➡️";
        }
    } else {
        // Lose coins
        gameState.levelCoins = 0;

        ui.modalTitle.textContent = "Game Over 😢";
        ui.modalMessage.innerHTML = `Too many angry customers left. Failed to serve half of the customers. (${gameState.servedCount}/${gameState.totalCustomers})<br><br><strong style="color: #ff4757;">Coins Forfeited! ❌ 0 🪙</strong>`;
        ui.modalBtn.textContent = "Try Again 🔄";
    }
    
    ui.modal.classList.remove('hidden');
}

function handleModalAction() {
    if (ui.modalTitle.textContent.includes("Complete")) {
        // Next Level
        startGame(gameState.restaurant, gameState.level + 1);
    } else if (ui.modalTitle.textContent.includes("Region Cleared")) {
        // Back to menu
        location.reload();
    } else {
        // Try again
        startGame(gameState.restaurant, gameState.level);
    }
}
