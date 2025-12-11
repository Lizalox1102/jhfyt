/* --- 0. THREE.JS ИНТРО АНИМАЦИЯ --- */
document.addEventListener('DOMContentLoaded', () => {
    initIntroAnimation();
});

function initIntroAnimation() {
    const container = document.getElementById('brain-container');
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050608, 0.002);

    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 5;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(renderer.domElement);

    const particlesCount = 5000;
    const posArray = new Float32Array(particlesCount * 3);

    for(let i = 0; i < particlesCount * 3; i++) {
        posArray[i] = (Math.random() - 0.5) * 10;
    }
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));

    const particlesMaterial = new THREE.PointsMaterial({
        size: 0.02, color: 0x00f260, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending
    });
    const brainParticles = new THREE.Points(particleGeometry, particlesMaterial);
    scene.add(brainParticles);

    const ambientLight = new THREE.AmbientLight(0x404040);
    scene.add(ambientLight);
    const pointLight = new THREE.PointLight(0x00f260, 1, 100);
    pointLight.position.set(10, 10, 10);
    scene.add(pointLight);

    function animate() {
        requestAnimationFrame(animate);
        brainParticles.rotation.y += 0.002;
        brainParticles.rotation.x += 0.001;
        renderer.render(scene, camera);
    }
    animate();

    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // --- ПЕРЕХОД К ОСНОВНОМУ САЙТУ ---
    setTimeout(() => {
        document.getElementById('intro-overlay').classList.add('fade-out');
        document.getElementById('main-app-content').classList.add('visible');
        
        // Остановка 3D рендеринга
        setTimeout(() => {
            if(renderer && container) {
                renderer.dispose();
                container.innerHTML = '';
            }
        }, 2000);
        
    }, 4500); // 4.5 секунды показа
}


/* --- 1. АНАЛИЗАТОР И UI UPDATE --- */
const SETTINGS = { sampleRate: 500, mouseThreshold: 1500, clickThreshold: 4, scrollThreshold: 1000, calmDownTrigger: 20 };
let state = { mouseX: 0, mouseY: 0, mouseDist: 0, clicks: 0, scrollDist: 0, lastScrollY: 0, focusScore: 100, currentRec: "Калибровка...", history: new Array(60).fill(100) };

const elements = {
    elScore: document.getElementById('score-val'), elStatus: document.getElementById('status-text'),
    elRec: document.getElementById('recommendation'), txtMouse: document.getElementById('mouse-stat'),
    txtScroll: document.getElementById('scroll-stat'), txtClick: document.getElementById('click-stat'),
    elGraphLine: document.getElementById('graph-line'), elOverlay: document.getElementById('calm-overlay'),
    root: document.documentElement, elChatAlert: document.getElementById('chat-alert')
};

// Сбор данных
document.addEventListener('mousemove', (e) => {
    if (state.mouseX !== 0) state.mouseDist += Math.hypot(e.clientX - state.mouseX, e.clientY - state.mouseY);
    state.mouseX = e.clientX; state.mouseY = e.clientY;
});
document.addEventListener('click', () => state.clicks++);
document.addEventListener('scroll', () => {
    state.scrollDist += Math.abs(window.scrollY - state.lastScrollY);
    state.lastScrollY = window.scrollY;
});

// Основной цикл анализа
setInterval(() => {
    let penalty = 0;
    const factor = 1000 / SETTINGS.sampleRate;
    const mDist = state.mouseDist * factor;
    const clks = state.clicks * factor;
    const sDist = state.scrollDist * factor;

    if (mDist > SETTINGS.mouseThreshold) penalty += 25;
    else if (mDist < 50) penalty -= 2;
    if (clks >= SETTINGS.clickThreshold) penalty += 30;
    if (sDist > SETTINGS.scrollThreshold) penalty += 15;

    let target = Math.max(0, Math.min(100, 100 - penalty));
    state.focusScore = Math.round(state.focusScore * 0.8 + target * 0.2);
    
    state.history.push(state.focusScore);
    state.history.shift();

    updateUI();
    state.mouseDist = 0; state.clicks = 0; state.scrollDist = 0;
}, SETTINGS.sampleRate);


