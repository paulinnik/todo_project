document.addEventListener('DOMContentLoaded', () => {
	const modal = document.getElementById('confirmModal');
	const confirmBtn = document.getElementById('confirmDelete');
	const cancelBtn = document.getElementById('cancelDelete');

	// Находим любую кнопку с классом delete-task или delete-all
	const deleteTrigger = document.querySelector('.delete-task') || document.querySelector('.delete-all');

	if (deleteTrigger && modal && confirmBtn && cancelBtn) {
		deleteTrigger.addEventListener('click', () => {
			modal.style.display = 'block';
		});

		cancelBtn.addEventListener('click', () => {
			modal.style.display = 'none';
		});

		confirmBtn.addEventListener('click', () => {
			modal.style.display = 'none';
		});

		window.addEventListener('click', (event) => {
			if (event.target === modal) {
				modal.style.display = 'none';
			}
		});
	}
});
