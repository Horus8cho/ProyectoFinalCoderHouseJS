
// ========================================
// NEXORY - CARRITO DE COMPRAS
// ========================================

import {
    obtenerProductoPorId,
    obtenerBaseDatos,
    calcularPrecioFinal,
    formatearPrecio,
    mostrarNotificacion
} from "./productos.js";


// ========================================
// 1. VARIABLES Y ESTADO
// ========================================

const CLAVE_CARRITO = "nexoryCarrito";

let carrito = [];
let cuponAplicado = null;
let procesandoCompra = false;


// ========================================
// 2. ELEMENTOS DEL DOM
// ========================================

const carritoPanel = document.querySelector("#carritoPanel");
const carritoVacio = document.querySelector("#carritoVacio");
const contenedorCarrito = document.querySelector("#contenedorCarrito");
const resumenCarrito = document.querySelector("#resumenCarrito");
const contadorCarrito = document.querySelector("#contadorCarrito");

const subtotalCarrito = document.querySelector("#subtotalCarrito");
const descuentoCarrito = document.querySelector("#descuentoCarrito");
const envioCarrito = document.querySelector("#envioCarrito");
const totalCarrito = document.querySelector("#totalCarrito");

const codigoCupon = document.querySelector("#codigoCupon");
const btnAplicarCupon = document.querySelector("#aplicarCupon");
const btnVaciarCarrito = document.querySelector("#vaciarCarrito");
const btnFinalizarCompra = document.querySelector("#finalizarCompra");

const checkoutPanel = document.querySelector("#checkoutPanel");
const formularioCompra = document.querySelector("#formularioCompra");
const totalCheckout = document.querySelector("#totalCheckout");


// ========================================
// 3. LOCAL STORAGE
// ========================================

function cargarCarrito() {

    try {

        const datosGuardados = JSON.parse(
            localStorage.getItem(CLAVE_CARRITO) || "[]"
        );

        if (!Array.isArray(datosGuardados)) {
            return [];
        }

        const carritoValidado = [];

        datosGuardados.forEach(elemento => {

            if (!elemento || !Number.isInteger(elemento.id)) {
                return;
            }

            const producto = obtenerProductoPorId(elemento.id);

            if (
                !producto ||
                producto.stock === 0 ||
                !Number.isInteger(elemento.cantidad) ||
                elemento.cantidad <= 0
            ) {
                return;
            }

            const existente = carritoValidado.find(
                item => item.id === producto.id
            );

            if (existente) {

                existente.cantidad = Math.min(
                    existente.cantidad + elemento.cantidad,
                    producto.stock
                );

            } else {

                carritoValidado.push({
                    id: producto.id,
                    cantidad: Math.min(
                        elemento.cantidad,
                        producto.stock
                    )
                });

            }

        });

        return carritoValidado;

    } catch (error) {

        return [];

    }

}


function guardarCarrito() {

    try {

        if (carrito.length === 0) {

            localStorage.removeItem(CLAVE_CARRITO);

        } else {

            localStorage.setItem(
                CLAVE_CARRITO,
                JSON.stringify(carrito)
            );

        }

        return true;

    } catch (error) {

        mostrarMensajeCarrito(
            "No se pudo guardar el carrito",
            "error"
        );

        return false;

    }

}


// ========================================
// 4. NOTIFICACIONES DEL CARRITO
// ========================================

function mostrarMensajeCarrito(mensaje, icono = "success") {

    const panelAbierto = checkoutPanel.open
        ? checkoutPanel
        : carritoPanel.open
            ? carritoPanel
            : document.body;

    Swal.fire({
        target: panelAbierto,
        toast: true,
        position: "top-end",
        icon: icono,
        title: mensaje,
        showConfirmButton: false,
        timer: 2200,
        timerProgressBar: true
    });

}


// ========================================
// 5. AGREGAR PRODUCTOS
// ========================================

export function agregarAlCarrito(id) {

    const producto = obtenerProductoPorId(id);

    if (!producto) {

        mostrarNotificacion(
            "El producto no está disponible",
            "error"
        );

        return;

    }

    if (producto.stock === 0) {

        mostrarNotificacion(
            "Este producto está agotado",
            "warning"
        );

        return;

    }

    const productoExistente = carrito.find(
        elemento => elemento.id === producto.id
    );

    if (productoExistente) {

        if (productoExistente.cantidad >= producto.stock) {

            mostrarNotificacion(
                "Alcanzaste el stock disponible",
                "warning"
            );

            return;

        }

        productoExistente.cantidad++;

    } else {

        carrito.push({
            id: producto.id,
            cantidad: 1
        });

    }

    const guardado = guardarCarrito();

    renderizarCarrito();

    if (guardado) {

        mostrarNotificacion(
            "Producto agregado al carrito"
        );

    }

}


