
import { auth, db } from "./firebase.js";

import { 
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// ---------------- DOM Elements ----------------
const authPopup = document.getElementById("authPopup");
const closeAuthBtn = document.getElementById("closeAuthBtn");
const authTitle = document.getElementById("authTitle");
const authSubmit = document.getElementById("authSubmit");
const switchModeBtn = document.getElementById("switchModeBtn");
const switchText = document.getElementById("switchText");
const profileBox = document.getElementById("profileBox");
const userEmailDisplay = document.getElementById("userEmailDisplay");
const loginNav = document.getElementById("loginNav")
const registerNav = document.getElementById("registerNav")
const logoutBtn = document.getElementById("logoutBtn")

if(loginNav){
loginNav.addEventListener("click",()=>openPopup("login"))
}

if(registerNav){
registerNav.addEventListener("click",()=>openPopup("register"))
}

if(logoutBtn){
logoutBtn.addEventListener("click",()=>signOut(auth))
}
// ---------------- XỬ LÝ POPUP VÀ GIAO DIỆN ----------------
let authMode;
// 1. Mở popup đăng nhập/đăng ký
function openPopup(mode) {
    authMode = mode;
    updatePopupUI();
    authPopup.classList.add("active");
}

// 2. Đóng popup
function closePopup() {
    authPopup.classList.remove("active");
    document.getElementById("authEmail").value = "";
    document.getElementById("authPass").value = "";
}

// 3. Cập nhật giao diện Popup (Login hay Register)
function updatePopupUI() {
    if(authMode === "login"){
        authTitle.innerText = "Đăng nhập";
        authSubmit.innerText = "Đăng nhập";
        switchText.innerHTML = 'Chưa có tài khoản? <a href="#" id="switchModeBtn">Đăng ký ngay</a>';
    } else {
        authTitle.innerText = "Đăng ký";
        authSubmit.innerText = "Đăng ký";
        switchText.innerHTML = 'Đã có tài khoản? <a href="#" id="switchModeBtn">Đăng nhập</a>';
    }
    
    // Gắn lại sự kiện cho thẻ <a> vừa được tạo lại bằng innerHTML
    document.getElementById("switchModeBtn").addEventListener("click", (e) => {
        e.preventDefault();
        authMode = (authMode === "login") ? "register" : "login";
        updatePopupUI();
    });
}

// Gắn sự kiện mở/đóng popup
loginNav.addEventListener("click", () => openPopup("login"));
registerNav.addEventListener("click", () => openPopup("register"));
closeAuthBtn.addEventListener("click", closePopup);

// ---------------- XỬ LÝ XÁC THỰC (FIREBASE) ----------------

// Nút submit của form
authSubmit.addEventListener("click", async () => {
    const email = document.getElementById("authEmail").value;
    const password = document.getElementById("authPass").value;

    if (!email || !password) {
        alert("Vui lòng nhập đầy đủ Email và Mật khẩu!");
        return;
    }

    try {
        if(authMode === "login"){
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            console.log("Login success:", userCredential.user);
            alert("Đăng nhập thành công!");
        } else {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            console.log("Registered:", userCredential.user);
            alert("Đăng ký thành công!");
        }
        closePopup(); // Đóng popup sau khi thành công
    } catch(error) {
        alert("Lỗi: " + error.message);
    }
});

// Nút đăng xuất
logoutBtn.addEventListener("click", () => {
    signOut(auth).then(() => {
        console.log("Đã đăng xuất");
    }).catch((error) => {
        console.error("Lỗi đăng xuất:", error);
    });
});

// ---------------- LẮNG NGHE TRẠNG THÁI ĐĂNG NHẬP ----------------
// Đây là phần giúp giữ trạng thái và hiển thị tên người dùng
onAuthStateChanged(auth, (user) => {

    if (user) {

        loginNav.style.display = "none";
        registerNav.style.display = "none";
        profileBox.style.display = "flex";

        userEmailDisplay.innerText = user.email;

    } else {

        loginNav.style.display = "inline-block";
        registerNav.style.display = "inline-block";
        profileBox.style.display = "none";

        userEmailDisplay.innerText = "";

    }

});
console.log("loginNav:", loginNav);
console.log("profileBox:", profileBox);
console.log("userEmailDisplay:", userEmailDisplay);
