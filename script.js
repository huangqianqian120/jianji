class TodoApp {
    constructor() {
        this.todos = JSON.parse(localStorage.getItem('todos')) || [];
        this.currentFilter = 'all';
        this.editingId = null;
        
        this.initElements();
        this.bindEvents();
        this.render();
    }
    
    initElements() {
        this.todoInput = document.getElementById('todoInput');
        this.deadlineInput = document.getElementById('deadlineInput');
        this.addBtn = document.getElementById('addBtn');
        this.todoList = document.getElementById('todoList');
        this.emptyState = document.getElementById('emptyState');
        this.filterBtns = document.querySelectorAll('.filter-btn');
        this.totalCount = document.getElementById('totalCount');
        this.completedCount = document.getElementById('completedCount');
        this.activeCount = document.getElementById('activeCount');
        this.clearCompleted = document.getElementById('clearCompleted');
    }
    
    bindEvents() {
        // 添加待办事项
        this.addBtn.addEventListener('click', () => this.addTodo());
        this.todoInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTodo();
        });
        
        // 筛选按钮
        this.filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.setFilter(e.target.dataset.filter);
            });
        });
        
        // 清除已完成
        this.clearCompleted.addEventListener('click', () => this.clearCompletedTodos());
        
        // 输入框实时验证
        this.todoInput.addEventListener('input', () => {
            const value = this.todoInput.value.trim();
            this.addBtn.style.opacity = value ? '1' : '0.5';
        });
    }
    
    addTodo() {
        const text = this.todoInput.value.trim();
        if (!text) {
            this.showNotification('请输入待办事项内容', 'error');
            return;
        }
        
        if (text.length > 100) {
            this.showNotification('待办事项内容不能超过100个字符', 'error');
            return;
        }
        
        const deadline = this.deadlineInput.value;
        
        const todo = {
            id: Date.now(),
            text: text,
            completed: false,
            createdAt: new Date().toISOString(),
            deadline: deadline || null
        };
        
        this.todos.unshift(todo);
        this.todoInput.value = '';
        this.deadlineInput.value = '';
        this.addBtn.style.opacity = '0.5';
        this.saveTodos();
        this.render();
        this.showNotification('待办事项添加成功！', 'success');
    }
    
    deleteTodo(id) {
        if (confirm('确定要删除这个待办事项吗？')) {
            this.todos = this.todos.filter(todo => todo.id !== id);
            this.saveTodos();
            this.render();
            this.showNotification('待办事项已删除', 'info');
        }
    }
    
    toggleTodo(id) {
        const todo = this.todos.find(todo => todo.id === id);
        if (todo) {
            todo.completed = !todo.completed;
            todo.completedAt = todo.completed ? new Date().toISOString() : null;
            this.saveTodos();
            this.render();
            
            const message = todo.completed ? '任务已完成！' : '任务已标记为未完成';
            this.showNotification(message, 'success');
        }
    }
    
    editTodo(id) {
        const todo = this.todos.find(todo => todo.id === id);
        if (!todo) return;
        
        this.editingId = id;
        this.render();
        
        // 聚焦到编辑输入框
        setTimeout(() => {
            const editInput = document.querySelector('.edit-input');
            if (editInput) {
                editInput.focus();
                editInput.select();
            }
        }, 100);
    }
    
    saveEdit(id, newText) {
        const text = newText.trim();
        if (!text) {
            this.showNotification('待办事项内容不能为空', 'error');
            return;
        }
        
        if (text.length > 100) {
            this.showNotification('待办事项内容不能超过100个字符', 'error');
            return;
        }
        
        const todo = this.todos.find(todo => todo.id === id);
        if (todo) {
            todo.text = text;
            todo.updatedAt = new Date().toISOString();
            this.editingId = null;
            this.saveTodos();
            this.render();
            this.showNotification('待办事项已更新', 'success');
        }
    }
    
    cancelEdit() {
        this.editingId = null;
        this.render();
    }
    
    setFilter(filter) {
        this.currentFilter = filter;
        
        // 更新筛选按钮状态
        this.filterBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.filter === filter);
        });
        
        this.render();
    }
    
    clearCompletedTodos() {
        const completedCount = this.todos.filter(todo => todo.completed).length;
        if (completedCount === 0) {
            this.showNotification('没有已完成的待办事项', 'info');
            return;
        }
        
        if (confirm(`确定要清除 ${completedCount} 个已完成的待办事项吗？`)) {
            this.todos = this.todos.filter(todo => !todo.completed);
            this.saveTodos();
            this.render();
            this.showNotification(`已清除 ${completedCount} 个已完成的待办事项`, 'success');
        }
    }
    
    getFilteredTodos() {
        switch (this.currentFilter) {
            case 'active':
                return this.todos.filter(todo => !todo.completed);
            case 'completed':
                return this.todos.filter(todo => todo.completed);
            default:
                return this.todos;
        }
    }
    
    render() {
        const filteredTodos = this.getFilteredTodos();
        
        // 渲染待办事项列表
        if (filteredTodos.length === 0) {
            this.todoList.classList.add('hidden');
            this.emptyState.classList.remove('hidden');
        } else {
            this.todoList.classList.remove('hidden');
            this.emptyState.classList.add('hidden');
            
            this.todoList.innerHTML = filteredTodos.map(todo => 
                this.createTodoElement(todo)
            ).join('');
            
            // 绑定事件
            this.bindTodoEvents();
        }
        
        // 更新统计信息
        this.updateStats();
    }
    
    createTodoElement(todo) {
        const isEditing = this.editingId === todo.id;
        const deadlineText = this.formatDeadline(todo.deadline);
        
        return `
            <li class="todo-item ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
                <div class="todo-checkbox ${todo.completed ? 'checked' : ''}" data-action="toggle"></div>
                <div class="todo-content">
                    ${isEditing ? 
                        `<input type="text" class="edit-input" value="${this.escapeHtml(todo.text)}" data-action="save-edit" maxlength="100">` :
                        `<span class="todo-text">${this.escapeHtml(todo.text)}</span>`
                    }
                    ${deadlineText ? deadlineText : ''}
                </div>
                <div class="todo-actions">
                    ${isEditing ? 
                        `<button class="action-btn edit-btn" data-action="save-edit" title="保存">
                            <i class="fas fa-check"></i>
                        </button>
                        <button class="action-btn delete-btn" data-action="cancel-edit" title="取消">
                            <i class="fas fa-times"></i>
                        </button>` :
                        `<button class="action-btn edit-btn" data-action="edit" title="编辑">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn delete-btn" data-action="delete" title="删除">
                            <i class="fas fa-trash"></i>
                        </button>`
                    }
                </div>
            </li>
        `;
    }
    
    bindTodoEvents() {
        this.todoList.addEventListener('click', (e) => {
            const todoItem = e.target.closest('.todo-item');
            if (!todoItem) return;
            
            const id = parseInt(todoItem.dataset.id);
            const action = e.target.closest('[data-action]')?.dataset.action;
            
            switch (action) {
                case 'toggle':
                    this.toggleTodo(id);
                    break;
                case 'edit':
                    this.editTodo(id);
                    break;
                case 'delete':
                    this.deleteTodo(id);
                    break;
                case 'save-edit':
                    const editInput = todoItem.querySelector('.edit-input');
                    if (editInput) {
                        this.saveEdit(id, editInput.value);
                    }
                    break;
                case 'cancel-edit':
                    this.cancelEdit();
                    break;
            }
        });
        
        // 编辑输入框事件
        this.todoList.addEventListener('keypress', (e) => {
            if (e.target.classList.contains('edit-input') && e.key === 'Enter') {
                const todoItem = e.target.closest('.todo-item');
                const id = parseInt(todoItem.dataset.id);
                this.saveEdit(id, e.target.value);
            }
        });
        
        this.todoList.addEventListener('keydown', (e) => {
            if (e.target.classList.contains('edit-input') && e.key === 'Escape') {
                this.cancelEdit();
            }
        });
    }
    
    updateStats() {
        const total = this.todos.length;
        const completed = this.todos.filter(todo => todo.completed).length;
        const active = total - completed;
        
        this.totalCount.textContent = `总计: ${total}`;
        this.completedCount.textContent = `已完成: ${completed}`;
        this.activeCount.textContent = `待完成: ${active}`;
        
        // 更新清除按钮状态
        this.clearCompleted.disabled = completed === 0;
    }
    
    saveTodos() {
        localStorage.setItem('todos', JSON.stringify(this.todos));
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    formatDeadline(deadline) {
        if (!deadline) return null;
        
        const deadlineDate = new Date(deadline);
        const now = new Date();
        const diffTime = deadlineDate - now;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        const options = {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        };
        
        const formattedDate = deadlineDate.toLocaleDateString('zh-CN', options);
        let cssClass = '';
        let text = '';
        
        if (diffDays < 0) {
            cssClass = 'overdue';
            text = `已过期 ${formattedDate}`;
        } else if (diffDays === 0) {
            cssClass = 'due-today';
            text = `今天 ${formattedDate}`;
        } else if (diffDays === 1) {
            cssClass = 'due-soon';
            text = `明天 ${formattedDate}`;
        } else {
            text = formattedDate;
        }
        
        return `<span class="todo-deadline ${cssClass}"><i class="fas fa-clock"></i> ${text}</span>`;
    }
    
    showNotification(message, type = 'info') {
        // 创建通知元素
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <i class="fas fa-${this.getNotificationIcon(type)}"></i>
            <span>${message}</span>
        `;
        
        // 添加样式
        Object.assign(notification.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '12px 20px',
            borderRadius: '8px',
            color: 'white',
            fontSize: '14px',
            fontWeight: '500',
            zIndex: '1000',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            minWidth: '200px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            transform: 'translateX(100%)',
            transition: 'transform 0.3s ease',
            background: this.getNotificationColor(type)
        });
        
        document.body.appendChild(notification);
        
        // 显示动画
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);
        
        // 自动隐藏
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }
    
    getNotificationIcon(type) {
        const icons = {
            success: 'check-circle',
            error: 'exclamation-circle',
            info: 'info-circle',
            warning: 'exclamation-triangle'
        };
        return icons[type] || 'info-circle';
    }
    
    getNotificationColor(type) {
        const colors = {
            success: 'linear-gradient(135deg, #6b46c1, #553c9a)',
            error: 'linear-gradient(135deg, #f44336, #da190b)',
            info: 'linear-gradient(135deg, #6b46c1, #553c9a)',
            warning: 'linear-gradient(135deg, #ff9800, #e68900)'
        };
        return colors[type] || colors.info;
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    new TodoApp();
});

// 添加一些键盘快捷键
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + / 聚焦到输入框
    if ((e.ctrlKey || e.metaKey) && e.key === '/') {
        e.preventDefault();
        document.getElementById('todoInput').focus();
    }
});