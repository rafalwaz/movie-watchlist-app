document.addEventListener('DOMContentLoaded', () => {
    const movieForm = document.getElementById('movie-form');
    const movieGrid = document.getElementById('movie-grid');
    const tabBtns = document.querySelectorAll('.tab-btn');
    const statCards = document.querySelectorAll('.stat-card');
    const countAll = document.getElementById('count-all');
    const countTodo = document.getElementById('count-todo');
    const countWatched = document.getElementById('count-watched');

    let allMovies = [];
    let currentFilter = 'all';

    async function fetchMovies() {
        try {
            const response = await fetch('/api/movies');
            allMovies = await response.json();
            updateStats();
            renderMovies();
        } catch (error) {
            console.error("Błąd podczas pobierania filmów:", error);
        }
    }

    function updateStats() {
        const total = allMovies.length;
        const todo = allMovies.filter(m => m.status === 'Do obejrzenia').length;
        const watched = allMovies.filter(m => m.status === 'Obejrzany').length;

        countAll.textContent = total;
        countTodo.textContent = todo;
        countWatched.textContent = watched;
    }

    function renderMovies() {
        movieGrid.innerHTML = '';

        const filtered = allMovies.filter(movie => {
            if (currentFilter === 'all') return true;
            return movie.status === currentFilter;
        });

        if (filtered.length === 0) {
            movieGrid.innerHTML = `
                <div class="no-movies" style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--text-secondary);">
                    Brak filmów w tej kategorii.
                </div>
            `;
            return;
        }

        filtered.forEach(movie => {
            const card = document.createElement('div');
            card.className = 'movie-card';

            const isTodo = movie.status === 'Do obejrzenia';
            const statusBadgeClass = isTodo ? 'status-badge todo' : 'status-badge watched';
            const actionText = isTodo ? 'Obejrzany' : 'Obejrzyj ponownie';
            const nextStatus = isTodo ? 'Obejrzany' : 'Do obejrzenia';
            const dateAdded = new Date(movie.created_at);
            const formattedDate = dateAdded.toLocaleDateString('pl-PL') + ' o ' + dateAdded.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });

            card.innerHTML = `
                <div class="card-header">
                    <span class="${statusBadgeClass}">${movie.status}</span>
                </div>
                <div class="movie-info">
                    <span class="movie-title">${movie.title}</span>
                    <span class="movie-meta">Gatunek: ${movie.genre} | Rok: ${movie.release_year}</span>
                    <span class="movie-date">Dodano: ${formattedDate}</span>
                </div>
                <div class="card-actions">
                    <button class="action-btn" data-id="${movie.id}" data-next-status="${nextStatus}">
                        ${actionText}
                    </button>
                    <button class="delete-btn" data-id="${movie.id}" title="Usuń film">
                    🗑️
                    </button>
                </div>
                `;

            card.querySelector('.action-btn').addEventListener('click', async (e) => {
                const id = e.target.dataset.id;
                const status = e.target.dataset.nextStatus;
                await updateMovieStatus(id, status);
            });

            card.querySelector('.delete-btn').addEventListener('click', async (e) => {
                const button = e.target.closest('.delete-btn');
                const id = button.dataset.id;
                if (confirm('Czy na pewno chcesz usunąć ten film z listy?')) {
                    await deleteMovie(id);
                }
            });

            movieGrid.appendChild(card);
        });
    }

    movieForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const title = document.getElementById('title').value.trim();
        const release_year = parseInt(document.getElementById('release_year').value);
        const genre = document.getElementById('genre').value.trim();
        const status = document.getElementById('status').value;

        try {
            const response = await fetch('/api/movies', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title, release_year, genre, status })
            });

            if (response.ok) {
                movieForm.reset();
                await fetchMovies();
            } else {
                const errorData = await response.json();
                alert('Błąd: ' + errorData.error);
            }
        } catch (error) {
            console.error('Błąd wysyłania:', error);
        }
    });

    async function updateMovieStatus(id, status) {
        try {
            const response = await fetch(`/api/movies/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status })
            });
            if (response.ok) {
                await fetchMovies();
            }
        } catch (error) {
            console.error('Błąd aktualizacji statusu:', error);
        }
    }

    async function deleteMovie(id) {
        try {
            const response = await fetch(`/api/movies/${id}`, {
                method: 'DELETE'
            });
            if (response.ok) {
                await fetchMovies();
            }
        } catch (error) {
            console.error('Błąd usuwania filmu:', error);
        }
    }

    tabBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            tabBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            currentFilter = e.target.dataset.filter;
            renderMovies();
        });
    });

    statCards.forEach(card => {
        card.addEventListener('click', (e) => {
            const filter = e.currentTarget.dataset.filter;
            const correspondingTab = document.querySelector(`.tab-btn[data-filter="${filter}"]`);
            if (correspondingTab) {
                correspondingTab.click();
            }
        });
    });

    fetchMovies();
});