class TimelineTool {
    constructor() {
        this.canvas = document.getElementById('timeline-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.timeSlider = document.getElementById('time-slider');
        this.currentTimeDisplay = document.getElementById('current-time');
        this.playBtn = document.getElementById('play-btn');
        this.pauseBtn = document.getElementById('pause-btn');
        this.resetBtn = document.getElementById('reset-btn');

        // 左侧面板相关
        this.nodePanel = document.getElementById('node-panel');
        this.togglePanelBtn = document.getElementById('toggle-panel');
        this.addNodeBtn = document.getElementById('add-node-btn');

        // 事件表单相关
        this.eventForm = document.getElementById('event-form');
        this.formTitle = document.getElementById('form-title');
        this.eventNameInput = document.getElementById('event-name');
        this.eventStartTimeInput = document.getElementById('event-start-time');
        this.eventActiveTimeInput = document.getElementById('event-active-time');
        this.eventCooldownTimeInput = document.getElementById('event-cooldown-time');
        this.eventMaxChargesInput = document.getElementById('event-max-charges');
        this.saveEventBtn = document.getElementById('save-event');
        this.cancelEventBtn = document.getElementById('cancel-event');
        this.eventListContent = document.getElementById('event-list-content');

        // 时间轴参数
        this.totalDuration = 180; // 3分钟 = 180秒
        this.currentTime = 0;
        this.isPlaying = false;
        this.playbackInterval = null;

        // 时间节点数据
        this.events = [];
        this.selectedEvent = null;
        this.dragging = false;
        this.dragOffset = 0;

        // 等待添加事件的位置
        this.pendingEventPosition = null;

        this.loadEventsFromStorage();
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.drawTimeline();
        this.updateEventList();
    }

    setupEventListeners() {
        // 时间滑块
        this.timeSlider.addEventListener('input', (e) => {
            this.currentTime = parseInt(e.target.value);
            this.updateTimeDisplay();
            this.drawTimeline();
        });

        // 播放控制
        this.playBtn.addEventListener('click', () => this.startPlayback());
        this.pauseBtn.addEventListener('click', () => this.pausePlayback());
        this.resetBtn.addEventListener('click', () => this.resetPlayback());

        // 左侧面板控制
        this.togglePanelBtn.addEventListener('click', () => this.togglePanel());
        this.addNodeBtn.addEventListener('click', () => this.showAddEventForm());

        // Canvas事件
        this.canvas.addEventListener('click', (e) => this.handleCanvasClick(e));
        this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('mouseup', () => this.handleMouseUp());
        this.canvas.addEventListener('mouseleave', () => this.handleMouseUp());

        // Canvas拖拽事件（从列表拖拽到时间轴）
        this.canvas.addEventListener('dragover', (e) => this.handleCanvasDragOver(e));
        this.canvas.addEventListener('drop', (e) => this.handleCanvasDrop(e));

        // 事件表单
        this.saveEventBtn.addEventListener('click', () => this.saveEvent());
        this.cancelEventBtn.addEventListener('click', () => this.cancelEvent());
    }

    updateTimeDisplay() {
        this.currentTimeDisplay.textContent = Math.round(this.currentTime);
        this.timeSlider.value = Math.round(this.currentTime);

        // 实时计算所有节点的充能状态
        this.updateAllCharges();
    }

    // 实时计算所有节点的充能状态
    updateAllCharges() {
        this.events.forEach(event => {
            const maxCharges = event.maxCharges || 1;
            const cooldownTime = event.activeTime + event.inactiveTime;

            // 计算节点已经完成的冷却周期数
            let completedCycles = 0;

            if (this.currentTime >= event.startTime) {
                // 基础消耗：时间到达起始时间后，充能-1
                let currentCharges = maxCharges - 1;

                // 计算从起始时间开始已经完成的冷却周期
                const timeSinceStart = this.currentTime - event.startTime;
                if (cooldownTime > 0) {
                    completedCycles = Math.floor(timeSinceStart / cooldownTime);
                    // 每个完成的冷却周期可以恢复1点充能
                    currentCharges = Math.min(maxCharges, currentCharges + completedCycles);
                }

                event.currentCharges = Math.max(0, currentCharges);
            } else {
                // 时间未到达起始时间，保持最大充能
                event.currentCharges = maxCharges;
            }
        });
    }

    drawTimeline() {
        const ctx = this.ctx;
        const canvas = this.canvas;
        const width = canvas.width;
        const height = canvas.height;

        // 清空画布
        ctx.clearRect(0, 0, width, height);

        // 绘制背景
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);

        // 绘制时间轴线
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(50, height - 50);
        ctx.lineTo(width - 50, height - 50);
        ctx.stroke();

        // 绘制时间刻度
        ctx.fillStyle = '#666';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';

        for (let i = 0; i <= this.totalDuration; i += 30) {
            const x = 50 + (i / this.totalDuration) * (width - 100);
            ctx.beginPath();
            ctx.moveTo(x, height - 50);
            ctx.lineTo(x, height - 40);
            ctx.stroke();

            ctx.fillText(`${i}s`, x, height - 25);
        }

        // 绘制当前时间指示器
        const currentX = 50 + (this.currentTime / this.totalDuration) * (width - 100);
        ctx.strokeStyle = '#ff0000';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(currentX, 20);
        ctx.lineTo(currentX, height - 50);
        ctx.stroke();

        // 绘制时间节点和范围
        this.events.forEach((event, index) => {
            this.drawEvent(event, index);
        });
    }

