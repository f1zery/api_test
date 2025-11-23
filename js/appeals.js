class AppealsManager {
    constructor() {
        this.currentPage = 1;
        this.limit = 10;
        this.totalPages = 1;
        this.filters = {
            search: '',
            status: '',
            priority: ''
        };
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadAppeals();
        console.log('AppealsManager initialized');
    }

    bindEvents() {
        // Кнопка создания обращения
        document.getElementById('create-appeal-btn')?.addEventListener('click', () => {
            this.showCreateForm();
        });

        // Поиск
        document.getElementById('search-appeals')?.addEventListener('input', (e) => {
            this.filters.search = e.target.value;
            this.debouncedSearch();
        });

        // Фильтры
        document.getElementById('filter-status')?.addEventListener('change', (e) => {
            this.filters.status = e.target.value;
            this.loadAppeals();
        });

        document.getElementById('filter-priority')?.addEventListener('change', (e) => {
            this.filters.priority = e.target.value;
            this.loadAppeals();
        });

        // Сброс фильтров
        document.getElementById('clear-filters')?.addEventListener('click', () => {
            this.clearFilters();
        });

        // Пагинация
        document.getElementById('prev-page')?.addEventListener('click', () => {
            this.previousPage();
        });

        document.getElementById('next-page')?.addEventListener('click', () => {
            this.nextPage();
        });

        // Закрытие модалки
        document.addEventListener('click', (e) => {
            if (e.target.id === 'create-appeal-modal') {
                this.hideForm();
            }
        });
    }

    debouncedSearch() {
        clearTimeout(this.searchTimeout);
        this.searchTimeout = setTimeout(() => {
            this.currentPage = 1;
            this.loadAppeals();
        }, 500);
    }

    clearFilters() {
        this.filters = {
            search: '',
            status: '',
            priority: ''
        };
        
        document.getElementById('search-appeals').value = '';
        document.getElementById('filter-status').value = '';
        document.getElementById('filter-priority').value = '';
        
        this.loadAppeals();
    }

    async loadAppeals() {
        this.showLoading();
        this.hideError();

        try {
            const params = {
                page: this.currentPage,
                limit: this.limit,
                ...this.filters
            };

            // Удаляем пустые параметры
            Object.keys(params).forEach(key => {
                if (params[key] === '') {
                    delete params[key];
                }
            });

            const response = await window.apiClient.getAppeals(params);
            this.renderAppeals(response.data);
            this.updatePagination(response.total);
            
        } catch (error) {
            this.showError('Ошибка загрузки обращений: ' + error.message);
            console.error('Failed to load appeals:', error);
        }
    }

    renderAppeals(appeals) {
        const container = document.getElementById('appeals-list');
        if (!container) return;

        if (appeals.length === 0) {
            container.innerHTML = this.getEmptyState();
            return;
        }

        container.innerHTML = appeals.map(appeal => `
            <div class="appeal-item" data-id="${appeal.id}">
                <div class="appeal-header">
                    <span class="appeal-id">#${appeal.id}</span>
                    <div class="badges">
                        <span class="priority-badge priority-${appeal.priority}">
                            ${this.getPriorityText(appeal.priority)}
                        </span>
                        <span class="status-badge status-${appeal.status}">
                            ${this.getStatusText(appeal.status)}
                        </span>
                    </div>
                </div>
                
                <div class="appeal-body">
                    <div class="appeal-main-info">
                        <div class="appeal-phone">📞 ${this.formatPhone(appeal.phone)}</div>
                        <div class="appeal-caller">👤 ${appeal.caller_name || 'Не указан'}</div>
                    </div>
                    <div class="appeal-address">🏠 ${appeal.address}</div>
                    <div class="appeal-description">
                        <strong>Описание:</strong> ${appeal.description}
                    </div>
                    <div class="appeal-meta">
                        <span class="appeal-type">Тип: ${appeal.type}</span>
                    </div>
                </div>
                
                <div class="appeal-footer">
                    <span class="appeal-date">${this.formatDate(appeal.created_at)}</span>
                    <span class="appeal-dispatcher">${appeal.dispatcher_name || 'Не назначен'}</span>
                </div>
                
                <div class="appeal-actions">
                    <button class="btn-small" onclick="appealsManager.editAppeal(${appeal.id})">
                        Редактировать
                    </button>
                    <button class="btn-small btn-danger" onclick="appealsManager.deleteAppeal(${appeal.id})">
                        Удалить
                    </button>
                </div>
            </div>
        `).join('');
    }

    getEmptyState() {
        const hasFilters = Object.values(this.filters).some(value => value !== '');
        
        if (hasFilters) {
            return `
                <div class="empty-state">
                    <h3>Обращений не найдено</h3>
                    <p>Попробуйте изменить параметры поиска или <button class="btn-link" onclick="appealsManager.clearFilters()">сбросить фильтры</button></p>
                </div>
            `;
        }
        
        return `
            <div class="empty-state">
                <h3>Обращений пока нет</h3>
                <p>Создайте первое обращение, нажав кнопку "Новое обращение"</p>
            </div>
        `;
    }

    showCreateForm(prefillData = {}) {
        // В реальной реализации здесь будет открытие модального окна
        console.log('Opening create form with prefill:', prefillData);
        
        // Создаем тестовое обращение для демонстрации
        const testAppeal = {
            phone: prefillData.phone || "+79160000000",
            address: "ул. Тестовая, д. 1",
            description: "Тестовое обращение, созданное через форму",
            type: "Техническая",
            priority: "medium"
        };
        
        this.createAppeal(testAppeal);
    }

    async createAppeal(appealData) {
        try {
            const result = await window.apiClient.createAppeal(appealData);
            this.showSuccess('Обращение успешно создано!');
            this.loadAppeals(); // Перезагружаем список
        } catch (error) {
            this.showError('Ошибка создания обращения: ' + error.message);
        }
    }

    async editAppeal(id) {
        console.log('Editing appeal:', id);
        // В реальной реализации здесь будет открытие формы редактирования
        this.showSuccess(`Редактирование обращения #${id}`);
    }

    async deleteAppeal(id) {
        if (confirm(`Вы уверены, что хотите удалить обращение #${id}?`)) {
            try {
                await window.apiClient.deleteAppeal(id);
                this.showSuccess('Обращение удалено');
                this.loadAppeals();
            } catch (error) {
                this.showError('Ошибка удаления обращения: ' + error.message);
            }
        }
    }

    previousPage() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.loadAppeals();
        }
    }

    nextPage() {
        if (this.currentPage < this.totalPages) {
            this.currentPage++;
            this.loadAppeals();
        }
    }

    updatePagination(total) {
        this.totalPages = Math.ceil(total / this.limit);
        
        const pageInfo = document.getElementById('page-info');
        const prevBtn = document.getElementById('prev-page');
        const nextBtn = document.getElementById('next-page');
        
        if (pageInfo) {
            pageInfo.textContent = `Страница ${this.currentPage} из ${this.totalPages}`;
        }
        
        if (prevBtn) {
            prevBtn.disabled = this.currentPage === 1;
        }
        
        if (nextBtn) {
            nextBtn.disabled = this.currentPage === this.totalPages;
        }
    }

    showLoading() {
        const loading = document.getElementById('loading-indicator');
        const list = document.getElementById('appeals-list');
        
        if (loading) loading.style.display = 'flex';
        if (list) list.innerHTML = '';
    }

    hideLoading() {
        const loading = document.getElementById('loading-indicator');
        if (loading) loading.style.display = 'none';
    }

    showError(message) {
        this.hideLoading();
        const errorContainer = document.getElementById('error-message');
        if (errorContainer) {
            errorContainer.innerHTML = `
                <div class="error-content">
                    <strong>Ошибка:</strong> ${message}
                    <button class="error-close" onclick="this.parentElement.parentElement.classList.add('hidden')">×</button>
                </div>
            `;
            errorContainer.classList.remove('hidden');
        }
    }

    hideError() {
        const errorContainer = document.getElementById('error-message');
        if (errorContainer) {
            errorContainer.classList.add('hidden');
        }
    }

    showSuccess(message) {
        // Временное решение - alert, в реальном приложении можно сделать toast
        alert('✅ ' + message);
    }

    // Вспомогательные методы
    getPriorityText(priority) {
        const priorities = { 
            low: 'Низкий', 
            medium: 'Средний', 
            high: 'Высокий' 
        };
        return priorities[priority] || priority;
    }

    getStatusText(status) {
        const statuses = { 
            new: 'Новое', 
            in_progress: 'В работе', 
            completed: 'Завершено' 
        };
        return statuses[status] || status;
    }

    formatDate(dateString) {
        return new Date(dateString).toLocaleString('ru-RU');
    }

    formatPhone(phone) {
        return phone.replace(/(\d{1})(\d{3})(\d{3})(\d{2})(\d{2})/, '+$1 ($2) $3-$4-$5');
    }
}

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
    window.appealsManager = new AppealsManager();
});