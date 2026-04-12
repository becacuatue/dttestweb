import { auth, db } from "./firebase.js";

import {
    collection,
    query,
    where,
    getDocs,
    orderBy
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

const container = document.getElementById("myOrders");

const loginNav = document.getElementById("loginNav");
const registerNav = document.getElementById("registerNav");
const profileBox = document.getElementById("profileBox");
const userEmailDisplay = document.getElementById("userEmailDisplay");

onAuthStateChanged(auth, (user) => {

    if (user) {
        // ĐÃ LOGIN
        loginNav.style.display = "none";
        registerNav.style.display = "none";
        profileBox.style.display = "flex";

        userEmailDisplay.innerText = user.email;

        // load orders
        loadMyOrders(user.uid);

    } else {
        // CHƯA LOGIN
        loginNav.style.display = "inline-block";
        registerNav.style.display = "inline-block";
        profileBox.style.display = "none";

        userEmailDisplay.innerText = "";

        container.innerHTML = "Vui lòng đăng nhập để xem đơn hàng";
    }

});

async function loadMyOrders(uid){

    const q = query(
        collection(db,"orders"),
        where("userId","==",uid),
        orderBy("createdAt","desc")
    );

    const snapshot = await getDocs(q);

    if(snapshot.empty){
        container.innerHTML = "Bạn chưa có đơn hàng nào";
        return;
    }

    container.innerHTML = "";

    snapshot.forEach(docSnap => {

        const order = docSnap.data();

        let itemsHTML = "";

        order.items.forEach(item=>{
            itemsHTML += `
                <div class="item">
                    <img src="${item.img}" width="60"/>
                    <div>${item.name}</div>
                    <div>x${item.quantity}</div>
                </div>
            `;
        });

        const el = document.createElement("div");
        el.className = "order-box";

        el.innerHTML = `
            <div><b>Mã đơn:</b> ${docSnap.id}</div>

            <div class="items">${itemsHTML}</div>

            <div><b>Tổng tiền:</b> ${order.totalPrice.toLocaleString()} VNĐ</div>

            <div><b>Trạng thái:</b> 
                <span class="status ${statusConfig[order.status]?.class || ''}">
                    ${formatStatus(order.status)}
                </span>
            </div>

            <div class="time">
                ${formatTime(order.createdAt)}
            </div>
        `;

        container.appendChild(el);
    });
}
const statusConfig = {
    "pending": { text: "Chờ xác nhận", class: "status-pending" },
    "deposit_pending": { text: "Chờ đặt cọc", class: "status-deposit" },
    "confirmed": { text: "Đã xác nhận", class: "status-confirmed" },
    "shipped": { text: "Đang giao hàng", class: "status-shipped" },
    "delivered": { text: "Đã giao thành công", class: "status-delivered" },
    "cancelled": { text: "Đã hủy đơn", class: "status-cancelled" }
};
function formatStatus(status) {
    return statusConfig[status]?.text || status;
}

function formatTime(timestamp){
    if(!timestamp) return "";

    const date = timestamp.toDate();
    return date.toLocaleString("vi-VN");
}