    drawEvent(event, index) {
        const ctx = this.ctx;
        const canvas = this.canvas;
        const width = canvas.width;
        const height = canvas.height;

        const startX = 50 + (event.startTime / this.totalDuration) * (width - 100);
        const activeEndX = 50 + ((event.startTime + event.activeTime) / this.totalDuration) * (width - 100);
        const inactiveEndX = 50 + ((event.startTime + event.activeTime + event.inactiveTime) / this.totalDuration) * (width - 100);
        const eventY = 50 + index * 40;

        // 绘制生效时间范围背景（正常颜色）
        const colors = ['#e3f2fd', '#f3e5f5', '#e8f5e8', '#fff3e0', '#fce4ec'];
        ctx.fillStyle = colors[index % colors.length];
        ctx.fillRect(startX, eventY - 15, activeEndX - startX, 30);

        // 绘制失效时间范围背景（灰色半透明）
        ctx.fillStyle = colors[index % colors.length] + '80'; // 添加透明度
        ctx.fillRect(activeEndX, eventY - 15, inactiveEndX - activeEndX, 30);

        // 绘制事件范围边框
        ctx.strokeStyle = '#2196f3';
        ctx.lineWidth = 2;
        ctx.strokeRect(startX, eventY - 15, inactiveEndX - startX, 30);

        // 绘制分隔线（生效时间和失效时间的边界）
        if (event.inactiveTime > 0) {
            ctx.strokeStyle = '#666';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(activeEndX, eventY - 15);
            ctx.lineTo(activeEndX, eventY + 15);
            ctx.stroke();
        }

        // 绘制事件节点
        ctx.fillStyle = this.selectedEvent === event ? '#ff5722' : '#2196f3';
        ctx.beginPath();
        ctx.arc(startX, eventY, 8, 0, 2 * Math.PI);
        ctx.fill();

        // 绘制事件名称（包含生效时间、失效时间和充能次数）
        ctx.fillStyle = '#333';
        ctx.font = '12px Arial';
        ctx.textAlign = 'left';
        const timeText = event.inactiveTime > 0 ?
            `${event.activeTime}s+${event.inactiveTime}s+${event.currentCharges || 0}` :
            `${event.activeTime}s+${event.currentCharges || 0}`;
        ctx.fillText(`${event.name}（${timeText}）`, startX + 15, eventY + 4);
    }

    // 时间轴点击处理方法
    handleCanvasClick(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // 检查是否点击了事件节点，如果是则不处理时间跳转
        const clickedEvent = this.getEventAtPosition(x, y);
        if (clickedEvent) {
            return; // 如果点击了事件节点，不跳转时间
        }

        // 如果正在播放，先暂停
        if (this.isPlaying) {
            this.pausePlayback();
        }

        // 计算点击位置对应的时间
        const timePosition = this.getTimeFromX(x);
        this.currentTime = Math.max(0, Math.min(this.totalDuration, timePosition));

        // 更新显示
        this.updateTimeDisplay();
        this.drawTimeline();
        this.updateEventList();
    }

    // 左侧面板控制方法
    togglePanel() {
        this.nodePanel.classList.toggle('collapsed');
        const isCollapsed = this.nodePanel.classList.contains('collapsed');
        this.togglePanelBtn.textContent = isCollapsed ? '▶' : '◀';
    }

    showAddEventForm() {
        this.formTitle.textContent = '添加时间节点';
        this.eventForm.style.display = 'block';
        this.eventStartTimeInput.value = '0.0'; // 默认起始时间
        this.eventNameInput.focus();
        this.editingEvent = null; // 标记为添加模式
    }

    showEditEventForm(event) {
        this.formTitle.textContent = '编辑时间节点';
        this.eventForm.style.display = 'block';
        this.eventNameInput.value = event.name;
        this.eventStartTimeInput.value = event.startTime.toFixed(1);
        this.eventActiveTimeInput.value = event.activeTime.toFixed(1);
        // 显示冷却时间 = 生效时间 + 失效时间
        const cooldownTime = event.activeTime + event.inactiveTime;
        this.eventCooldownTimeInput.value = cooldownTime.toFixed(1);
        this.eventMaxChargesInput.value = event.maxCharges || 1;
        this.eventNameInput.focus();
        this.editingEvent = event; // 标记为编辑模式
    }