function updateUI() {
    elements.elScore.innerText = state.focusScore;

    if (state.focusScore > 75) {
        elements.root.style.setProperty('--sphere-color', '#00f260');
        elements.elStatus.innerText = "Поток";
        elements.elOverlay.classList.remove('active');
        elements.elRec.innerText = "Идеальный фокус.";
        setShape(50, 50, 50, 50, 5);
    } else if (state.focusScore > 40) {
        elements.root.style.setProperty('--sphere-color', '#f5af19');
        elements.elStatus.innerText = "Отвлечение";
        elements.elOverlay.classList.remove('active');
        elements.elRec.innerText = "Немного хаоса.";
        setShape(60, 40, 70, 30, 15);
    } else {
        elements.root.style.setProperty('--sphere-color', '#f12711');
        elements.elStatus.innerText = "Потеря фокуса";
        if (state.focusScore < SETTINGS.calmDownTrigger) elements.elOverlay.classList.add('active');
        elements.elRec.innerText = "Остановись. Дыши.";
        setShape(30, 70, 20, 80, 25);
    }

    elements.txtMouse.innerText = state.mouseDist > 500 ? 'Активно' : 'Плавное';
    elements.txtScroll.innerText = state.scrollDist > 200 ? 'Быстро' : 'Чтение';
    elements.txtClick.innerText = state.clicks;
    drawGraph();
}

function setShape(tl, tr, br, bl, variance) {
    const r = () => (Math.random() * variance * 2 - variance); 
    elements.root.style.setProperty('--morph-tl', `${tl + r()}%`);
    elements.root.style.setProperty('--morph-tr', `${tr + r()}%`);
    elements.root.style.setProperty('--morph-br', `${br + r()}%`);
    elements.root.style.setProperty('--morph-bl', `${bl + r()}%`);
}

function drawGraph() {
    const width = 300;
    const step = width / state.history.length;
    let points = "";
    state.history.forEach((val, index) => points += `${index * step},${100 - val} `);
    elements.elGraphLine.setAttribute('points', points);
}


/* --- 2. ЧАТ-АССИСТЕНТ И БРОНИРОВАНИЕ --- */
const botResponses = { keywords: { "устал": "Усталость — это сигнал. Сделай правило 20-20-20.", "бесит": "Сделай глубокий вдох... и медленный выдох.", "не могу": "Разбей задачу на микро-шаги.", "грустно": "Дай себе 5 минут тишины.", "привет": "Привет. Как настрой?" } };
let lowFocusTriggered = false;

// Автоматическая помощь
setInterval(() => {
    if (state.focusScore < 35 && !lowFocusTriggered) {
        lowFocusTriggered = true;
        elements.elChatAlert.classList.add('active');
        setTimeout(() => addMessage("Я вижу падение концентрации. Нужен перерыв?", 'bot'), 1000);
    }
    if (state.focusScore > 65) lowFocusTriggered = false;
}, 3000);

function toggleChat() {
    document.getElementById('chat-window').classList.toggle('open');
    elements.elChatAlert.classList.remove('active');
}
function handleEnter(e) { if (e.key === 'Enter') sendMessage(); }
function sendMessage() {
    const input = document.getElementById('user-input');
    const text = input.value.trim();
    if (!text) return;
    addMessage(text, 'user');
    input.value = '';
    setTimeout(() => {
        let reply = botResponses.default[Math.floor(Math.random() * botResponses.default.length)];
        for (let key in botResponses.keywords) { if (text.toLowerCase().includes(key)) reply = botResponses.keywords[key]; }
        addMessage(reply, 'bot');
    }, 1000);
}
function addMessage(text, sender) {
    const div = document.createElement('div');
    div.className = `message ${sender}`;
    div.innerText = text;
    const container = document.getElementById('chat-messages');
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
}

// ФУНКЦИЯ ДЛЯ ВЕРХНЕГО МЕНЮ (НАПОМИНАНИЕ)
function toggleReminder() {
    document.getElementById('reminder-dropdown').classList.toggle('active');
}

/* --- СИСТЕМА БРОНИРОВАНИЯ --- */
const doctors = {
    'elena': { name: 'Елена Власова', tg: '@elena_psy_help', zoom: 'zoom.us/j/849320' },
    'mark': { name: 'Марк Соловьев', tg: '@mark_gestalt', zoom: 'zoom.us/j/112233' },
    'irina': { name: 'Ирина Бойко', tg: '@neuro_ira', zoom: 'zoom.us/j/777888' }
};
let currentBooking = { id: null, price: 0, time: null, serviceName: null };