// ========================================
// 6. MODIFICAR CANTIDADES
// ========================================

function modificarCantidad(id, cambio) {

    const elemento = carrito.find(
        item => item.id === Number(id)
    );

    const producto = obtenerProductoPorId(id);

    if (!elemento || !producto) {
        return;
    }

    const nuevaCantidad = elemento.cantidad + cambio;

    if (nuevaCantidad > producto.stock) {

        mostrarMensajeCarrito(
            "No hay más unidades disponibles",
            "warning"
        );

        return;

    }

    if (nuevaCantidad <= 0) {

        eliminarProducto(id);

        return;

    }

    elemento.cantidad = nuevaCantidad;

    guardarCarrito();
    renderizarCarrito();

}


// ========================================
// 7. ELIMINAR PRODUCTOS
// ========================================

function eliminarProducto(id) {

    carrito = carrito.filter(
        elemento => elemento.id !== Number(id)
    );

    if (carrito.length === 0) {

        cuponAplicado = null;
        codigoCupon.value = "";

    }

    const guardado = guardarCarrito();

    renderizarCarrito();

    if (guardado) {

        mostrarMensajeCarrito(
            "Producto eliminado del carrito",
            "info"
        );

    }

}


// ========================================
// 8. VACIAR CARRITO
// ========================================

async function vaciarCarritoCompleto() {

    if (carrito.length === 0) {
        return;
    }

    const respuesta = await Swal.fire({

        target: carritoPanel,

        icon: "warning",

        title: "¿Vaciar el carrito?",

        text: "Se eliminarán todos los productos agregados.",

        showCancelButton: true,

        confirmButtonText: "Sí, vaciar carrito",

        cancelButtonText: "Cancelar",

        reverseButtons: true

    });

    if (!respuesta.isConfirmed) {
        return;
    }

    carrito = [];
    cuponAplicado = null;

    codigoCupon.value = "";

    const guardado = guardarCarrito();

    renderizarCarrito();

    if (guardado) {

        mostrarMensajeCarrito(
            "Carrito vaciado correctamente"
        );

    }

}


// ========================================
// 9. CALCULAR SUBTOTAL
// ========================================

function calcularSubtotal() {

    return carrito.reduce((acumulador, elemento) => {

        const producto = obtenerProductoPorId(elemento.id);

        if (!producto) {
            return acumulador;
        }

        const precioFinal = calcularPrecioFinal(producto);

        return acumulador +
            precioFinal * elemento.cantidad;

    }, 0);

}


// ========================================
// 10. CALCULAR TOTALES
// ========================================

function calcularTotales() {

    const datos = obtenerBaseDatos();

    const subtotal = calcularSubtotal();

    const cuponValido =
        cuponAplicado &&
        subtotal >= cuponAplicado.compraMinima;

    const descuento = cuponValido
        ? Math.round(
            subtotal * cuponAplicado.descuento / 100
        )
        : 0;

    const subtotalConDescuento = subtotal - descuento;

    const costoEnvio =
        datos?.configuracion.costoEnvio ?? 250;

    const envioGratisDesde =
        datos?.configuracion.envioGratisDesde ?? 5000;

    const envio =
        subtotalConDescuento >= envioGratisDesde ||
        subtotal === 0
            ? 0
            : costoEnvio;

    const total = subtotalConDescuento + envio;

    return {
        subtotal,
        descuento,
        subtotalConDescuento,
        envio,
        total,
        envioGratisDesde
    };

}


// ========================================
// 11. APLICAR CUPONES
// ========================================

function aplicarCuponDescuento() {

    const datos = obtenerBaseDatos();

    if (!datos || carrito.length === 0) {
        return;
    }

    if (cuponAplicado) {

        cuponAplicado = null;
        codigoCupon.value = "";

        renderizarCarrito();

        mostrarMensajeCarrito(
            "Cupón eliminado",
            "info"
        );

        return;

    }

    const codigo = codigoCupon.value
        .trim()
        .toUpperCase();

    if (!codigo) {

        mostrarMensajeCarrito(
            "Ingresá un código de descuento",
            "warning"
        );

        return;

    }

    const cupon = datos.cupones.find(
        elemento =>
            elemento.codigo === codigo &&
            elemento.activo
    );

    if (!cupon) {

        mostrarMensajeCarrito(
            "El cupón no es válido",
            "error"
        );

        return;

    }

    const subtotal = calcularSubtotal();

    if (subtotal < cupon.compraMinima) {

        mostrarMensajeCarrito(
            `Compra mínima: ${formatearPrecio(cupon.compraMinima)}`,
            "warning"
        );

        return;

    }

    cuponAplicado = cupon;

    renderizarCarrito();

    mostrarMensajeCarrito(
        `¡Cupón aplicado! ${cupon.descuento}% de descuento`
    );

}


