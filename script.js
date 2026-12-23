import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getFirestore,
  collection,
  getDocs,
  query,
  orderBy
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app-check.js";

const firebaseConfig = {
  apiKey: "AIzaSyBdEuAqxHxHaxE3lTCEOwH2YO8L2Jg4hlY",
  authDomain: "dtorder-19c91.firebaseapp.com",
  projectId: "dtorder-19c91",
  storageBucket: "dtorder-19c91.appspot.com",
  messagingSenderId: "499125096462",
  appId: "1:499125096462:web:5fc0f37019e018fd57ac5f"
};


const app = initializeApp(firebaseConfig);
initializeAppCheck(app, {
  provider: new ReCaptchaEnterpriseProvider("6Lc5I0cuAAAAAKKoWmfBBnebVOp1fhLMEWlKXXzB"),
  isTokenAutoRefreshEnabled: true
});


const db = getFirestore(app);

let products = [];
let selectedValue = null;

async function loadProducts() {
  const q = query(
    collection(db, "products"),
    orderBy("createdAt", "desc")
  );

  const snapshot = await getDocs(q);
  products = []; // Reset mảng để tránh bị nhân đôi khi gọi lại loadProducts()

  snapshot.forEach(doc => {
    const data = doc.data();

    products.push({
      _fid: doc.id,
      ...data,
      tags: Array.isArray(data.tags)
        ? data.tags.map(t => t.trim().toLowerCase())
        : []
    });
  });

  console.log(products);
}



    const tagBar = document.getElementById("tagBar");
    const productList = document.getElementById("productList");
    const searchInput = document.getElementById("search");
    const noResult = document.getElementById("noResult");
    const pagination = document.getElementById("pagination");
    let isSaleMode = false;
    const isProductPage = tagBar && productList;
    let allTags = [];
    let activeTag = null;
    let currentPage = 1;
    const perPage = 36;
    function renderTags() {
        tagBar.innerHTML = `
            <button class="tag-btn ${activeTag === null ? "active" : ""}" onclick="selectTag(null)">
                Tất cả
            </button>
        `;

        allTags.forEach(tag => {
            tagBar.innerHTML += `
                <button class="tag-btn ${activeTag === tag ? "active" : ""}" onclick="selectTag('${tag}')">
                    ${tag}
                </button>
            `;
        });
    }
    function brandInput(){
        const allBrands = products.flatMap(p =>
            Array.isArray(p.brand) ? p.brand : [p.brand]
        );

        return [...new Set(allBrands)];
    }
    function renderBrand(){
        const selectElement = document.getElementById('brand');
        const brands = brandInput(); 
        brands.forEach(brandName => {
            const optionElement = document.createElement('option');
            optionElement.value = brandName;
            optionElement.textContent = brandName; 
            selectElement.appendChild(optionElement);
        });
    }
    function getFilteredProducts() {
        const keyword = searchInput?.value?.trim().toLowerCase() || "";

        return products.filter(p =>

            (isSaleMode
                ? p.tags?.includes("sale")
                : !p.tags?.includes("sale")
            ) &&

            (activeTag ? p.tags?.includes(activeTag) : true) &&

            (keyword ? p.name?.toLowerCase().includes(keyword) : true) &&

            (
                selectedValue
                    ? Array.isArray(p.brand)
                        ? p.brand.includes(selectedValue)
                        : p.brand === selectedValue
                    : true
            )
        );
    }
    function renderSaleSlide() {
        const slide = document.getElementById("saleSlide");
        if (!slide) return;
        if (currentPage !== 1 || isSaleMode) {
            slide.style.display = "none";
            return;
        }

        slide.style.display = "flex";

        const saleProducts = products.filter(p => p.tags?.includes("sale"));

        let html = "";

        saleProducts.slice(0, 10).forEach(p => {
            const formattedPrice = Number(p.price).toLocaleString('vi-VN');
            html += `
            <div class="product" onclick="viewProductDetail(${p.id})">
                <img src="${p.images?.[0] || ''}">
                <p style="font-size:60%"><b>#</b> ${p.tags?.join(", ") || ""}</p>
                <p style="font-size:60%"><b>brand:</b> ${p.brand || ""}</p>
                <h3>${p.name}</h3>
                <p style="font-family: 'Momo Trust Display', sans-serif">
                    ${formattedPrice}₫
                </p>
            </div>
            
            `;
        });

        slide.innerHTML = html;
    }
    function autoSlide() {
        const slide = document.getElementById("saleSlide");
        if (!slide) return;
        if (slide.style.display === "none") return;
        let scroll = 0;

        setInterval(() => {
            scroll += 220;

            if (scroll >= slide.scrollWidth - slide.clientWidth) {
                scroll = 0;
            }

            slide.scrollTo({
                left: scroll,
                behavior: "smooth"
            });
        }, 3000);
    }
    function renderProducts() {
        if (!productList) return;

        let filtered = getFilteredProducts();
        productList.innerHTML = "";

        if (filtered.length === 0) {
            noResult.style.display = "block";
            pagination.innerHTML = "";
            return;
        } else {
            noResult.style.display = "none";
        }

        let totalPages = Math.ceil(filtered.length / perPage);
        if (currentPage > totalPages) currentPage = totalPages;

        const start = (currentPage - 1) * perPage;
        const pageItems = filtered.slice(start, start + perPage);

        let html = "";

        pageItems.forEach(p => {
            const formattedPrice = Number(p.price).toLocaleString('vi-VN');

            html += `
            <div class="product" onclick="viewProductDetail(${p.id})">
                <img src="${p.images?.[0] || ''}">
                <p style="font-size:60%"><b>#</b> ${p.tags?.join(", ") || ""}</p>
                <p style="font-size:60%"><b>brand:</b> ${p.brand || ""}</p>
                <h3>${p.name}</h3>
                <p style="font-family: 'Momo Trust Display', sans-serif">
                    ${formattedPrice}₫
                </p>
            </div>
            `;
        });

        productList.innerHTML = html;

        renderPagination(totalPages);
        renderSaleSlide();
    }
    
