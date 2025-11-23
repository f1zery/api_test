class APIClient {
    constructor(baseURL = '') {
        this.baseURL = baseURL;
        this.authToken = null;
        this.defaultHeaders = {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        };
    }

    setBaseURL(url) {
        this.baseURL = url;
    }

    setAuthToken(token) {
        this.authToken = token;
        if (token) {
            this.defaultHeaders['Authorization'] = `Bearer ${token}`;
        } else {
            delete this.defaultHeaders['Authorization'];
        }
    }

    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            headers: { ...this.defaultHeaders, ...options.headers },
            ...options
        };

        if (options.body) {
            config.body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
        }

        try {
            console.log(`API Request: ${config.method || 'GET'} ${url}`);
            
            const response = await fetch(url, config);
            
            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`HTTP ${response.status}: ${errorText}`);
            }
            
            const data = await response.json();
            console.log(`API Response:`, data);
            return data;
            
        } catch (error) {
            console.error('API request failed:', error);
            throw new Error(`Network error: ${error.message}`);
        }
    }

    // ==================== ОБРАЩЕНИЯ ====================
    
    async getAppeals(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const endpoint = `/v2/appeals${queryString ? `?${queryString}` : ''}`;
        return this.request(endpoint);
    }

    async getAppeal(id) {
        return this.request(`/v2/appeals/${id}`);
    }

    async createAppeal(appealData) {
        return this.request('/v2/appeals', {
            method: 'POST',
            body: JSON.stringify(appealData)
        });
    }

    async updateAppeal(id, appealData) {
        return this.request(`/v2/appeals/${id}`, {
            method: 'PUT',
            body: JSON.stringify(appealData)
        });
    }

    async deleteAppeal(id) {
        return this.request(`/v2/appeals/${id}`, {
            method: 'DELETE'
        });
    }

    // ==================== ЗВОНКИ ====================
    
    async getCalls(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const endpoint = `/v2/calls${queryString ? `?${queryString}` : ''}`;
        return this.request(endpoint);
    }

    async getCall(id) {
        return this.request(`/v2/calls/${id}`);
    }

    async createCall(callData) {
        return this.request('/v2/calls', {
            method: 'POST',
            body: JSON.stringify(callData)
        });
    }

    async updateCall(id, callData) {
        return this.request(`/v2/calls/${id}`, {
            method: 'PUT',
            body: JSON.stringify(callData)
        });
    }

    // ==================== УТИЛИТЫ ====================
    
    async healthCheck() {
        try {
            await this.request('/health');
            return true;
        } catch {
            return false;
        }
    }
}

// Мок-данные для разработки
class MockAPIClient {
    constructor() {
        this.delay = 500;
        this.mockAppeals = this.generateMockAppeals();
        this.mockCalls = this.generateMockCalls();
    }

    generateMockAppeals() {
        return {
            data: [
                {
                    id: 1001,
                    phone: "+79161234567",
                    address: "ул. Ленина, д. 10, кв. 5",
                    description: "Протечка воды в подъезде на 3 этаже. Сильный поток воды из потолка.",
                    type: "Авария",
                    priority: "high",
                    status: "new",
                    created_at: "2024-01-15T10:30:00Z",
                    dispatcher_name: "Иванов И.И.",
                    caller_name: "Петрова Мария Сергеевна"
                },
                {
                    id: 1002,
                    phone: "+79167654321",
                    address: "пр. Мира, д. 25, подъезд 2",
                    description: "Не горит свет в подъезде, темно, опасно передвигаться",
                    type: "Электрика",
                    priority: "medium",
                    status: "in_progress",
                    created_at: "2024-01-15T09:15:00Z",
                    dispatcher_name: "Петров А.В.",
                    caller_name: "Сидоров Алексей"
                },
                {
                    id: 1003,
                    phone: "+79165557788",
                    address: "ул. Садовая, д. 15, кв. 12",
                    description: "Запах газа в подвале. Срочно требуется проверка",
                    type: "Авария",
                    priority: "high",
                    status: "new",
                    created_at: "2024-01-15T08:45:00Z",
                    dispatcher_name: null,
                    caller_name: "Козлова Анна"
                }
            ],
            total: 3,
            page: 1,
            limit: 20
        };
    }

    generateMockCalls() {
        return {
            data: [
                {
                    id: 2001,
                    created_at: "2024-01-15T10:30:00Z",
                    caller_number: "+79161234567",
                    called_number: "+78001234567",
                    duration: 180,
                    wait_time: 15,
                    status: "completed",
                    dispatcher_name: "Иванов И.И.",
                    call_type: "incoming"
                },
                {
                    id: 2002,
                    created_at: "2024-01-15T10:25:00Z",
                    caller_number: "+79167654321",
                    called_number: "+78001234567",
                    duration: 0,
                    wait_time: 30,
                    status: "missed",
                    dispatcher_name: "Петров А.В.",
                    call_type: "incoming"
                },
                {
                    id: 2003,
                    created_at: "2024-01-15T10:15:00Z",
                    caller_number: "+78001234567",
                    called_number: "+79169998877",
                    duration: 245,
                    wait_time: 5,
                    status: "completed",
                    dispatcher_name: "Иванов И.И.",
                    call_type: "outgoing"
                }
            ],
            total: 3,
            page: 1,
            limit: 20
        };
    }

    async simulateDelay() {
        return new Promise(resolve => setTimeout(resolve, this.delay));
    }

    async getAppeals(params = {}) {
        await this.simulateDelay();
        console.log('Mock: getAppeals', params);
        
        let data = JSON.parse(JSON.stringify(this.mockAppeals));
        
        // Фильтрация по поиску
        if (params.search) {
            data.data = data.data.filter(appeal => 
                appeal.phone.includes(params.search) || 
                appeal.address.includes(params.search) ||
                appeal.description.includes(params.search)
            );
        }
        
        // Фильтрация по статусу
        if (params.status) {
            data.data = data.data.filter(appeal => appeal.status === params.status);
        }
        
        // Фильтрация по приоритету
        if (params.priority) {
            data.data = data.data.filter(appeal => appeal.priority === params.priority);
        }
        
        data.total = data.data.length;
        return data;
    }

    async createAppeal(appealData) {
        await this.simulateDelay();
        console.log('Mock: createAppeal', appealData);
        
        const newAppeal = {
            id: Date.now(),
            ...appealData,
            created_at: new Date().toISOString(),
            status: 'new',
            dispatcher_name: 'Иванов И.И.'
        };
        
        this.mockAppeals.data.unshift(newAppeal);
        this.mockAppeals.total++;
        
        return { 
            success: true, 
            id: newAppeal.id,
            message: "Обращение успешно создано"
        };
    }

    async getCalls(params = {}) {
        await this.simulateDelay();
        console.log('Mock: getCalls', params);
        return JSON.parse(JSON.stringify(this.mockCalls));
    }

    async createCall(callData) {
        await this.simulateDelay();
        console.log('Mock: createCall', callData);
        
        return { 
            success: true, 
            id: Date.now(),
            message: "Звонок успешно записан"
        };
    }
}

// Создаем глобальный экземпляр
window.apiClient = new MockAPIClient(); // Используем моки для разработки

// Функция для переключения между реальным API и моками
window.switchApiMode = function(mode, baseURL = '') {
    if (mode === 'real') {
        window.apiClient = new APIClient(baseURL);
        console.log('Switched to REAL API');
    } else {
        window.apiClient = new MockAPIClient();
        console.log('Switched to MOCK API');
    }
};