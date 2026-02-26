        (function() {
            // استرجاع البيانات من localStorage
            let works = JSON.parse(localStorage.getItem('works')) || [];

            // عناصر DOM الأساسية
            const form = document.getElementById('workForm');
            const tbody = document.getElementById('tableBody');
            const noDataMsg = document.getElementById('noDataMsg');
            const searchInput = document.getElementById('searchInput');
            const tableFooter = document.getElementById('tableFooter');

            // عناصر المودال
            const modal = document.getElementById('customerModal');
            const closeModal = document.getElementById('closeModal');
            const modalCustomerName = document.getElementById('modalCustomerName');
            const modalCustomerNameHidden = document.getElementById('modalCustomerNameHidden');
            const customerWorksBody = document.getElementById('customerWorksBody');
            const customerWorksFooter = document.getElementById('customerWorksFooter');
            const noCustomerWorks = document.getElementById('noCustomerWorks');
            const addWorkToCustomerForm = document.getElementById('addWorkToCustomerForm');

            // دالة لحفظ البيانات
            function saveToStorage() {
                localStorage.setItem('works', JSON.stringify(works));
            }

            // دالة لإنشاء معرف فريد
            function generateId() {
                return Date.now() + Math.floor(Math.random() * 1000);
            }

            // دالة لتنسيق العملة
            function formatPrice(price) {
                return Number(price).toFixed(2) + 'ريال يمني |';
            }

            // دالة لتعيين التاريخ الافتراضي (بعد 7 أيام)
            function getDefaultDueDate() {
                const date = new Date();
                date.setDate(date.getDate() + 7);
                return date.toISOString().split('T')[0];
            }
            document.getElementById('dueDate').value = getDefaultDueDate();

            // دالة لعرض الجدول الرئيسي مع فلترة
            function renderWorks(filterText = '') {
                const filter = filterText.trim().toLowerCase();
                let filteredWorks = works;
                if (filter !== '') {
                    filteredWorks = works.filter(w => w.customerName.toLowerCase().includes(filter));
                }

                filteredWorks.sort((a, b) => b.id - a.id); // الأحدث أولاً

                if (filteredWorks.length === 0) {
                    tbody.innerHTML = '';
                    tableFooter.innerHTML = '';
                    noDataMsg.style.display = 'block';
                    return;
                }

                noDataMsg.style.display = 'none';
                let html = '';
                let totalPrice = 0, totalDeposit = 0, totalRemaining = 0;

                filteredWorks.forEach((work, index) => {
                    const statusClass = 
                        work.status === 'معلق' ? 'status-pending' : 
                        work.status === 'قيد التنفيذ' ? 'status-progress' : 
                        'status-completed';

                    const remaining = work.price - (work.deposit || 0);
                    totalPrice += Number(work.price);
                    totalDeposit += Number(work.deposit || 0);
                    totalRemaining += remaining;

                    html += `<tr>
                        <td>${index + 1}</td>
                        <td><span class="customer-link" data-customer="${work.customerName}">${work.customerName}</span></td>
                        <td>${work.itemType || '—'}</td>
                        <td>${work.workType}</td>
                        <td>${work.length} × ${work.width}</td>
                        <td>${work.fraction || '—'}</td>
                        <td>${formatPrice(work.price)}</td>
                        <td>${formatPrice(work.deposit || 0)}</td>
                        <td>${formatPrice(remaining)}</td>
                        <td>${work.dueDate}</td>
                        <td><span class="status ${statusClass}">${work.status}</span></td>
                        <td>${work.notes || '—'}</td>
                        <td class="actions">
                            <button class="icon-btn edit-btn" data-id="${work.id}" title="تعديل"><i class="fas fa-edit"></i></button>
                            <button class="icon-btn delete delete-btn" data-id="${work.id}" title="حذف"><i class="fas fa-trash"></i></button>
                        </td>
                    </tr>`;
                });

                tbody.innerHTML = html;
                tableFooter.innerHTML = `<tr>
                    <td colspan="6" style="text-align: left;">الإجمالي:</td>
                    <td>${formatPrice(totalPrice)}</td>
                    <td>${formatPrice(totalDeposit)}</td>
                    <td>${formatPrice(totalRemaining)}</td>
                    <td colspan="4"></td>
                </tr>`;

                // إضافة مستمعات لأزرار الحذف والتعديل
                document.querySelectorAll('.delete-btn').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        const id = Number(btn.dataset.id);
                        deleteWork(id);
                    });
                });

                document.querySelectorAll('.edit-btn').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        const id = Number(btn.dataset.id);
                        editWork(id);
                    });
                });

                // مستمعات لأسماء العملاء (فتح المودال)
                document.querySelectorAll('.customer-link').forEach(span => {
                    span.addEventListener('click', (e) => {
                        const customerName = span.dataset.customer;
                        openCustomerModal(customerName);
                    });
                });
            }

            // دالة حذف العمل
            function deleteWork(id) {
                if (confirm('هل أنت متأكد من الحذف؟')) {
                    works = works.filter(w => w.id !== id);
                    saveToStorage();
                    renderWorks(searchInput.value);
                }
            }

            // دالة تعديل العمل
            function editWork(id) {
                const work = works.find(w => w.id === id);
                if (!work) return;

                document.getElementById('customerName').value = work.customerName;
                document.getElementById('itemType').value = work.itemType || '';
                const radio = document.querySelector(`input[name="workType"][value="${work.workType}"]`);
                if (radio) radio.checked = true;
                document.getElementById('length').value = work.length;
                document.getElementById('width').value = work.width;
                document.getElementById('fraction').value = work.fraction || '';
                document.getElementById('price').value = work.price;
                document.getElementById('deposit').value = work.deposit || 0;
                document.getElementById('dueDate').value = work.dueDate;
                document.getElementById('status').value = work.status;
                document.getElementById('notes').value = work.notes || '';

                // حذف القديم (سيتم إضافة نسخة جديدة عند الحفظ)
                works = works.filter(w => w.id !== id);
                saveToStorage();
                renderWorks(searchInput.value);
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }

            // فتح مودال عرض أعمال عميل معين
            function openCustomerModal(customerName) {
                modalCustomerName.innerText = `أعمال العميل: ${customerName}`;
                modalCustomerNameHidden.value = customerName;

                // فلترة الأعمال لهذا العميل
                const customerWorks = works.filter(w => w.customerName === customerName);
                renderCustomerWorks(customerWorks);

                // عرض المودال
                modal.style.display = 'flex';
            }

            // رسم أعمال عميل داخل المودال
            function renderCustomerWorks(customerWorks) {
    if (customerWorks.length === 0) {
        customerWorksBody.innerHTML = '';
        customerWorksFooter.innerHTML = '';
        noCustomerWorks.style.display = 'block';
        return;
    }
    noCustomerWorks.style.display = 'none';

    let html = '';
    let totalPrice = 0, totalDeposit = 0, totalRemaining = 0;
    customerWorks.sort((a, b) => b.id - a.id).forEach((work, idx) => {
        const remaining = work.price - (work.deposit || 0);
        totalPrice += Number(work.price);
        totalDeposit += Number(work.deposit || 0);
        totalRemaining += remaining;

        const statusClass = 
            work.status === 'معلق' ? 'status-pending' : 
            work.status === 'قيد التنفيذ' ? 'status-progress' : 
            'status-completed';

        html += `<tr>
            <td>${idx + 1}</td>
            <td>${work.itemType || '—'}</td>
            <td>${work.workType}</td>
            <td>${work.length} × ${work.width}</td>
            <td>${work.fraction || '—'}</td>   <!-- عرض الكسري -->
            <td>${formatPrice(work.price)}</td>
            <td>${formatPrice(work.deposit || 0)}</td>
            <td>${formatPrice(remaining)}</td>
            <td><span class="status ${statusClass}">${work.status}</span></td>
            <td class="actions">
                <button class="icon-btn edit-btn" data-id="${work.id}" title="تعديل"><i class="fas fa-edit"></i></button>
                <button class="icon-btn delete delete-btn" data-id="${work.id}" title="حذف"><i class="fas fa-trash"></i></button>
            </td>
        </tr>`;
    });

    customerWorksBody.innerHTML = html;
    // تعديل التذييل ليتماشى مع الأعمدة الجديدة (عدد الأعمدة 10)
    customerWorksFooter.innerHTML = `<tr>
        <td colspan="4" style="text-align: left;">الإجمالي:</td>
        <td></td> <!-- عمود الكسري فارغ -->
        <td>${formatPrice(totalPrice)}</td>
        <td>${formatPrice(totalDeposit)}</td>
        <td>${formatPrice(totalRemaining)}</td>
        <td colspan="2"></td>
    </tr>`; 
    
    // إعادة ربط أزرار التعديل والحذف داخل المودال
}
            // إضافة عمل جديد من داخل المودال
            addWorkToCustomerForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const customerName = modalCustomerNameHidden.value;
                if (!customerName) return;

                // جمع البيانات
                const itemType = document.getElementById('modalItemType').value;
                const workType = document.getElementById('modalWorkType').value;
                const length = parseFloat(document.getElementById('modalLength').value);
                const width = parseFloat(document.getElementById('modalWidth').value);
                const fraction = document.getElementById('modalFraction').value ? parseFloat(document.getElementById('modalFraction').value) : null;
                const price = parseFloat(document.getElementById('modalPrice').value);
                const deposit = parseFloat(document.getElementById('modalDeposit').value) || 0;
                let dueDate = document.getElementById('modalDueDate').value;
                if (!dueDate) dueDate = getDefaultDueDate();
                const status = document.getElementById('modalStatus').value;
                const notes = document.getElementById('modalNotes').value;

                if (isNaN(length) || length <= 0 || isNaN(width) || width <= 0 || isNaN(price) || price <= 0) {
                    alert('الرجاء إدخال قيم صحيحة للطول والعرض والسعر');
                    return;
                }

                const newWork = {
                    id: generateId(),
                    customerName,
                    itemType,
                    workType,
                    length,
                    width,
                    fraction,
                    price,
                    deposit,
                    dueDate,
                    status,
                    notes
                };

                works.push(newWork);
                saveToStorage();

                // إعادة تعيين حقول النموذج داخل المودال
                addWorkToCustomerForm.reset();
                document.getElementById('modalDeposit').value = 0;
                document.getElementById('modalDueDate').value = getDefaultDueDate();

                // تحديث عرض المودال والجدول الرئيسي
                openCustomerModal(customerName);
                renderWorks(searchInput.value);
            });

            // حدث submit النموذج الرئيسي
            form.addEventListener('submit', (e) => {
                e.preventDefault();

                const customerName = document.getElementById('customerName').value.trim();
                if (!customerName) {
                    alert('الرجاء إدخال اسم العميل');
                    return;
                }

                const itemType = document.getElementById('itemType').value;
                const workType = document.querySelector('input[name="workType"]:checked').value;
                const length = parseFloat(document.getElementById('length').value);
                const width = parseFloat(document.getElementById('width').value);
                const fraction = document.getElementById('fraction').value ? parseFloat(document.getElementById('fraction').value) : null;
                const price = parseFloat(document.getElementById('price').value);
                const deposit = parseFloat(document.getElementById('deposit').value) || 0;
                const dueDate = document.getElementById('dueDate').value;
                const status = document.getElementById('status').value;
                const notes = document.getElementById('notes').value.trim();

                if (isNaN(length) || length <= 0 || isNaN(width) || width <= 0 || isNaN(price) || price <= 0) {
                    alert('الرجاء إدخال قيم صحيحة للطول والعرض والسعر');
                    return;
                }

                const newWork = {
                    id: generateId(),
                    customerName,
                    itemType,
                    workType,
                    length,
                    width,
                    fraction,
                    price,
                    deposit,
                    dueDate,
                    status,
                    notes
                };

                works.push(newWork);
                saveToStorage();

                form.reset();
                document.querySelector('input[name="workType"][value="حديد"]').checked = true;
                document.getElementById('dueDate').value = getDefaultDueDate();
                document.getElementById('deposit').value = 0;
                renderWorks(searchInput.value);
            });

            // البحث المباشر
            searchInput.addEventListener('input', () => {
                renderWorks(searchInput.value);
            });

            // إغلاق المودال
            closeModal.addEventListener('click', () => {
                modal.style.display = 'none';
            });

            window.addEventListener('click', (e) => {
                if (e.target === modal) modal.style.display = 'none';
            });

            // التهيئة الأولى
            renderWorks();
        })();