import { auth, db } from "./firebase.js";

import { 
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

import { 
  doc,
  getDoc,
  setDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
let currentUser = null;

onAuthStateChanged(auth,(user)=>{
    if(user){
        currentUser = user;
        console.log("User:",user.email);
    }else{
        currentUser = null;
    }
});

const product = JSON.parse(localStorage.getItem('selectedProduct'));

if (!product || !Array.isArray(product.images) || product.images.length === 0) {
    console.error("Không tìm thấy dữ liệu ảnh sản phẩm");
    throw new Error("Product images not found");
}

const images = product.images.filter(Boolean);
const productImage = document.getElementById('productImage');
const sizeSelect = document.getElementById('size');

let slideIndex = 0;
let currentAnimation = null;
let transitionId = 0;
if (sizeSelect) {
    sizeSelect.innerHTML = "";

    (product.size || []).forEach(sizes => {
        const option = document.createElement("option");
        option.textContent = sizes;
        option.value = sizes;
        sizeSelect.append(option);
    });
}

const formattedPrice = Number(product.price).toLocaleString('vi-VN');

document.getElementById('productDes').innerText = product.des || "";
document.getElementById('productTag').innerText =
    Array.isArray(product.tags) ? product.tags.join(", ") : product.tags || "";

document.getElementById('productName').innerText =
    (Array.isArray(product.brand) ? product.brand.join(", ") : product.brand || "")
    + ': ' + product.name;

document.getElementById('productPrice').innerText = formattedPrice + '₫';

const thumbnails = document.querySelectorAll('.small_product_img img');

thumbnails.forEach((img, i) => {
    if (images[i + 1]) {
        img.src = images[i + 1];
        img.style.display = "block";
        img.onclick = () => showSlide(i + 1);
    } else {
        img.style.display = "none";
    }
});
function updateThumbnails() {
    thumbnails.forEach((img, i) => {
        img.classList.toggle(
            'thumbnail-active',
            i + 1 === slideIndex
        );
    });
}
async function showSlide(newIndex, direction = 1) {
    newIndex = (newIndex + images.length) % images.length;
    if (newIndex === slideIndex) return;
    const id = ++transitionId;
    const nextSrc = images[newIndex];
    const preload = new Image();
    preload.src = nextSrc;

    try {
        await preload.decode();
    } catch (error) {
    }

    if (id !== transitionId) return;
    if (currentAnimation) {
        currentAnimation.cancel();
    }
    currentAnimation = productImage.animate([
        {
            transform: 'translateX(0)',
            opacity: 1
        },
        {
            transform: `translateX(${-direction * 35}px)`,
            opacity: 0
        }
    ], {
        duration: 120,
        easing: 'ease-in',
        fill: 'forwards'
    });

    try {
        await currentAnimation.finished;
    } catch (error) {
        return;
    }
    if (id !== transitionId) return;
    slideIndex = newIndex;
    productImage.src = nextSrc;
    updateThumbnails();
    currentAnimation = productImage.animate([
        {
            transform: `translateX(${direction * 35}px)`,
            opacity: 0
        },
        {
            transform: 'translateX(0)',
            opacity: 1
        }
    ], {
        duration: 220,
        easing: 'ease-out',
        fill: 'both'
    });
}


function next() {
    showSlide(slideIndex + 1, 1);
}

function prev() {
    showSlide(slideIndex - 1, -1);
}

document.getElementById("next").addEventListener("click", next);
document.getElementById("prev").addEventListener("click", prev);

const imageContainer = document.querySelector('.large_product_img');

let touchStartX = 0;
let touchStartY = 0;

imageContainer.addEventListener('touchstart', function(e) {
    touchStartX = e.changedTouches[0].screenX;
    touchStartY = e.changedTouches[0].screenY;
}, { passive: true });

imageContainer.addEventListener('touchend', function(e) {
    const touchEndX = e.changedTouches[0].screenX;
    const touchEndY = e.changedTouches[0].screenY;

    const deltaX = touchEndX - touchStartX;
    const deltaY = touchEndY - touchStartY;
    if (Math.abs(deltaX) < 45) return;
    if (Math.abs(deltaX) < Math.abs(deltaY)) return;

    if (deltaX < 0) {
        next();
    } else {
        prev();
    }
}, { passive: true });
productImage.src = images[0];
updateThumbnails();

/**=================================================================================addtocart======================== */
document.getElementById("addCartBtn").addEventListener("click", addToCart);
function getCartKey(){

    if(auth.currentUser){
        return "cart_" + auth.currentUser.uid;
    }

    return "cart_guest";
}
async function addToCart(){

    if(!currentUser){
        alert("Vui lòng đăng nhập trước!");
        return;
    }

    const selectedProduct = JSON.parse(localStorage.getItem("selectedProduct"));

    if(!selectedProduct){
        alert("Không tìm thấy sản phẩm!");
        return;
    }

    const sizeSelect = document.querySelectorAll(".button")[0];
    const selectedSize = sizeSelect.value;

    if(selectedSize === "Chọn Size"){
        alert("Vui lòng chọn size!");
        return;
    }

    const quantitySelect = document.querySelectorAll(".button")[1];
    let quantity = quantitySelect.value === "Số Lượng" ? 1 : parseInt(quantitySelect.value);

    const cartId = selectedProduct.id + "_" + selectedSize;

    const cartRef = doc(db,"users",currentUser.uid,"cart",cartId);

    const cartSnap = await getDoc(cartRef);

    if(cartSnap.exists()){

        let oldData = cartSnap.data();

        await setDoc(cartRef,{
            ...oldData,
            quantity: oldData.quantity + quantity
        });

    }else{

        await setDoc(cartRef,{
            id:selectedProduct.id,
            brand:selectedProduct.brand,
            name:selectedProduct.name,
            img:selectedProduct.images[0],
            price:selectedProduct.price,
            size:selectedSize,
            quantity:quantity
        });

    }

    alert("Đã thêm vào giỏ hàng!");
}