// ========================================
// 12. VALIDAR CUPÓN ACTIVO
// ========================================

function validarCuponActivo() {

    if (
        cuponAplicado &&
        (
            carrito.length === 0 ||
            calcularSubtotal() < cuponAplicado.compraMinima
        )
    ) {

        cuponAplicado = null;

        codigoCupon.value = "";

        mostrarMensajeCarrito(
            "El carrito ya no cumple las condiciones del cupón",
            "info"
        );

    }

}


// ========================================
// 13. CREAR TARJETAS DEL CARRITO
// ========================================

function crearItemCarrito(elemento) {

    const producto = obtenerProductoPorId(elemento.id);

    if (!producto) {
        return "";
    }

    const {
        id,
        nombre,
        imagen,
        stock,
        categoria
    } = producto;

    const { cantidad } = elemento;

    const precio = calcularPrecioFinal(producto);

    const totalProducto = precio * cantidad;

    const datos = obtenerBaseDatos();

    const categoriaProducto = datos.categorias.find(
        item => item.id === categoria
    );

    const icono =
        categoriaProducto?.icono || "bi-box-seam";

    return `
        <article class="carrito-item">

            <div class="carrito-item-imagen">

                <img
                    src="${imagen}"
                    alt="${nombre}"
                    data-imagen-carrito>

                <div class="carrito-imagen-provisional"
                    hidden aria-hidden="true">

                    <i class="bi ${icono}"></i>

                </div>

            </div>

            <div class="carrito-item-info">

                <h3>${nombre}</h3>

                <p class="carrito-item-precio">
                    ${formatearPrecio(precio)} por unidad
                </p>

                <div class="control-cantidad">

                    <button
                        type="button"
                        data-accion-carrito="disminuir"
                        data-id="${id}"
                        aria-label="Disminuir cantidad"
                        ${cantidad <= 1 ? "disabled" : ""}>

                        <i class="bi bi-dash"></i>

                    </button>

                    <span>${cantidad}</span>

                    <button
                        type="button"
                        data-accion-carrito="aumentar"
                        data-id="${id}"
                        aria-label="Aumentar cantidad"
                        ${cantidad >= stock ? "disabled" : ""}>

                        <i class="bi bi-plus"></i>

                    </button>

                </div>

                <p class="carrito-item-subtotal">

                    Subtotal:
                    <strong>
                        ${formatearPrecio(totalProducto)}
                    </strong>

                </p>

            </div>

            <button
                type="button"
                class="btn-eliminar"
                data-accion-carrito="eliminar"
                data-id="${id}"
                aria-label="Eliminar ${nombre}">

                <i class="bi bi-trash3"></i>

            </button>

        </article>
    `;

}


// ========================================
// 14. IMÁGENES PROVISIONALES
// ========================================

function configurarImagenesCarrito() {

    const imagenes = contenedorCarrito.querySelectorAll(
        "[data-imagen-carrito]"
    );

    imagenes.forEach(imagen => {

        function mostrarProvisional() {

            imagen.hidden = true;

            const provisional = imagen.parentElement
                .querySelector(".carrito-imagen-provisional");

            provisional.hidden = false;

        }

        imagen.addEventListener(
            "error",
            mostrarProvisional,
            { once: true }
        );

        if (imagen.complete && imagen.naturalWidth === 0) {

            mostrarProvisional();

        }

    });

}


// ========================================
// 15. BARRA DE ENVÍO GRATUITO
// ========================================

const barraEnvio = document.createElement("div");

barraEnvio.className = "progreso-envio";

barraEnvio.setAttribute("aria-live", "polite");

resumenCarrito.prepend(barraEnvio);


