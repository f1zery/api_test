class CallsManager {
    constructor() {
        this.currentPage = 1;
        this.limit = 10;
        this.totalPages = 1;
        this.sortField = 'created_at';
        this.sortOrder = 'desc';
        this.autoRefreshInterval = null;
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadCalls();
        this.startAutoRefresh();
        console.log('CallsManager initialized');
    }

    bindEvents() {
        // Сортировка по колонкам
        document.querySelectorAll('[data-sort]').forEach(header => {
            header.addEventListener('click', (e) => {
                this.handleSort(e.target.closest('[data-sort]').dataset.sort);
            });
        });

        // Экспорт
        document.getElementById('export-csv')?.addEventListener('click', () => {
            this.exportToCSV();
        });

        // Автообновление
        document.getElementById('auto-refresh')?.addEventListener('change', (e) => {
            if (e.target.checked) {
                this.startAutoRefresh();
            } else {
                this.stopAutoRefresh();
            }
        });

        // Пагинация
        document.getElementById('calls-prev-page')?.addEventListener('click', () => {
            this.previousPage();
        });

        document.getElementById('calls-next-page')?.addEventListener('click', () => {
            this.nextPage();
        });

        // Ручное обновление
        document.addEventListener('keydown', (e) => {
            if (e.key === 'F5') {
                e.preventDefault();
                this.loadCalls();
            }
        });
    }

    handleSort(field) {
        if (this.sortField === field) {
            this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
        } else {
            this.sortField = field;
            this.sortOrder = 'asc';
        }
        
        this.updateSortIndicators();
        this.loadCalls();
    }

    updateSortIndicators() {
        // Сбрасываем все индикаторы
        document.querySelectorAll('[data-sort]').forEach(header => {
            header.classList.remove('sort-asc', 'sort-desc');
        });
        
        // Устанавливаем индикатор для текущего поля
        const currentHeader = document.querySelector(`[data-sort="${this.sortField}"]`);
        if (currentHeader) {
            currentHeader.classList.add(`sort-${this.sortOrder}`);
        }
    }

    startAutoRefresh() {
        this.stopAutoRefresh();
        this.autoRefreshInterval = setInterval(() => {
            this.loadCalls();
        }, 60000); // 60 секунд
        
        console.log('Auto-refresh started');
    }

    stopAutoRefresh() {
        if (this.autoRefreshInterval) {
            clearInterval(this.autoRefreshInterval);
            this.autoRefreshInterval = null;
        }
        console.log('Auto-refresh stopped');
    }

    async loadCalls() {
        this.showLoading();
        this.hideError();

        try {
            const params = {
                page: this.currentPage,
                limit: this.limit,
                sort: this.sortField,
                order: this.sortOrder
            };

            const response = await window.apiClient.getCalls(params);
            this.renderCalls(response.data);
            this.updatePagination(response.total);
            
        } catch (error) {
            this.showError('Ошибка загрузки журнала звонков: ' + error.message);
            console.error('Failed to load calls:', error);
        }
    }

    renderCalls(calls) {
        const tbody = document.getElementById('calls-table-body');
        if (!tbody) return;

        if (calls.length === 0) {
            tbody.innerHTML = this.getEmptyState();
            return;
        }

        tbody.innerHTML = calls.map(call => `
            <tr class="call-row call-type-${call.call_type}" data-id="${call.id}">
                <td class="call-id">${call.id}</td>
                <td class="call-date">${this.formatDateTime(call.created_at)}</td>
                <td class="call-number">${this.formatPhone(call.caller_number)}</td>
                <td class="call-number">${this.formatPhone(call.called_number)}</td>
                <td class="call-duration">${this.formatDuration(call.duration)}</td>
                <td class="call-wait-time">${this.formatDuration(call.wait_time)}</td>
                <td class="call-status">
                    <span class="status-badge status-${call.status}">
                        ${this.getStatusText(call.status)}
                    </span>
                </td>
                <td class="call-dispatcher">${call.dispatcher_name || 'Система'}</td>
                <td class="call-actions">
                    <button class="btn-small" onclick="callsManager.viewCallDetails(${call.id})">
                        Детали
                    </button>
                    ${call.status === 'completed' ? `
                    <button class="btn-small" onclick="callsManager.createAppealFromCall(${call.id})">
                        Создать обращение
                    </button>
                    ` : ''}
                </td>
            </tr>
        `).join('');
    }

    getEmptyState() {
        return `
            <tr>
                <td colspan="9" class="empty-state-cell">
                    <div class="empty-state">
                        <h3>Звонков не найдено</h3>
                        <p>Журнал звонков пуст</p>
                    </div>
                </td>
            </tr>
        `;
    }

    async viewCallDetails(id) {
        try {
            const call = await window.apiClient.getCall(id);
            this.showCallDetails(call);
        } catch (error) {
            this.showError('Ошибка загрузки деталей звонка: ' + error.message);
        }
    }

    showCallDetails(call) {
        const details = `
            Детали звонка #${call.id}:
            - Номер: ${this.formatPhone(call.caller_number)}
            - Время: ${this.formatDateTime(call.created_at)}
            - Длительность: ${this.formatDuration(call.duration)}
            - Статус: ${this.getStatusText(call.status)}
            - Тип: ${call.call_type === 'incoming' ? 'Входящий' : 'Исходящий'}
        `;
        
        alert(details);
    }

    createAppealFromCall(callId) {
        // В реальном приложении здесь будет открытие формы создания обращения
        // с предзаполненным номером телефона
        console.log('Creating appeal from call:', callId);
        
        if (window.appealsManager) {
            // Находим звонок по ID (в реальном приложении - запрос к API)
            const callRow = document.querySelector(`.call-row[data-id="${callId}"]`);
            if (callRow) {
                const phone = callRow.querySelector('.call-number').textContent;
                window.appealsManager.showCreateForm({ phone: phone.trim() });
            }
        }
    }

    async exportToCSV() {
        try {
            this.showSuccess('Начинаем экспорт данных...');
            
            // Получаем все данные для экспорта
            const response = await window.apiClient.getCalls({ limit: 1000 });
            const csv = this.convertToCSV(response.data);
            this.downloadCSV(csv, `calls_export_${new Date().toISOString().split('T')[0]}.csv`);
            
            this.showSuccess('Экспорт завершен успешно!');
        } catch (error) {
            this.showError('Ошибка экспорта: ' + error.message);
        }
    }

    convertToCSV(calls) {
        const headers = ['ID', 'Дата/время', 'Номер заявителя', 'Номер назначения', 'Длительность', 'Ожидание', 'Статус', 'Диспетчер', 'Тип звонка'];
        const rows = calls.map(call => [
            call.id,
            this.formatDateTime(call.created_at),
            call.caller_number,
            call.called_number,
            call.duration,
            call.wait_time,
            this.getStatusText(call.status),
            call.dispatcher_name || 'Система',
            call.call_type === 'incoming' ? 'Входящий' : 'Исходящий'
        ]);

        return [headers, ...rows]
            .map(row => row.map(field => `"${field}"`).join(','))
            .join('\n');
    }

    downloadCSV(csv, filename) {
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    previousPage() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.loadCalls();
        }
    }

    nextPage() {
        if (this.currentPage < this.totalPages) {
            this.currentPage++;
            this.loadCalls();
        }
    }

    updatePagination(total) {
        this.totalPages = Math.ceil(total / this.limit);
        
        const pageInfo = document.getElementById('calls-page-info');
        const prevBtn = document.getElementById('calls-prev-page');
        const nextBtn = document.getElementById('calls-next-page');
        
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
        const loading = document.getElementById('calls-loading');
        const tableBody = document.getElementById('calls-table-body');
        
        if (loading) loading.style.display = 'flex';
        if (tableBody) tableBody.innerHTML = '';
    }

    hideLoading() {
        const loading = document.getElementById('calls-loading');
        if (loading) loading.style.display = 'none';
    }

    showError(message) {
        this.hideLoading();
        const errorContainer = document.getElementById('calls-error');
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
        const errorContainer = document.getElementById('calls-error');
        if (errorContainer) {
            errorContainer.classList.add('hidden');
        }
    }

    showSuccess(message) {
        alert('✅ ' + message);
    }

    // Вспомогательные методы
    getStatusText(status) {
        const statuses = {
            completed: 'Завершён',
            missed: 'Пропущен',
            failed: 'Неудачный',
            in_progress: 'В процессе'
        };
        return statuses[status] || status;
    }

    formatDateTime(dateString) {
        return new Date(dateString).toLocaleString('ru-RU');
    }

    formatDuration(seconds) {
        if (!seconds) return '00:00';
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    formatPhone(phone) {
        return phone.replace(/(\d{1})(\d{3})(\d{3})(\d{2})(\d{2})/, '+$1 ($2) $3-$4-$5');
    }
}

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
    window.callsManager = new CallsManager();
});