    // 拖拽处理方法
    handleDragStart(e, event) {
        // 设置拖拽数据
        e.dataTransfer.setData('application/json', JSON.stringify({
            id: event.id,
            name: event.name
        }));
        e.dataTransfer.effectAllowed = 'copy';
    }

    handleCanvasDragOver(e) {
        e.preventDefault(); // 允许放置
        e.dataTransfer.dropEffect = 'copy';
    }

    handleCanvasDrop(e) {
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const timePosition = this.getTimeFromX(x);

        try {
            const eventData = JSON.parse(e.dataTransfer.getData('application/json'));
            if (eventData && eventData.id) {
                // 找到对应的节点并设置起始时间
                const event = this.events.find(ev => ev.id === eventData.id);
                if (event) {
                    const totalDuration = event.activeTime + event.inactiveTime;
                    event.startTime = Math.max(0, Math.min(this.totalDuration - totalDuration, timePosition));
                    this.saveEventsToStorage();
                    this.drawTimeline();
                    this.updateEventList();
                }
            }
        } catch (error) {
            console.warn('Failed to parse dropped event data:', error);
        }
    }

    handleMouseDown(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const event = this.getEventAtPosition(x, y);
        if (event) {
            this.selectedEvent = event;
            this.dragging = true;
            const eventX = 50 + (event.startTime / this.totalDuration) * (this.canvas.width - 100);
            this.dragOffset = x - eventX;
            this.drawTimeline();
        }
    }

    handleMouseMove(e) {
        if (!this.dragging || !this.selectedEvent) return;

        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const newTime = this.getTimeFromX(x - this.dragOffset);

        // 限制在有效范围内（总持续时间 = 生效时间 + 失效时间）
        const totalDuration = this.selectedEvent.activeTime + this.selectedEvent.inactiveTime;
        this.selectedEvent.startTime = Math.max(0, Math.min(this.totalDuration - totalDuration, newTime));
        this.drawTimeline();
    }

    handleMouseUp() {
        if (this.dragging) {
            this.saveEventsToStorage();
        }
        this.dragging = false;
    }

    getEventAtPosition(x, y) {
        for (let event of this.events) {
            const eventX = 50 + (event.startTime / this.totalDuration) * (this.canvas.width - 100);
            const eventY = 50 + this.events.indexOf(event) * 40;

            const distance = Math.sqrt((x - eventX) ** 2 + (y - eventY) ** 2);
            if (distance <= 10) {
                return event;
            }
        }
        return null;
    }

    getTimeFromX(x) {
        const width = this.canvas.width;
        const relativeX = x - 50;
        const totalWidth = width - 100;
        return (relativeX / totalWidth) * this.totalDuration;
    }

    showEventForm() {
        this.eventForm.style.display = 'block';
        // 设置默认起始时间为点击位置的时间
        this.eventStartTimeInput.value = this.pendingEventPosition.toFixed(1);
        this.eventNameInput.focus();
    }

    hideEventForm() {
        this.eventForm.style.display = 'none';
        this.eventNameInput.value = '';
        this.eventStartTimeInput.value = '';
        this.eventActiveTimeInput.value = '';
        this.eventCooldownTimeInput.value = '';
        this.eventMaxChargesInput.value = '';
        this.pendingEventPosition = null;
    }

    saveEvent() {
        const name = this.eventNameInput.value.trim();
        const startTime = parseFloat(this.eventStartTimeInput.value);
        const activeTime = parseFloat(this.eventActiveTimeInput.value);
        const cooldownTime = parseFloat(this.eventCooldownTimeInput.value);
        const maxCharges = parseInt(this.eventMaxChargesInput.value);

        if (!name || isNaN(startTime) || isNaN(activeTime) || activeTime <= 0) {
            alert('请输入有效的事件名称、起始时间和生效时间');
            return;
        }

        if (isNaN(cooldownTime) || cooldownTime < activeTime) {
            alert('冷却时间必须大于等于生效时间');
            return;
        }

        if (isNaN(maxCharges) || maxCharges < 1) {
            alert('最大充能次数必须大于等于1');
            return;
        }

        if (startTime < 0 || startTime >= this.totalDuration) {
            alert('起始时间必须在0到180秒之间');
            return;
        }

        // 计算失效时间 = 冷却时间 - 生效时间
        const inactiveTime = cooldownTime - activeTime;

        const totalDuration = activeTime + inactiveTime;
        if (startTime + totalDuration > this.totalDuration) {
            alert('事件总持续时间超出时间轴范围');
            return;
        }

        if (this.editingEvent) {
            // 编辑模式：更新现有事件
            this.editingEvent.name = name;
            this.editingEvent.startTime = startTime;
            this.editingEvent.activeTime = activeTime;
            this.editingEvent.inactiveTime = inactiveTime;
            this.editingEvent.maxCharges = maxCharges;
            // 重新初始化充能次数为最大值
            this.editingEvent.currentCharges = maxCharges;
            this.editingEvent.hasTriggered = false; // 重置触发标志
        } else {
            // 添加模式：创建新事件
            const event = {
                name: name,
                startTime: startTime,
                activeTime: activeTime,
                inactiveTime: inactiveTime,
                currentCharges: maxCharges, // 初始充能次数为最大值
                maxCharges: maxCharges,
                hasTriggered: false, // 是否已触发过充能减少
                id: Date.now()
            };
            this.events.push(event);
        }

        this.events.sort((a, b) => a.startTime - b.startTime);

        this.saveEventsToStorage();
        this.hideEventForm();
        this.drawTimeline();
        this.updateEventList();
    }

