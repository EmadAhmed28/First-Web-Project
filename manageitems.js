
document.getElementById("edit").style.display = "none";
document.getElementById("del").style.display = "none";


getlist("/process_product");

async function getlist(url) {
    const response = await fetch(url);
    const x = await response.json();
    let ta = "<tr><th>ID</th><th>Title</th><th>Price</th><th></th><th></th><th></th></tr>";
    for (let i = 0; i < x.length; i++) {
        ta += `<tr><td>${x[i].id}</td><td>${x[i].title}</td><td>${x[i].price}</td>
        <td><button class='btn btn-info' onclick='getItem("${x[i].title}")'>Detail</button></td>
        <td><button class='btn btn-warning' onclick='editItem("${x[i].title}")'>Edit</button></td>
        <td><button class='btn btn-danger' onclick='deleteItem("${x[i].title}")'>Delete</button></td></tr>`;
    }
    document.getElementById("itemsTable").innerHTML = ta;
}

// عرض تفاصيل منتج
async function getItem(title) {
    const response = await fetch("/process_detail?title=" + title);
    const x = await response.json();
    document.getElementById("ti").value = x.title;
    document.getElementById("de").value = x.description;
    document.getElementById("pr").value = x.price;
    document.getElementById("ca").value = x.cata;
    document.getElementById("img-preview").src = x.image;
    document.getElementById("insert").style.display = "none";
    document.getElementById("edit").style.display = "none";
    document.getElementById("del").style.display = "none";
    new bootstrap.Modal(document.getElementById('addModal')).show(); 
}


async function editItem(title) {
    const response = await fetch("/process_detail?title=" + title);
    const x = await response.json();
    document.getElementById("ti").value = x.title;
    document.getElementById("de").value = x.description;
    document.getElementById("pr").value = x.price;
    document.getElementById("ca").value = x.cata;
    document.getElementById("img-preview").src = x.image;
    document.getElementById("insert").style.display = "none";
    document.getElementById("edit").style.display = "block";
    document.getElementById("del").style.display = "none";
    new bootstrap.Modal(document.getElementById('addModal')).show(); 
}


document.getElementById("insert").addEventListener("click", async function (e) {
    e.preventDefault();
    const data = new FormData();
    data.append("title", document.getElementById("ti").value);
    data.append("description", document.getElementById("de").value);
    data.append("price", document.getElementById("pr").value);
    data.append("cata", document.getElementById("ca").value);
    data.append("upfile", document.getElementById("f").files[0]);

    await fetch("/process_insert", { method: "POST", body: data });
    getlist("/process_product");
    bootstrap.Modal.getInstance(document.getElementById("addModal")).hide(); 
});


document.getElementById("edit").addEventListener("click", async function (e) {
    e.preventDefault();
    const data = new FormData();
    data.append("title", document.getElementById("ti").value);
    data.append("description", document.getElementById("de").value);
    data.append("price", document.getElementById("pr").value);
    data.append("cata", document.getElementById("ca").value);
    if (document.getElementById("f").files.length > 0) {
        data.append("upfile", document.getElementById("f").files[0]);
    }

    await fetch("/process_update", { method: "POST", body: data });
    alert("تم التحديث بنجاح");
    getlist("/process_product");
    bootstrap.Modal.getInstance(document.getElementById("addModal")).hide(); 
});


async function deleteItem(title) {
    if (confirm("Are you sure?")) {
        await fetch("/process_delete?title=" + title, { method: "DELETE" });
        getlist("/process_product");
    }
}
