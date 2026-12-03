const fileInput = document.getElementById('imageInput');
const imagePreview = document.getElementById('imagePreview');
const predictBtn = document.getElementById('predictBtn');
const resultDiv = document.getElementById('result');

// preview gambar
fileInput.addEventListener('change', function() {
    const file = this.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            imagePreview.src = e.target.result;
            imagePreview.style.display = 'block';
        }
        reader.readAsDataURL(file);
    }
});


predictBtn.addEventListener('click', async (e) => {
    e.preventDefault(); 
    
    if (fileInput.files.length === 0) return alert("Pilih gambar!");

    const formData = new FormData();
    formData.append('file', fileInput.files[0]);

    try {
        resultDiv.innerHTML = "<em>Menganalisis...</em>";

        const response = await fetch('http://127.0.0.1:8000/predict', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (data.results && data.results.length > 0) {
            let totalCalories = 0;
            let html = "<strong>Detail Nutrisi:</strong><ul>";

            data.results.forEach(item => {
                html += `<li><span>${item.name}</span> <span>${item.cal} kkal</span></li>`;
                totalCalories += item.cal; // Penjumlahan variabel kalori pd makanan
            });

            html += "</ul>";
            html += `
                <div class="total-box">
                    <span>Total Kalori:</span>
                    <span>${totalCalories} kkal</span>
                </div>`;
            
            resultDiv.innerHTML = html;
        } else {
            resultDiv.innerHTML = "Tidak ada objek terdeteksi.";
        }
    } catch (err) {
        resultDiv.innerHTML = "<span style='color:red;'>Error koneksi backend.</span>";
    }
});