class TimelineTool {
    constructor() {
        this.canvas = document.getElementById('timeline-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.timeSlider = document.getElementById('time-slider');
        this.currentTimeDisplay = document.getElementById('current-time');
        this.playBtn = document.getElementById('play-btn');
        this.pauseBtn = document.getElementById('pause-btn');
        this.resetBtn = document.getElementById('reset-btn');

        // 事件表单相关
        this.eventForm = document.getElementById('event-form');
        this.eventNameInput = document.getElementById('event-name');
        this.eventStartTimeInput = document.getElementById('event-start-time');
        this.eventActiveTimeInput = document.getElementById('event-active-time');
        this.eventInactiveTimeInput = document.getElementById('event-inactive-time');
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

        // Canvas事件
        this.canvas.addEventListener('click', (e) => this.handleCanvasClick(e));
        this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('mouseup', () => this.handleMouseUp());
        this.canvas.addEventListener('mouseleave', () => this.handleMouseUp());

        // 事件表单
        this.saveEventBtn.addEventListener('click', () => this.saveEvent());
        this.cancelEventBtn.addEventListener('click', () => this.cancelEvent());
    }

    updateTimeDisplay() {
        this.currentTimeDisplay.textContent = Math.round(this.currentTime);
        this.timeSlider.value = Math.round(this.currentTime);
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

        // 绘制事件名称（包含生效时间和失效时间）
        ctx.fillStyle = '#333';
        ctx.font = '12px Arial';
        ctx.textAlign = 'left';
        const timeText = event.inactiveTime > 0 ?
            `${event.activeTime}s+${event.inactiveTime}s` :
            `${event.activeTime}s`;
        ctx.fillText(`${event.name}（${timeText}）`, startX + 15, eventY + 4);
    }

    handleCanvasClick(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // 检查是否点击了事件节点
        const clickedEvent = this.getEventAtPosition(x, y);
        if (clickedEvent) {
            this.selectedEvent = clickedEvent;
            this.drawTimeline();
            return;
        }

        // 如果没有点击事件节点，准备添加新事件
        const timePosition = this.getTimeFromX(x);
        if (timePosition >= 0 && timePosition <= this.totalDuration) {
            this.pendingEventPosition = timePosition;
            this.showEventForm();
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
        this.eventInactiveTimeInput.value = '';
        this.pendingEventPosition = null;
    }

    saveEvent() {
        const name = this.eventNameInput.value.trim();
        const startTime = parseFloat(this.eventStartTimeInput.value);
        const activeTime = parseFloat(this.eventActiveTimeInput.value);
        const inactiveTime = parseFloat(this.eventInactiveTimeInput.value);

        if (!name || isNaN(startTime) || isNaN(activeTime) || activeTime <= 0) {
            alert('请输入有效的事件名称、起始时间和生效时间');
            return;
        }

        if (isNaN(inactiveTime) || inactiveTime < 0) {
            alert('失效时间必须大于等于0');
            return;
        }

        if (startTime < 0 || startTime >= this.totalDuration) {
            alert('起始时间必须在0到180秒之间');
            return;
        }

        const totalDuration = activeTime + inactiveTime;
        if (startTime + totalDuration > this.totalDuration) {
            alert('事件总持续时间超出时间轴范围');
            return;
        }

        const event = {
            name: name,
            startTime: startTime,
            activeTime: activeTime,
            inactiveTime: inactiveTime,
            id: Date.now()
        };

        this.events.push(event);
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

            const timeInfo = event.inactiveTime > 0 ?
                `生效时间: ${event.activeTime}s, 失效时间: ${event.inactiveTime}s` :
                `生效时间: ${event.activeTime}s`;

            eventItem.innerHTML = `
                <div class="event-info">
                    <div class="event-name">${event.name}</div>
                    <div class="event-time">开始时间: ${event.startTime.toFixed(1)}s</div>
                    <div class="event-duration">${timeInfo}</div>
                </div>
                <div class="event-actions">
                    <button class="delete-btn" data-id="${event.id}">删除</button>
                </div>
            `;

            // 绑定删除事件
            const deleteBtn = eventItem.querySelector('.delete-btn');
            deleteBtn.addEventListener('click', () => this.deleteEvent(event.id));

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
        this.updateTimeDisplay();
        this.drawTimeline();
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