function actualizarBarraEnvio(totales) {

    const {
        subtotalConDescuento,
        envioGratisDesde
    } = totales;

    const montoRestante = Math.max(
        0,
        envioGratisDesde - subtotalConDescuento
    );

    const porcentaje = envioGratisDesde > 0
        ? Math.min(
            100,
            subtotalConDescuento / envioGratisDesde * 100
        )
        : 100;

    barraEnvio.innerHTML = `
        <p class="${montoRestante === 0 ? "envio-gratis" : ""}">

            <i class="bi bi-truck"></i>

            ${montoRestante === 0
                ? "¡Conseguiste envío gratis!"
                : `Te faltan ${formatearPrecio(montoRestante)}
                   para el envío gratis.`}

        </p>

        <div class="progreso-envio-fondo">

            <div
                class="progreso-envio-barra"
                style="width: ${porcentaje}%">

            </div>

        </div>
    `;

}


// ========================================
// 16. ACTUALIZAR RESUMEN
// ========================================

function actualizarResumen() {

    const totales = calcularTotales();

    const {
        subtotal,
        descuento,
        envio,
        total
    } = totales;

    subtotalCarrito.textContent =
        formatearPrecio(subtotal);

    descuentoCarrito.textContent =
        descuento > 0
            ? `- ${formatearPrecio(descuento)}`
            : formatearPrecio(0);

    envioCarrito.textContent =
        envio === 0 && subtotal > 0
            ? "Gratis"
            : formatearPrecio(envio);

    totalCarrito.textContent =
        formatearPrecio(total);

    totalCheckout.textContent =
        formatearPrecio(total);

    actualizarBarraEnvio(totales);

    codigoCupon.disabled = Boolean(cuponAplicado);

    btnAplicarCupon.textContent = cuponAplicado
        ? "Quitar"
        : "Aplicar";

    if (cuponAplicado) {

        codigoCupon.value = cuponAplicado.codigo;

    }

}


// ========================================
// 17. RENDERIZAR CARRITO
// ========================================

export function renderizarCarrito() {

    validarCuponActivo();

    const cantidadTotal = carrito.reduce(
        (acumulador, elemento) =>
            acumulador + elemento.cantidad,
        0
    );

    contadorCarrito.textContent = cantidadTotal;

    carritoVacio.hidden = carrito.length > 0;

    resumenCarrito.hidden = carrito.length === 0;

    contenedorCarrito.innerHTML = carrito
        .map(crearItemCarrito)
        .join("");

    configurarImagenesCarrito();

    actualizarResumen();

}


// ========================================
// 18. ABRIR FORMULARIO DE COMPRA
// ========================================

function abrirFormularioCompra() {

    if (carrito.length === 0) {

        mostrarMensajeCarrito(
            "Tu carrito está vacío",
            "warning"
        );

        return;

    }

    const { total } = calcularTotales();

    totalCheckout.textContent =
        formatearPrecio(total);

    carritoPanel.close();

    if (!checkoutPanel.open) {

        checkoutPanel.showModal();

    }

}


// ========================================
// 19. CONFIRMAR PEDIDO
// ========================================

async function confirmarPedido(evento) {

    evento.preventDefault();

    if (procesandoCompra || carrito.length === 0) {
        return;
    }

    const datosFormulario = Object.fromEntries(
        new FormData(formularioCompra)
    );

    const {
        nombre,
        email,
        direccion,
        departamento,
        metodoPago
    } = datosFormulario;

    if (
        !nombre?.trim() ||
        !email?.trim() ||
        !direccion?.trim() ||
        !departamento ||
        !metodoPago
    ) {

        mostrarMensajeCarrito(
            "Completá todos los campos",
            "warning"
        );

        return;

    }

    const datos = obtenerBaseDatos();

    if (!datos || !datos.departamentos.includes(departamento)) {

        mostrarMensajeCarrito(
            "Seleccioná un departamento válido",
            "warning"
        );

        return;

    }

    const stockValido = carrito.every(elemento => {

        const producto = obtenerProductoPorId(elemento.id);

        return producto &&
            elemento.cantidad <= producto.stock;

    });

    if (!stockValido) {

        mostrarMensajeCarrito(
            "Revisá el stock de los productos",
            "error"
        );

        return;

    }

    procesandoCompra = true;

    const botonConfirmar = formularioCompra.querySelector(
        'button[type="submit"]'
    );

    botonConfirmar.disabled = true;

    try {

        const totales = calcularTotales();

        const respuesta = await Swal.fire({

            target: checkoutPanel,

            icon: "question",

            title: "¿Confirmar pedido?",

            text: `El total de tu compra es de ${
                formatearPrecio(totales.total)
            }. No se realizará ningún cobro real.`,

            showCancelButton: true,

            confirmButtonText: "Confirmar compra",

            cancelButtonText: "Volver",

            reverseButtons: true

        });

        if (!respuesta.isConfirmed) {
            return;
        }

        const numeroPedido = `NX-${Date.now()}`;

        const fecha = new Date().toLocaleString("es-UY");

        const productosComprados = carrito.map(elemento => {

            const producto = obtenerProductoPorId(elemento.id);

            return {
                nombre: producto.nombre,
                cantidad: elemento.cantidad,
                subtotal:
                    calcularPrecioFinal(producto) *
                    elemento.cantidad
            };

        });

        // Se elimina únicamente el storage del carrito.
        // Los favoritos permanecen guardados.

        try {

            localStorage.removeItem(CLAVE_CARRITO);

        } catch (error) {

            mostrarMensajeCarrito(
                "No se pudo finalizar el pedido. Intentá nuevamente.",
                "error"
            );

            return;

        }

        carrito = [];
        cuponAplicado = null;

        codigoCupon.value = "";

        formularioCompra.reset();

        renderizarCarrito();

        checkoutPanel.close();

        await mostrarComprobante(
            numeroPedido,
            fecha,
            productosComprados,
            totales
        );

    } finally {

        procesandoCompra = false;

        botonConfirmar.disabled = false;

    }

}