function renderPagination(totalPages) {
    if (!pagination) return;

    pagination.innerHTML = "";
    if (totalPages <= 1) return;

    currentPage = Math.max(1, Math.min(currentPage, totalPages));

    const buttons = [];

    function addPage(page) {
        buttons.push(`
            <button
                class="page-btn ${page === currentPage ? "active" : ""}"
                onclick="goPage(${page})"
                ${page === currentPage ? 'aria-current="page"' : ''}
            >
                ${page}
            </button>
        `);
    }

    buttons.push(`
        <button
            class="page-btn page-arrow"
            onclick="goPage(${currentPage - 1})"
            ${currentPage === 1 ? "disabled" : ""}
            aria-label="Trang trước"
        >
            &laquo;
        </button>
    `);
    if (totalPages <= 7) {
        for (let i = 1; i <= totalPages; i++) {
            addPage(i);
        }
    } else {
        addPage(1);

        // Dấu ...
        if (currentPage > 4) {
            buttons.push(`<span class="page-dots">...</span>`);
        }

        let start = Math.max(2, currentPage - 1);
        let end = Math.min(totalPages - 1, currentPage + 1);

        if (currentPage <= 4) {
            start = 2;
            end = 5;
        }

        if (currentPage >= totalPages - 3) {
            start = totalPages - 4;
            end = totalPages - 1;
        }

        for (let i = start; i <= end; i++) {
            addPage(i);
        }
        if (currentPage < totalPages - 3) {
            buttons.push(`<span class="page-dots">...</span>`);
        }

        addPage(totalPages);
    }

    buttons.push(`
        <button
            class="page-btn page-arrow"
            onclick="goPage(${currentPage + 1})"
            ${currentPage === totalPages ? "disabled" : ""}
            aria-label="Trang tiếp theo"
        >
            &raquo;
        </button>
    `);

    pagination.innerHTML = buttons.join("");
}


    window.goPage = function (page) {
        currentPage = page;
        renderProducts();
        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };
    window.goToSaleMode = function () {
        isSaleMode = true;
        currentPage = 1;

        window.scrollTo({ top: 0, behavior: "smooth" });

        renderProducts();
    };
    window.selectTag = function (tag) {
        if (!tagBar) return;

        activeTag = tag === activeTag ? null : tag;
        currentPage = 1;

        renderTags();
        renderProducts();
    };
    function exitSaleMode() {
        isSaleMode = false;
        currentPage = 1;
        renderProducts();
    }


    document.addEventListener("DOMContentLoaded", () => {

        const brandSelectElement = document.getElementById("brand");

        if (brandSelectElement) {
            brandSelectElement.addEventListener("change", () => {
                selectedValue = brandSelectElement.value;
                currentPage = 1;
                renderProducts();
            });
        }

        if (searchInput) {
            searchInput.addEventListener("input", () => {
                currentPage = 1;
                renderProducts();
            });
        }

    });
    if (isProductPage) {
        loadProducts().then(() => {

            allTags = [...new Set(products.flatMap(p => p.tags))];

            renderBrand();
            renderTags();
            renderProducts();
            setTimeout(autoSlide, 300);
        });
    }
    window.viewProductDetail = function (productId) {
        console.log("view product", productId);

        let productDetail = products.find(p => p.id == productId);
        localStorage.setItem(
            'selectedProduct',
            JSON.stringify(productDetail)
        );

        window.location.href = "product_detail.html";
    };