// Функция записи для индивидуального психолога
function openBooking(id, name, price) {
    currentBooking = { id, price, time: null, serviceName: name };
    document.getElementById('booking-modal').classList.add('active');
    document.getElementById('booking-title').innerText = `Запись: ${name}`;
    document.getElementById('modal-price').innerText = price;
    document.getElementById('pay-amount').innerText = price;
    
    document.querySelectorAll('.booking-step').forEach(s => s.classList.remove('active'));
    document.getElementById('step-1').classList.add('active');
    renderSlots();
}

// ФУНКЦИЯ ЗАПИСИ ДЛЯ КАТЕГОРИЙ УСЛУГ
function openCategoryBooking(serviceName, price, curatorId) {
    currentBooking = { id: curatorId, price: price, time: null, serviceName: serviceName };
    const curatorName = doctors[curatorId].name;

    document.getElementById('booking-modal').classList.add('active');
    document.getElementById('booking-title').innerHTML = `Запись: <b>${serviceName}</b> <br><small>Куратор: ${curatorName}</small>`;
    document.getElementById('modal-price').innerText = price;
    document.getElementById('pay-amount').innerText = price;

    document.querySelectorAll('.booking-step').forEach(s => s.classList.remove('active'));
    document.getElementById('step-1').classList.add('active');
    renderSlots();
}


function closeBooking() { document.getElementById('booking-modal').classList.remove('active'); }

function renderSlots() {
    const times = ['10:00', '12:00', '14:00', '16:00', '18:00', '19:30'];
    const container = document.getElementById('slots-container');
    container.innerHTML = '';
    times.forEach(time => {
        const btn = document.createElement('div');
        btn.className = 'slot-btn';
        btn.innerText = time;
        if (Math.random() > 0.7) btn.classList.add('taken');
        else btn.onclick = () => selectSlot(btn, time);
        container.appendChild(btn);
    });
    document.getElementById('to-payment-btn').classList.add('disabled');
}
function selectSlot(btn, time) {
    document.querySelectorAll('.slot-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    currentBooking.time = time;
    document.getElementById('to-payment-btn').classList.remove('disabled');
}

// ИСПРАВЛЕННАЯ ЛОГИКА: Step 1 (Слот) -> Step 2 (Оплата)
function goToPayment() {
    if (!currentBooking.time) return;
    
    // Переход к оплате
    document.getElementById('step-1').classList.remove('active');
    document.getElementById('step-2').classList.add('active');
}

// ИСПРАВЛЕННАЯ ЛОГИКА: Step 2 (Оплата) -> Step 3 (Успех/Контакты)
function processPayment(e) {
    e.preventDefault();
    const btn = document.querySelector('.pay-btn');
    btn.innerText = "Обработка...";
    
    // Имитация задержки и успеха
    setTimeout(() => { 
        showSuccess(); 
        btn.innerText = "Оплатить"; 
    }, 1500);
}


function backToSlots() {
    document.getElementById('step-2').classList.remove('active');
    document.getElementById('step-1').classList.add('active');
}

function showSuccess() {
    const docData = doctors[currentBooking.id];
    
    const finalName = currentBooking.serviceName || docData.name; 

    document.getElementById('final-doctor-name').innerText = finalName;
    document.getElementById('final-time').innerText = currentBooking.time;
    document.getElementById('final-tg').innerText = docData.tg;
    document.getElementById('final-tg').href = `https://t.me/${docData.tg.replace('@', '')}`;
    document.getElementById('final-zoom').innerText = docData.zoom;
    document.getElementById('final-zoom').href = `https://${docData.zoom}`;

    document.getElementById('step-2').classList.remove('active');
    document.getElementById('step-3').classList.add('active');
}

/* --- ЛОГИКА АВТОРИЗАЦИИ (НОВОЕ) --- */
function openLogin() {
    document.getElementById('login-modal').classList.add('active');
}
function closeLogin() {
    document.getElementById('login-modal').classList.remove('active');
}
function handleLogin(e) {
    e.preventDefault();
    const btn = document.getElementById('login-btn');
    btn.innerText = "Вход...";
    
    setTimeout(() => {
        // Имитация успешного входа
        document.getElementById('profile-name').innerText = "Alex_Premium";
        closeLogin();
        btn.innerText = "Войти";
    }, 1000);
}