// ========================================
// 20. COMPROBANTE DE COMPRA
// ========================================

async function mostrarComprobante(
    numeroPedido,
    fecha,
    productosComprados,
    totales
) {

    const listado = productosComprados.map(producto => `
        <div class="comprobante-producto">

            <span>
                ${producto.cantidad} × ${producto.nombre}
            </span>

            <strong>
                ${formatearPrecio(producto.subtotal)}
            </strong>

        </div>
    `).join("");

    const {
        subtotal,
        descuento,
        envio,
        total
    } = totales;

    await Swal.fire({

        icon: "success",

        title: "¡Compra realizada!",

        width: 600,

        html: `
            <div class="comprobante-compra">

                <div class="comprobante-marca">
                    NEXORY
                </div>

                <p>Gracias por elegirnos.</p>

                <div class="comprobante-datos">

                    <p>
                        <strong>Número de pedido:</strong>
                        ${numeroPedido}
                    </p>

                    <p>
                        <strong>Fecha:</strong>
                        ${fecha}
                    </p>

                </div>

                <h3>Resumen del pedido</h3>

                ${listado}

                <div class="comprobante-totales">

                    <div>
                        <span>Subtotal</span>
                        <strong>
                            ${formatearPrecio(subtotal)}
                        </strong>
                    </div>

                    <div>
                        <span>Descuento</span>
                        <strong>
                            - ${formatearPrecio(descuento)}
                        </strong>
                    </div>

                    <div>
                        <span>Envío</span>
                        <strong>
                            ${envio === 0
                                ? "Gratis"
                                : formatearPrecio(envio)}
                        </strong>
                    </div>

                    <div class="comprobante-total">
                        <span>Total</span>
                        <strong>
                            ${formatearPrecio(total)}
                        </strong>
                    </div>

                </div>

                <p class="comprobante-aviso">
                    Compra simulada con fines educativos.
                    No se realizó ningún cobro real.
                </p>

            </div>
        `,

        confirmButtonText: "Seguir comprando",

        allowOutsideClick: false

    });

}


// ========================================
// 21. EVENTOS DEL CARRITO
// ========================================

contenedorCarrito.addEventListener("click", evento => {

    const boton = evento.target.closest(
        "[data-accion-carrito]"
    );

    if (!boton || boton.disabled) {
        return;
    }

    const id = Number(boton.dataset.id);

    const accion = boton.dataset.accionCarrito;

    switch (accion) {

        case "aumentar":

            modificarCantidad(id, 1);

            break;

        case "disminuir":

            modificarCantidad(id, -1);

            break;

        case "eliminar":

            eliminarProducto(id);

            break;

    }

});


btnAplicarCupon.addEventListener(
    "click",
    aplicarCuponDescuento
);


codigoCupon.addEventListener("keydown", evento => {

    if (evento.key === "Enter") {

        evento.preventDefault();

        aplicarCuponDescuento();

    }

});


btnVaciarCarrito.addEventListener(
    "click",
    vaciarCarritoCompleto
);


btnFinalizarCompra.addEventListener(
    "click",
    abrirFormularioCompra
);


formularioCompra.addEventListener(
    "submit",
    confirmarPedido
);


// ========================================
// 22. INICIALIZAR CARRITO
// ========================================

export function inicializarCarrito() {

    carrito = cargarCarrito();

    renderizarCarrito();

}
