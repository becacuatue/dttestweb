import { auth, db } from "./firebase.js";

import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
    addDoc,
    setDoc,
    collection,
    getDocs,
    getDoc,
    doc,
    updateDoc,
    serverTimestamp,
    deleteDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
async function loadCustomerInfo(userId){

    const userRef = doc(db, "users", userId);
    const snap = await getDoc(userRef);

    if(!snap.exists()) return;

    const data = snap.data();

    if(data.profile){
        document.getElementById("customerName").value = data.profile.name || "";
        document.getElementById("customerPhone").value = data.profile.phone || "";
        document.getElementById("customerAddress").value = data.profile.address || "";
    }
}

onAuthStateChanged(auth, (user) => {

    console.log("Auth state:", user);

    if (user) {
        console.log("User email:", user.email);
        loadCustomerInfo(user.uid); //auto fill
        renderCart();
    } else {
        console.log("Chưa đăng nhập");
    }

});
const container = document.getElementById("cartContainer");
async function renderCart() {

    if (!auth.currentUser) {
        container.innerHTML = `<div class="empty">Giỏ hàng trống.</div>`;
        document.getElementById("cartTotal").innerText = "0";
        return;
    }

    const cartRef = collection(db, "users", auth.currentUser.uid, "cart");
    const snapshot = await getDocs(cartRef);

    const cart = [];

    snapshot.forEach((docSnap) => {
        cart.push(docSnap.data());
    });

    if (cart.length === 0) {
        container.innerHTML = `<div class="empty">Giỏ hàng trống.</div>`;
        document.getElementById("cartTotal").innerText = "0";
        return;
    }
   
    container.innerHTML = "";
    let total = 0;

    cart.forEach((item, index) => {
    const itemTotal = item.price * item.quantity;
    total += itemTotal;

    container.innerHTML += `
        <div class="cart-item">
            <img src="${item.img}" alt="img">
            <div class="cart-item-des">
                <div class="item-info">
                <div class="item-name">${item.name}</div>
                    <div class="item-size">Size: ${item.size}</div>
                    <div class="price">${item.price.toLocaleString("vi-VN")} VNĐ</div>
                    <div style="font-style: italic; font-size:40%">#id:${item.id} #brand:${item.brand}</div>
                </div>
                <div class="quantity-box">
                    <button onclick="changeQuantity(${index}, -1)">-</button>
                    <div>${item.quantity}</div>
                    <button onclick="changeQuantity(${index}, 1)">+</button>
                </div>
                <button class="remove-btn" onclick="removeItem(${index})">Xoá</button>
            </div>
         </div>
        `;
    });

    document.getElementById("cartTotal").innerText =
      total.toLocaleString("vi-VN");
}

async function changeQuantity(index, value) {

    const cartRef = collection(db, "users", auth.currentUser.uid, "cart");
    const snapshot = await getDocs(cartRef);

    const cart = [];
    const cartIds = [];

    snapshot.forEach((docSnap) => {
        cart.push(docSnap.data());
        cartIds.push(docSnap.id);
    });

    const item = cart[index];
    const docId = cartIds[index];

    item.quantity += value;

    if (item.quantity < 1) {
        item.quantity = 1;
    }

    const itemRef = doc(db, "users", auth.currentUser.uid, "cart", docId);

    await updateDoc(itemRef, {
        quantity: item.quantity
    });

    renderCart();
}

async function removeItem(index) {

    const cartRef = collection(db, "users", auth.currentUser.uid, "cart");
    const snapshot = await getDocs(cartRef);

    const cartIds = [];

    snapshot.forEach((docSnap) => {
        cartIds.push(docSnap.id);
    });

    const docId = cartIds[index];

    const itemRef = doc(db, "users", auth.currentUser.uid, "cart", docId);

    await deleteDoc(itemRef);

    renderCart();
}
onAuthStateChanged(auth,(user)=>{

    if(user){

        const guestCart =
        JSON.parse(localStorage.getItem("cart_guest")) || [];

        const userKey = "cart_" + user.uid;

        const userCart =
        JSON.parse(localStorage.getItem(userKey)) || [];

        const merged = [...userCart, ...guestCart];

        localStorage.setItem(userKey, JSON.stringify(merged));

        localStorage.removeItem("cart_guest");

        renderCart();
    }

});
async function saveCustomerInfo(userId, customer){
    const userRef = doc(db, "users", userId);
    await setDoc(userRef, {
        profile: customer
    }, { merge: true });
}
async function createOrder(){

    if(!auth.currentUser){
        alert("Bạn cần đăng nhập");
        return;
    }

    const customer = getCustomerInfo();
    if(!customer) return;
    await saveCustomerInfo(auth.currentUser.uid, customer);

    const cartRef = collection(db, "users", auth.currentUser.uid, "cart");
    const snapshot = await getDocs(cartRef);

    if(snapshot.empty){
        alert("Giỏ hàng trống");
        return;
    }

    let items = [];
    let total = 0;

    snapshot.forEach(docSnap => {
        const item = docSnap.data();
        items.push(item);
        total += item.price * item.quantity;
    });

    await addDoc(collection(db,"orders"),{
        userId: auth.currentUser.uid,
        items: items,
        totalPrice: total,
        status: "pending",
        customer: customer,
        createdAt: serverTimestamp()
    });

    // xoá cart
    const deletePromises = snapshot.docs.map(docSnap =>
        deleteDoc(doc(db, "users", auth.currentUser.uid, "cart", docSnap.id))
    );

    await Promise.all(deletePromises);

    alert("Đặt hàng thành công");
    renderCart();
}
window.changeQuantity = changeQuantity;
window.removeItem = removeItem;
//POP UP CONTACT
const openBtn = document.getElementById("openContact");
const popup = document.getElementById("contactPopup");
const closeBtn = document.getElementById("closePopup");
openBtn.addEventListener("click", () => {
    popup.style.display = "flex";
});
closeBtn.addEventListener("click", () => {
    popup.style.display = "none";
});
popup.addEventListener("click", (e) => {
    if (e.target === popup) popup.style.display = "none";
});


onAuthStateChanged(auth,(user)=>{
    console.log("Auth state:",user);
});
function getCustomerInfo(){

    const name = document.getElementById("customerName").value.trim();
    const phone = document.getElementById("customerPhone").value.trim();
    const address = document.getElementById("customerAddress").value.trim();

    // validate
    if(!name || !phone || !address){
        alert("Vui lòng nhập đầy đủ thông tin!");
        return null;
    }

    // validate số điện thoại VN
    const phoneRegex = /^(0|\+84)[0-9]{9}$/;

    if(!phoneRegex.test(phone)){
        alert("Số điện thoại không hợp lệ!");
        return null;
    }

    return { name, phone, address };
}
function hasProfileFilled(){
    return document.getElementById("customerName").value &&
           document.getElementById("customerPhone").value &&
           document.getElementById("customerAddress").value;
}
document.getElementById("checkoutBtn")
.addEventListener("click", ()=>{

    if(!hasProfileFilled()){
        alert("Thiếu thông tin nhận hàng!");
        return;
    }

    createOrder();
});