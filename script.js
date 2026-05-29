document.addEventListener('DOMContentLoaded', () => {
    
    // مصفوفة تخزين المهام والخطط في ذاكرة المتصفح المحلية
    let userTasks = JSON.parse(localStorage.getItem('studyos_tasks')) || [
        { id: 1, text: 'الاتزان الكيميائي ومراجعته', subject: 'كيمياء', completed: true },
        { id: 2, text: 'حل مسائل التيار الكهربائي', subject: 'فيزياء', completed: false },
        { id: 3, text: 'مراجعة المتتاليات والمتسلسلات', subject: 'رياضيات', completed: false }
    ];

    let performanceData = JSON.parse(localStorage.getItem('studyos_perf')) || [40, 60, 45, 70, 60, 85, 90];
    let performanceChart = null;

    // --- 1. إدارة تسجيل الدخول الشخصي ---
    const authForm = document.getElementById('auth-form');
    authForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const nameInput = document.getElementById('auth-name').value.trim();
        if (nameInput) {
            localStorage.setItem('studyos_username', nameInput);
            initApp(nameInput);
        }
    });

    const savedName = localStorage.getItem('studyos_username');
    if (savedName) {
        initApp(savedName);
    }

    function initApp(name) {
        document.getElementById('auth-view').classList.remove('active');
        document.getElementById('app-view').classList.add('active');
        document.getElementById('welcome-message').innerText = `مرحباً، ${name}! 👋`;
        document.getElementById('header-user-name').innerText = name;
        document.getElementById('header-avatar').src = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=6366f1&color=fff`;
        
        // تشغيل الرسوم البيانية وتحديث البيانات
        updateLiveDate();
        renderTasks();
        initChart();
    }

    // زر خروج
    document.getElementById('logout-btn').addEventListener('click', () => {
        localStorage.removeItem('studyos_username');
        location.reload();
    });

    // تحديث التاريخ الحالي تلقائياً
    function updateLiveDate() {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        document.getElementById('live-date').innerText = new Date().toLocaleDateString('ar-EG', options);
    }

    // --- 2. التنقل بين الصفحات ---
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const target = item.getAttribute('data-target');
            document.querySelectorAll('.content-section').forEach(sec => sec.classList.remove('active'));
            document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
            document.getElementById(target).classList.add('active');
            item.classList.add('active');
        });
    });

    // --- 3. إضافة وإدارة الخطط والمهام وحساب نسب الإنجاز ---
    const taskInput = document.getElementById('task-input-text');
    const subjectSelect = document.getElementById('task-subject-select');
    const addTaskBtn = document.getElementById('add-task-btn');
    const tasksContainer = document.getElementById('tasks-list-container');

    function renderTasks() {
        tasksContainer.innerHTML = '';
        let completedCount = 0;

        userTasks.forEach(task => {
            if (task.completed) completedCount++;

            const item = document.createElement('div');
            item.className = `task-card-item ${task.completed ? 'completed' : ''}`;
            item.innerHTML = `
                <div class="task-info-zone">
                    <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} data-id="${task.id}">
                    <span class="task-title-text">${task.text}</span>
                    <span class="task-tag">${task.subject}</span>
                </div>
                <button class="delete-task-btn" data-id="${task.id}"><i class="fa-solid fa-trash-can"></i></button>
            `;
            tasksContainer.appendChild(item);
        });

        // حساب وتحديث الإحصائيات الفورية والتقدم
        const total = userTasks.length;
        document.getElementById('total-tasks-count').innerText = total;
        document.getElementById('done-tasks-count').innerText = completedCount;
        
        const percent = total > 0 ? Math.round((completedCount / total) * 100) : 0;
        document.getElementById('progress-percent-text').innerText = `${percent}%`;
        document.getElementById('progress-bar-fill').style.width = `${percent}%`;

        // تحديث أداء اليوم الحالي في مصفوفة الرسم البياني وحفظها
        const currentDayIndex = new Date().getDay(); // جلب اليوم الحالي لتحديث أداؤه
        performanceData[currentDayIndex] = percent;
        localStorage.setItem('studyos_perf', JSON.stringify(performanceData));
        if (performanceChart) {
            performanceChart.data.datasets[0].data = performanceData;
            performanceChart.update();
        }

        localStorage.setItem('studyos_tasks', JSON.stringify(userTasks));
    }

    // حدث إرسال مهمة جديدة
    addTaskBtn.addEventListener('click', () => {
        const text = taskInput.value.trim();
        const subjectText = subjectSelect.options[subjectSelect.selectedIndex].text;
        if (!text) return;

        userTasks.push({ id: Date.now(), text: text, subject: subjectText, completed: false });
        taskInput.value = '';
        renderTasks();
        showToast("تم إضافة الخطة اليومية بنجاح!");
    });

    // التحكم بالضغط داخل قائمة المهام (حذف أو إنجاز)
    tasksContainer.addEventListener('change', (e) => {
        if (e.target.classList.contains('task-checkbox')) {
            const id = parseInt(e.target.getAttribute('data-id'));
            const task = userTasks.find(t => t.id === id);
            if (task) {
                task.completed = e.target.checked;
                if (task.completed) {
                    playSuccessBeep(); // إصدار صوت تنبيه خفيف عند الإنجاز
                    showToast("أحسنت! تم إنجاز المهمة 🎉");
                }
                renderTasks();
            }
        }
    });

    tasksContainer.addEventListener('click', (e) => {
        if (e.target.closest('.delete-task-btn')) {
            const btn = e.target.closest('.delete-task-btn');
            const id = parseInt(btn.getAttribute('data-id'));
            userTasks = userTasks.filter(t => t.id !== id);
            renderTasks();
            showToast("تم حذف المهمة.");
        }
    });

    // صوت إشعار الإنجاز الفوري (Beep)
    function playSuccessBeep() {
        const context = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = context.createOscillator();
        const gainNode = context.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(context.destination);
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(587.33, context.currentTime); // نغمة مرتفعة مبهجة
        gainNode.gain.setValueAtTime(0.1, context.currentTime);
        oscillator.start();
        oscillator.stop(context.currentTime + 0.15);
    }

    // --- 4. مؤقت بومودورو المطور القابل للتحكم بالكامل ---
    let pomoTimer = null;
    let pomoMinutes = 25; 
    let pomoTimeLeft = pomoMinutes * 60;
    const timerDisplay = document.getElementById('main-timer-display');
    const startBtn = document.getElementById('timer-start-btn');
    const resetBtn = document.getElementById('timer-reset-btn');
    const minutesSettingText = document.getElementById('pomo-minutes-setting');

    function updateTimerDisplay() {
        const m = Math.floor(pomoTimeLeft / 60).toString().padStart(2, '0');
        const s = (pomoTimeLeft % 60).toString().padStart(2, '0');
        timerDisplay.innerText = `${m}:${s}`;
    }

    document.getElementById('pomo-plus').addEventListener('click', () => {
        if (pomoTimer) return;
        pomoMinutes += 5;
        minutesSettingText.innerText = pomoMinutes;
        pomoTimeLeft = pomoMinutes * 60;
        updateTimerDisplay();
    });

    document.getElementById('pomo-minus').addEventListener('click', () => {
        if (pomoTimer || pomoMinutes <= 5) return;
        pomoMinutes -= 5;
        minutesSettingText.innerText = pomoMinutes;
        pomoTimeLeft = pomoMinutes * 60;
        updateTimerDisplay();
    });

    startBtn.addEventListener('click', () => {
        if (pomoTimer) {
            clearInterval(pomoTimer);
            pomoTimer = null;
            startBtn.innerText = "استئناف";
        } else {
            startBtn.innerText = "إيقاف مؤقت";
            pomoTimer = setInterval(() => {
                pomoTimeLeft--;
                updateTimerDisplay();
                if (pomoTimeLeft <= 0) {
                    clearInterval(pomoTimer);
                    pomoTimer = null;
                    playSuccessBeep();
                    showToast("انتهت جلسة التركيز الحالية بنجاح! خذ قسطاً من الراحة.");
                    startBtn.innerText = "ابدأ";
                }
            }, 1000);
        }
    });

    resetBtn.addEventListener('click', () => {
        clearInterval(pomoTimer);
        pomoTimer = null;
        pomoTimeLeft = pomoMinutes * 60;
        updateTimerDisplay();
        startBtn.innerText = "ابدأ الجلسة";
    });

    // --- 5. تهيئة الرسم البياني (أداء الأسبوع) ---
    function initChart() {
        const ctx = document.getElementById('weeklyPerformanceChart');
        if (!ctx) return;
        performanceChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'],
                datasets: [{
                    label: 'التقدم ونسبة الإنجاز %',
                    data: performanceData,
                    borderColor: '#6366f1',
                    backgroundColor: 'rgba(99, 102, 241, 0.08)',
                    fill: true,
                    tension: 0.35,
                    borderWidth: 3
                }]
            },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
        });
    }

    // --- 6. نظام تحويل الموقع لتطبيق هاتف (PWA Setup) ---
    let deferredPrompt;
    const pwaBanner = document.getElementById('pwa-install-banner');
    const pwaBtn = document.getElementById('pwa-btn');

    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        pwaBanner.style.display = 'flex'; // إظهار البانر الخاص بالتنزيل
    });

    pwaBtn.addEventListener('click', async () => {
        if (deferredPrompt) {
            deferredPrompt.prompt();
            const { outcome } = await deferredPrompt.userChoice;
            if (outcome === 'accepted') {
                showToast("جاري تثبيت التطبيق على جهازك...");
            }
            pwaBanner.style.display = 'none';
            deferredPrompt = null;
        }
    });

    // الثيم الليلي والنهاري
    const themeBtn = document.getElementById('theme-toggle');
    themeBtn.addEventListener('click', () => {
        document.body.classList.toggle('dark-mode');
        const isDark = document.body.classList.contains('dark-mode');
        themeBtn.innerHTML = isDark ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
    });

    function showToast(msg) {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerText = msg;
        container.appendChild(toast);
        setTimeout(() => toast.remove(), 3500);
    }
});
