document.addEventListener('DOMContentLoaded', function () {
    // =================== GLOBAL VARIABLES AND UTILITIES ===================
    const token = localStorage.getItem('token');
    const currentPath = window.location.pathname;
    const isProtectedPage = currentPath.startsWith('/tasks/');
    const isLoginPage = currentPath === '/login/';
    const isRegisterPage = currentPath === '/register/';

    // Получение CSRF-токена из cookies
    const getCsrfToken = () => {
        const cookieValue = document.cookie
            .split('; ')
            .find(row => row.startsWith('csrftoken='))
            ?.split('=')[1];
        return cookieValue || '';
    };

    // Проверка авторизации и редиректы
    const checkAuthAndRedirect = () => {
        if (isProtectedPage && !token) {
            window.location.href = '/login/';
            return false;
        }
        if (token && (isLoginPage || isRegisterPage)) {
            window.location.href = '/tasks/';
            return false;
        }
        return true;
    };

    // Показ сообщения об ошибке
    const showError = (message, elementId = 'error-message') => {
        const errorElement = document.getElementById(elementId);
        if (errorElement) {
            errorElement.textContent = message;
            errorElement.style.display = 'block';
        }
    };

    // Показ сообщения об успехе
    const showSuccess = (message, elementId = 'success-message') => {
        const successElement = document.getElementById(elementId);
        if (successElement) {
            successElement.textContent = message;
            successElement.style.display = 'block';
        }
    };

    // Проверка ответа API
    const checkApiResponse = (response) => {
        if (response.status === 401) {
            localStorage.removeItem('token');
            window.location.href = '/login/';
            return false;
        }
        return response.ok;
    };

    // Обработчик выхода
    const setupLogout = () => {
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                localStorage.removeItem('token');
                window.location.href = '/login/';
            });
        }
    };

    // =================== AUTHENTICATION HANDLERS ===================
    const setupLoginForm = () => {
        const loginForm = document.getElementById('login-form');
        if (!loginForm) return;

        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                const formData = new FormData(loginForm);
                const response = await fetch('/login/', {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'X-CSRFToken': getCsrfToken()
                    }
                });

                const data = await response.json();
                if (response.ok && data.status === 'success') {
                    localStorage.setItem('token', data.token);
                    window.location.href = '/tasks/';
                } else {
                    showError(data.message || 'An error occurred during login');
                }
            } catch (error) {
                console.error('Login error:', error);
                showError('An error occurred during login');
            }
        });
    };

    const setupRegisterForm = () => {
        const registerForm = document.getElementById('register-form');
        if (!registerForm) return;

        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                const formData = new FormData(registerForm);
                const response = await fetch('/register/', {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'X-CSRFToken': getCsrfToken()
                    }
                });

                const data = await response.json();
                if (response.ok && data.status === 'success') {
                    localStorage.removeItem('token');
                    showSuccess(data.message);
                    setTimeout(() => {
                        window.location.href = '/login/';
                    }, 2000);
                } else {
                    showError(data.message || 'An error occurred during registration');
                }
            } catch (error) {
                console.error('Register error:', error);
                showError('An error occurred during registration');
            }
        });
    };

    // =================== TASK LIST HANDLERS ===================
    const setupTaskList = () => {
        const taskList = document.getElementById('task-list');
        if (!taskList) return;

        const priorityImages = {
            0: '/static/flag-gray.svg',
            1: '/static/flag-red.svg',
            2: '/static/flag-orange.svg',
            3: '/static/flag-yellow.svg'
        };

        const renderTask = (task) => {
            const div = document.createElement('div');
            div.className = 'task';
            div.innerHTML = `
                <div class="task-info">
                    <img src="${priorityImages[task.rating] || priorityImages[0]}" alt="Priority">
                    <h3>${task.title}</h3>
                </div>
                <div class="task-actions">
                    <span class="status ${task.done ? 'done' : 'not-done'}">${task.done ? 'Done' : 'Not Done'}</span>
                    <a href="/tasks/${task.id}/"><button class="edit">Edit</button></a>
                </div>
                <div class="desc-Block"><p>${task.description || 'No description'}</p></div>
            `;
            return div;
        };

        const loadTasks = async (priority = null) => {
            try {
                const url = priority ? `/api/tasks/?rating=${priority}` : '/api/tasks/';
                const response = await fetch(url, {
                    headers: {
                        'Authorization': `Token ${token}`,
                        'X-CSRFToken': getCsrfToken()
                    }
                });

                if (!checkApiResponse(response)) return;

                const contentType = response.headers.get('content-type');
                if (!contentType || !contentType.includes('application/json')) {
                    const text = await response.text();
                    console.error('Unexpected response:', text);
                    showError('Server returned invalid data');
                    return;
                }

                const tasks = await response.json();
                taskList.innerHTML = '';
                tasks.forEach(task => taskList.appendChild(renderTask(task)));
            } catch (err) {
                console.error('Error loading tasks:', err);
                showError('Failed to load tasks');
            }
        };

        const setupPriorityFilter = () => {
            const sortButtons = document.querySelectorAll('.dropdown-content button[data-priority]');
            sortButtons.forEach(btn => {
                btn.addEventListener('click', () => {
                    const pr = btn.getAttribute('data-priority');
                    document.querySelector('.dropbtn').textContent = `Priority ${pr}`;
                    loadTasks(pr);
                });
            });
        };

        const setupDeleteAll = () => {
            const deleteAllBtn = document.querySelector('.delete-all');
            const confirmModal = document.getElementById('confirmModal');
            if (!deleteAllBtn || !confirmModal) return;

            deleteAllBtn.addEventListener('click', () => confirmModal.style.display = 'block');
            document.getElementById('confirmDelete').addEventListener('click', async () => {
                try {
                    const response = await fetch('/api/tasks/', {
                        method: 'DELETE',
                        headers: {
                            'Authorization': `Token ${token}`,
                            'X-CSRFToken': getCsrfToken()
                        }
                    });

                    if (response.ok) {
                        await loadTasks();
                        confirmModal.style.display = 'none';
                    }
                } catch (err) {
                    console.error('Delete all error:', err);
                    showError('Failed to delete tasks');
                }
            });
            document.getElementById('cancelDelete').addEventListener('click', () => {
                confirmModal.style.display = 'none';
            });
        };

        loadTasks();
        setupPriorityFilter();
        setupDeleteAll();
    };

    // =================== TASK FORM HANDLERS ===================
    const setupTaskForm = () => {
        const taskForm = document.querySelector('#task-form');
        if (!taskForm) return;

        const taskId = document.body.getAttribute('data-task-id');
        const isEditMode = !!taskId;

        const loadTaskData = async () => {
            if (!isEditMode) return;

            try {
                const response = await fetch(`/api/tasks/${taskId}/`, {
                    headers: {
                        'Authorization': `Token ${token}`,
                        'X-CSRFToken': getCsrfToken()
                    }
                });

                if (!checkApiResponse(response)) {
                    console.error('Failed to load task data, response status:', response.status);
                    return;
                }

                const contentType = response.headers.get('content-type');
                if (!contentType || !contentType.includes('application/json')) {
                    const text = await response.text();
                    console.error('Unexpected response format:', text);
                    showError('Server returned invalid data');
                    return;
                }

                const data = await response.json();
                console.log('Loaded task data:', data);
                document.getElementById('task-title').value = data.title;
                document.getElementById('task-desc').value = data.description || '';
                document.getElementById('status').checked = data.done;
                document.getElementById('priority-btn').textContent = `Priority ${data.rating}`;
            } catch (err) {
                console.error('Error loading task:', err);
                showError('Failed to load task data');
            }
        };

        const handleFormSubmit = async (e) => {
            e.preventDefault();

            try {
                const title = document.getElementById('task-title').value.trim();
                const description = document.getElementById('task-desc').value.trim();
                const done = document.getElementById('status').checked;
                const ratingText = document.getElementById('priority-btn').textContent.trim();
                const ratingMatch = ratingText.match(/Priority (\d+)/i);
                const rating = ratingMatch ? parseInt(ratingMatch[1]) : null;

                if (!title) {
                    showError('Task title is required');
                    return;
                }

                if (!ratingMatch || rating < 0 || rating > 3) {
                    showError('Please select a valid priority (0-3)');
                    return;
                }

                const taskData = { title, description, done, rating };
                console.log('Sending task data:', taskData);

                const method = isEditMode ? 'PUT' : 'POST';
                const url = isEditMode ? `/api/tasks/${taskId}/` : '/api/tasks/';
                const response = await fetch(url, {
                    method: method,
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Token ${token}`,
                        'X-CSRFToken': getCsrfToken()
                    },
                    body: JSON.stringify(taskData)
                });

                if (!checkApiResponse(response)) {
                    const errorData = await response.json();
                    console.error('Server error response:', errorData);
                    showError(errorData?.title?.[0] || errorData?.rating?.[0] || errorData?.detail || 'Failed to save task');
                    return;
                }

                showSuccess(`Task ${isEditMode ? 'updated' : 'created'} successfully`);
                setTimeout(() => {
                    window.location.href = '/tasks/';
                }, 1000);
            } catch (err) {
                console.error('Error saving task:', err);
                showError('An error occurred while saving the task');
            }
        };

        const setupDeleteButton = () => {
            const deleteBtn = document.querySelector('.delete-task');
            if (!deleteBtn) return;

            deleteBtn.addEventListener('click', () => {
                const confirmModal = document.getElementById('confirmModal');
                if (confirmModal) {
                    confirmModal.style.display = 'block';
                }
            });

            document.getElementById('confirmDelete').addEventListener('click', async () => {
                try {
                    const response = await fetch(`/api/tasks/${taskId}/`, {
                        method: 'DELETE',
                        headers: {
                            'Authorization': `Token ${token}`,
                            'X-CSRFToken': getCsrfToken()
                        }
                    });

                    if (response.ok) {
                        showSuccess('Task deleted successfully');
                        setTimeout(() => {
                            window.location.href = '/tasks/';
                        }, 1000);
                    } else {
                        const errorData = await response.json();
                        console.error('Delete error response:', errorData);
                        showError(errorData?.detail || 'Failed to delete task');
                    }
                } catch (err) {
                    console.error('Delete error:', err);
                    showError('Failed to delete task');
                }
            });

            document.getElementById('cancelDelete').addEventListener('click', () => {
                const confirmModal = document.getElementById('confirmModal');
                if (confirmModal) {
                    confirmModal.style.display = 'none';
                }
            });
        };

        const setupPriorityDropdown = () => {
            const dropbtn = document.getElementById('priority-btn');
            const dropdownContent = document.querySelector('.dropdown-create-edit .dropdown-content');
            if (!dropbtn || !dropdownContent) return;

            dropbtn.addEventListener('click', () => {
                dropdownContent.style.display = dropdownContent.style.display === 'block' ? 'none' : 'block';
            });

            document.querySelectorAll('.dropdown-content button').forEach(btn => {
                btn.addEventListener('click', () => {
                    dropbtn.textContent = btn.textContent.trim();
                    dropdownContent.style.display = 'none';
                });
            });
        };

        loadTaskData();
        taskForm.addEventListener('submit', handleFormSubmit);
        setupPriorityDropdown();
        if (isEditMode) {
            setupDeleteButton();
        }
    };

    // =================== DROPDOWN HANDLERS ===================
    const setupDropdowns = () => {
        const dropdownButtons = document.querySelectorAll('.dropdown-content button:not([data-priority])');
        dropdownButtons.forEach(btn => {
            btn.addEventListener('click', function () {
                const dropbtn = document.querySelector('.dropbtn');
                if (dropbtn) {
                    dropbtn.textContent = this.textContent.trim();
                }
            });
        });
    };

    // =================== INITIALIZATION ===================
    if (checkAuthAndRedirect()) {
        setupLoginForm();
        setupRegisterForm();
        setupTaskList();
        setupTaskForm();
        setupDropdowns();
        setupLogout();
    }
});