    cancelEvent() {
        this.hideEventForm();
    }

    updateEventList() {
        this.eventListContent.innerHTML = '';

        if (this.events.length === 0) {
            this.eventListContent.innerHTML = '<p style="color: #666; text-align: center;">暂无时间节点</p>';
            return;
        }

        this.events.forEach((event, index) => {
            const eventItem = document.createElement('div');
            eventItem.className = 'event-item';
            eventItem.draggable = true; // 启用拖拽
            eventItem.setAttribute('data-event-id', event.id);

            // 显示冷却时间 = 生效时间 + 失效时间
            const cooldownTime = event.activeTime + event.inactiveTime;
            const timeInfo = event.inactiveTime > 0 ?
                `生效时间: ${event.activeTime}s, 冷却时间: ${cooldownTime.toFixed(1)}s` :
                `生效时间: ${event.activeTime}s`;

            eventItem.innerHTML = `
                <div class="event-info">
                    <div class="event-name">${event.name}</div>
                    <div class="event-time">开始时间: ${event.startTime.toFixed(1)}s</div>
                    <div class="event-duration">${timeInfo}</div>
                    <div class="event-charges">充能: ${event.currentCharges || 0}/${event.maxCharges || 1}</div>
                </div>
                <div class="event-actions">
                    <button class="edit-btn" data-id="${event.id}">编辑</button>
                    <button class="delete-btn" data-id="${event.id}">删除</button>
                </div>
            `;

            // 绑定编辑事件
            const editBtn = eventItem.querySelector('.edit-btn');
            editBtn.addEventListener('click', () => this.showEditEventForm(event));

            // 绑定删除事件
            const deleteBtn = eventItem.querySelector('.delete-btn');
            deleteBtn.addEventListener('click', () => this.deleteEvent(event.id));

            // 绑定拖拽事件
            eventItem.addEventListener('dragstart', (e) => this.handleDragStart(e, event));

            this.eventListContent.appendChild(eventItem);
        });
    }

    deleteEvent(eventId) {
        this.events = this.events.filter(event => event.id !== eventId);
        if (this.selectedEvent && this.selectedEvent.id === eventId) {
            this.selectedEvent = null;
        }
        this.saveEventsToStorage();
        this.drawTimeline();
        this.updateEventList();
    }

    startPlayback() {
        if (this.isPlaying) return;

        this.isPlaying = true;
        this.playbackInterval = setInterval(() => {
            this.currentTime += 0.1; // 每100ms增加0.1秒

            if (this.currentTime >= this.totalDuration) {
                this.pausePlayback();
                this.currentTime = this.totalDuration;
            }

            this.updateTimeDisplay();
            this.drawTimeline();
            this.updateEventList(); // 更新列表显示充能状态
        }, 100);
    }



    pausePlayback() {
        this.isPlaying = false;
        if (this.playbackInterval) {
            clearInterval(this.playbackInterval);
            this.playbackInterval = null;
        }
    }

    resetPlayback() {
        this.pausePlayback();
        this.currentTime = 0;

        // 重置所有节点的充能状态
        this.events.forEach(event => {
            event.currentCharges = event.maxCharges || 1;
            event.hasTriggered = false;
            event.lastChargeTime = undefined;
        });

        this.updateTimeDisplay();
        this.drawTimeline();
        this.updateEventList();
    }

    loadEventsFromStorage() {
        try {
            const storedEvents = localStorage.getItem('timelineEvents');
            if (storedEvents) {
                this.events = JSON.parse(storedEvents);
            }
        } catch (error) {
            console.warn('Failed to load events from localStorage:', error);
            this.events = [];
        }
    }

    saveEventsToStorage() {
        try {
            localStorage.setItem('timelineEvents', JSON.stringify(this.events));
        } catch (error) {
            console.warn('Failed to save events to localStorage:', error);
        }
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    new TimelineTool();
});
