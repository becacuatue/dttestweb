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
console.log(product);
let slideIndex = 0;
let index = 0;
let detailImg2 = product.images[1];
let detailImg3 = product.images[2];
let detailImg4 = product.images[3];
let detailImg5 = product.images[4];
let size = [];
size = product.size;
size.forEach(sizes => {
  const newop = document.createElement("option");
  newop.textContent = sizes;
  document.getElementById('size').append(newop);
})
const formattedPrice = Number(product.price).toLocaleString('vi-VN');
        document.getElementById('productDes').innerText = product.des;
        document.getElementById('productTag').innerText = product.tags;
        document.getElementById('productName').innerText = product.brand + ': ' + product.name; 
        document.getElementById('productPrice').innerText = formattedPrice + '₫';
        document.getElementById('productImage').src = product.images[0];
        document.getElementById('detailImg2').src = detailImg2;   
        document.getElementById('detailImg3').src = detailImg3;  
        document.getElementById('detailImg4').src = detailImg4;  
        document.getElementById('detailImg5').src = detailImg5;
function showSlide(slideIndex){
  console.log(product.images[slideIndex]);
  document.getElementById('productImage').src = product.images[slideIndex];
}
document.getElementById("next").addEventListener("click", next);
document.getElementById("prev").addEventListener("click", prev);
function next(){
  index++;
  slideIndex = index - ((product.images).length)*(Math.floor(index/((product.images).length))); 
  showSlide(slideIndex)
  console.log(index);
}
function prev(){
  index -- ;
  if(index >= 0){
    slideIndex = index - ((product.images).length)*(Math.floor(index/((product.images).length)));
    showSlide(slideIndex);
  }if (index < 0){
    index=0;
    slideIndex = index;
    showSlide(slideIndex);
  }
   console.log(index);
}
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
