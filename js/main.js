
// ========================================
// NEXORY - ARCHIVO PRINCIPAL
// ========================================

// 1. IMPORTACIONES

import {
    cargarProductos,
    aplicarFiltros,
    limpiarFiltros,
    seleccionarCategoria,
    mostrarMasProductos,
    alternarFavorito,
    alternarFiltroFavoritos,
    alternarFiltroOfertas,
    mostrarDetallesProducto
} from "./productos.js";


import {
    agregarAlCarrito,
    inicializarCarrito,
    renderizarCarrito
} from "./carrito.js";


// ========================================
// 2. ELEMENTOS DEL DOM
// ========================================

const buscarProducto = document.querySelector("#buscarProducto");
const filtroCategoria = document.querySelector("#filtroCategoria");
const filtroMarca = document.querySelector("#filtroMarca");
const ordenProductos = document.querySelector("#ordenProductos");

const btnLimpiarFiltros = document.querySelector("#limpiarFiltros");
const btnCargarMas = document.querySelector("#cargarMas");

const contenedorProductos = document.querySelector("#contenedorProductos");
const contenedorCategorias = document.querySelector("#contenedorCategorias");

const btnFavoritos = document.querySelector("#btnFavoritos");
const btnBuscar = document.querySelector("#btnBuscar");
const verOfertas = document.querySelector("#verOfertas");
const btnReintentar = document.querySelector("#reintentarCarga");

const btnMenu = document.querySelector("#btnMenu");
const navegacion = document.querySelector("#navegacion");

const btnCarrito = document.querySelector("#btnCarrito");
const carritoPanel = document.querySelector("#carritoPanel");
const cerrarCarrito = document.querySelector("#cerrarCarrito");

const checkoutPanel = document.querySelector("#checkoutPanel");
const cerrarCheckout = document.querySelector("#cerrarCheckout");


// ========================================
// 3. EVENTOS DE FILTROS
// ========================================

buscarProducto.addEventListener(
    "input",
    aplicarFiltros
);

filtroCategoria.addEventListener(
    "change",
    aplicarFiltros
);

filtroMarca.addEventListener(
    "change",
    aplicarFiltros
);

ordenProductos.addEventListener(
    "change",
    aplicarFiltros
);

btnLimpiarFiltros.addEventListener(
    "click",
    limpiarFiltros
);

btnCargarMas.addEventListener(
    "click",
    mostrarMasProductos
);


// ========================================
// 4. EVENTOS DE CATEGORÍAS
// ========================================

contenedorCategorias.addEventListener("click", evento => {

    const tarjeta = evento.target.closest("[data-categoria]");

    if (!tarjeta) {
        return;
    }

    seleccionarCategoria(tarjeta.dataset.categoria);

});


// ========================================
// 5. EVENTOS DE PRODUCTOS
// ========================================

contenedorProductos.addEventListener("click", evento => {

    const boton = evento.target.closest("[data-accion]");

    if (!boton || boton.disabled) {
        return;
    }

    const { accion, id } = boton.dataset;

    switch (accion) {

        case "favorito":

            alternarFavorito(Number(id));

            break;

        case "detalles":

            mostrarDetallesProducto(Number(id));

            break;

        case "agregar":

            agregarAlCarrito(Number(id));

            break;

    }

});


// ========================================
// 6. FAVORITOS Y OFERTAS
// ========================================

btnFavoritos.addEventListener(
    "click",
    alternarFiltroFavoritos
);


verOfertas.addEventListener("click", evento => {

    evento.preventDefault();

    alternarFiltroOfertas();

    document.querySelector("#productos").scrollIntoView({
        block: "start"
    });

});


// ========================================
// 7. BUSCADOR DEL HEADER
// ========================================

btnBuscar.addEventListener("click", () => {

    document.querySelector("#productos").scrollIntoView({
        block: "start"
    });

    buscarProducto.focus({
        preventScroll: true
    });

});


// ========================================
// 8. MENÚ RESPONSIVE
// ========================================

function alternarMenu() {

    const menuAbierto =
        navegacion.classList.toggle("activa");

    btnMenu.setAttribute(
        "aria-expanded",
        menuAbierto
    );

    btnMenu.setAttribute(
        "aria-label",
        menuAbierto ? "Cerrar menú" : "Abrir menú"
    );

    btnMenu.innerHTML = menuAbierto
        ? '<i class="bi bi-x-lg"></i>'
        : '<i class="bi bi-list"></i>';

}


function cerrarMenu() {

    navegacion.classList.remove("activa");

    btnMenu.setAttribute("aria-expanded", "false");

    btnMenu.setAttribute("aria-label", "Abrir menú");

    btnMenu.innerHTML = '<i class="bi bi-list"></i>';

}


btnMenu.addEventListener(
    "click",
    alternarMenu
);


navegacion.querySelectorAll("a").forEach(enlace => {

    enlace.addEventListener(
        "click",
        cerrarMenu
    );

});


document.addEventListener("click", evento => {

    const clickDentroHeader =
        evento.target.closest(".header");

    if (!clickDentroHeader) {

        cerrarMenu();

    }

});


document.addEventListener("keydown", evento => {

    if (evento.key === "Escape") {

        cerrarMenu();

    }

});


// ========================================
// 9. APERTURA Y CIERRE DEL CARRITO
// ========================================

btnCarrito.addEventListener("click", () => {

    renderizarCarrito();

    if (!carritoPanel.open) {

        carritoPanel.showModal();

    }

});


cerrarCarrito.addEventListener("click", () => {

    carritoPanel.close();

});


carritoPanel.addEventListener("click", evento => {

    if (evento.target === carritoPanel) {

        const limites =
            carritoPanel.getBoundingClientRect();

        const clickFuera =
            evento.clientX < limites.left ||
            evento.clientX > limites.right ||
            evento.clientY < limites.top ||
            evento.clientY > limites.bottom;

        if (clickFuera) {

            carritoPanel.close();

        }

    }

});


// ========================================
// 10. FORMULARIO DE COMPRA
// ========================================

cerrarCheckout.addEventListener("click", () => {

    checkoutPanel.close();

    if (!carritoPanel.open) {

        carritoPanel.showModal();

    }

});


checkoutPanel.addEventListener("cancel", evento => {

    if (Swal.isVisible()) {

        evento.preventDefault();

        return;

    }

    evento.preventDefault();

    checkoutPanel.close();

    if (!carritoPanel.open) {

        carritoPanel.showModal();

    }

});


carritoPanel.addEventListener("cancel", evento => {

    if (Swal.isVisible()) {

        evento.preventDefault();

    }

});


// ========================================
// 11. INICIALIZACIÓN DE LA APLICACIÓN
// ========================================

async function iniciarAplicacion() {

    btnReintentar.disabled = true;

    btnCarrito.disabled = true;

    try {

        const cargaCorrecta = await cargarProductos();

        if (cargaCorrecta) {

            inicializarCarrito();

            btnCarrito.disabled = false;

        }

    } finally {

        btnReintentar.disabled = false;

    }

}


btnReintentar.addEventListener(
    "click",
    iniciarAplicacion
);


iniciarAplicacion();
