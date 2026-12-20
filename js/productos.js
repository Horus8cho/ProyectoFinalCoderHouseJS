
// ========================================
// NEXORY - GESTIÓN DE PRODUCTOS
// ========================================


// ========================================
// 1. VARIABLES Y ESTADO
// ========================================

const URL_DATOS = "./data/productos.json";
const CLAVE_FAVORITOS = "nexoryFavoritos";

let baseDatos = null;
let productos = [];
let categorias = [];
let productosFiltrados = [];

let cantidadVisible = 12;
let productosPorPagina = 12;

let soloFavoritos = false;
let soloOfertas = false;

let favoritos = cargarFavoritos();


// ========================================
// 2. ELEMENTOS DEL DOM
// ========================================

const contenedorProductos =
    document.querySelector("#contenedorProductos");

const contenedorCategorias =
    document.querySelector("#contenedorCategorias");

const buscarProducto =
    document.querySelector("#buscarProducto");

const filtroCategoria =
    document.querySelector("#filtroCategoria");

const filtroMarca =
    document.querySelector("#filtroMarca");

const ordenProductos =
    document.querySelector("#ordenProductos");

const contadorProductos =
    document.querySelector("#contadorProductos");

const contadorFavoritos =
    document.querySelector("#contadorFavoritos");

const btnFavoritos =
    document.querySelector("#btnFavoritos");

const verOfertas =
    document.querySelector("#verOfertas");

const cargando =
    document.querySelector("#cargando");

const errorCarga =
    document.querySelector("#errorCarga");

const sinResultados =
    document.querySelector("#sinResultados");

const cargarMas =
    document.querySelector("#cargarMas");

const departamentoCliente =
    document.querySelector("#departamentoCliente");


// ========================================
// 3. FUNCIONES GENERALES
// ========================================

export function formatearPrecio(precio) {

    return new Intl.NumberFormat("es-UY", {
        style: "currency",
        currency: "UYU",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(precio);

}


export function calcularPrecioFinal(producto) {

    const { precio, descuento } = producto;

    return Math.round(
        precio - precio * (descuento / 100)
    );

}


export function obtenerProductoPorId(id) {

    return productos.find(
        producto => producto.id === Number(id)
    );

}


export function obtenerBaseDatos() {

    return baseDatos;

}


export function obtenerProductos() {

    return productos;

}


function normalizarTexto(texto) {

    return String(texto || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");

}


// ========================================
// 4. NOTIFICACIONES
// ========================================

export function mostrarNotificacion(
    mensaje,
    icono = "success"
) {

    Swal.fire({
        toast: true,
        position: "top-end",
        icon: icono,
        title: mensaje,
        showConfirmButton: false,
        timer: 2500,
        timerProgressBar: true
    });

}


// ========================================
// 5. CARGA ASÍNCRONA DEL JSON
// ========================================

export async function cargarProductos() {

    cargando.hidden = false;
    errorCarga.hidden = true;
    sinResultados.hidden = true;
    cargarMas.hidden = true;

    contenedorProductos.innerHTML = "";
    contadorProductos.textContent = "Cargando productos...";

    cambiarEstadoFiltros(true);

    try {

        const respuesta = await fetch(URL_DATOS);

        if (!respuesta.ok) {

            throw new Error(
                `Error HTTP: ${respuesta.status}`
            );

        }

        const datos = await respuesta.json();

        if (
            !Array.isArray(datos.productos) ||
            !Array.isArray(datos.categorias) ||
            !Array.isArray(datos.departamentos) ||
            !Array.isArray(datos.cupones) ||
            !datos.configuracion
        ) {

            throw new Error(
                "La estructura del JSON no es válida."
            );

        }

        baseDatos = datos;

        productos = datos.productos;
        categorias = datos.categorias;

        productosPorPagina =
            datos.configuracion.productosPorPagina || 12;

        cantidadVisible = productosPorPagina;

        favoritos = favoritos.filter(id =>
            productos.some(producto => producto.id === id)
        );

        generarCategorias();
        generarFiltros();
        generarDepartamentos();

        actualizarContadorFavoritos();
        aplicarFiltros();

        mostrarNotificacion(
            "¡Bienvenido a NEXORY!"
        );

        return true;

    } catch (error) {

        baseDatos = null;
        productos = [];
        categorias = [];
        productosFiltrados = [];

        contenedorProductos.innerHTML = "";
        contenedorCategorias.innerHTML = "";

        contadorProductos.textContent =
            "No se pudieron cargar los productos";

        errorCarga.hidden = false;

        Swal.fire({
            icon: "error",
            title: "Error de carga",
            text: "No pudimos obtener los productos. Verificá la conexión y las rutas de los archivos.",
            confirmButtonText: "Entendido"
        });

        return false;

    } finally {

        cargando.hidden = true;

        cambiarEstadoFiltros(baseDatos === null);

    }

}


function cambiarEstadoFiltros(deshabilitado) {

    buscarProducto.disabled = deshabilitado;
    filtroCategoria.disabled = deshabilitado;
    filtroMarca.disabled = deshabilitado;
    ordenProductos.disabled = deshabilitado;
    btnFavoritos.disabled = deshabilitado;

    document.querySelector("#limpiarFiltros").disabled =
        deshabilitado;

}


// ========================================
// 6. GENERAR CATEGORÍAS
// ========================================

function generarCategorias() {

    contenedorCategorias.innerHTML = categorias
        .map(categoria => {

            const { id, nombre, icono } = categoria;

            const cantidad = productos.filter(
                producto => producto.categoria === id
            ).length;

            return `
                <button
                    type="button"
                    class="categoria-card"
                    data-categoria="${id}"
                    aria-pressed="false">

                    <i class="bi ${icono}"
                        aria-hidden="true"></i>

                    <h3>${nombre}</h3>

                    <p>${cantidad} productos</p>

                </button>
            `;

        })
        .join("");

}


// ========================================
// 7. GENERAR FILTROS
// ========================================

function generarFiltros() {

    filtroCategoria.innerHTML = `
        <option value="todos">
            Todas las categorías
        </option>
    `;

    categorias.forEach(categoria => {

        const opcion = document.createElement("option");

        opcion.value = categoria.id;
        opcion.textContent = categoria.nombre;

        filtroCategoria.appendChild(opcion);

    });


    const marcas = [
        ...new Set(
            productos.map(producto => producto.marca)
        )
    ].sort((primeraMarca, segundaMarca) =>
        primeraMarca.localeCompare(segundaMarca, "es")
    );


    filtroMarca.innerHTML = `
        <option value="todos">
            Todas las marcas
        </option>
    `;

    marcas.forEach(marca => {

        const opcion = document.createElement("option");

        opcion.value = marca;
        opcion.textContent = marca;

        filtroMarca.appendChild(opcion);

    });

}


// ========================================
// 8. DEPARTAMENTOS DE URUGUAY
// ========================================

function generarDepartamentos() {

    departamentoCliente.innerHTML = `
        <option value="">
            Seleccioná un departamento
        </option>
    `;

    baseDatos.departamentos.forEach(departamento => {

        const opcion = document.createElement("option");

        opcion.value = departamento;
        opcion.textContent = departamento;

        departamentoCliente.appendChild(opcion);

    });

}


// ========================================
// 9. ESTADO DEL STOCK
// ========================================

function generarEstadoStock(stock) {

    if (stock === 0) {

        return `
            <span class="producto-stock agotado">
                Sin stock
            </span>
        `;

    }

    if (stock <= 5) {

        return `
            <span class="producto-stock ultimas-unidades">
                ¡Últimas ${stock} unidades!
            </span>
        `;

    }

    return `
        <span class="producto-stock">
            Stock disponible: ${stock}
        </span>
    `;

}


// ========================================
// 10. ETIQUETAS DE PRODUCTOS
// ========================================

function generarEtiqueta(producto) {

    const { descuento, nuevo, destacado } = producto;

    if (descuento > 0) {

        return `
            <span class="producto-etiqueta oferta">
                -${descuento}%
            </span>
        `;

    }

    if (nuevo) {

        return `
            <span class="producto-etiqueta nuevo">
                NUEVO
            </span>
        `;

    }

    if (destacado) {

        return `
            <span class="producto-etiqueta">
                DESTACADO
            </span>
        `;

    }

    return "";

}


// ========================================
// 11. CREAR TARJETAS DE PRODUCTOS
// ========================================

function crearTarjetaProducto(producto) {

    const {
        id,
        nombre,
        marca,
        categoria,
        precio,
        descuento,
        stock,
        imagen,
        descripcion
    } = producto;

    const precioFinal = calcularPrecioFinal(producto);

    const favorito = esFavorito(id);

    const categoriaProducto = categorias.find(
        elemento => elemento.id === categoria
    );

    const iconoCategoria =
        categoriaProducto?.icono || "bi-box-seam";

    const precioAnterior = descuento > 0
        ? `
            <span class="precio-anterior">
                ${formatearPrecio(precio)}
            </span>
        `
        : "";

    return `
        <article class="producto-card"
            data-id="${id}">

            <div class="producto-imagen">

                ${generarEtiqueta(producto)}

                <button
                    type="button"
                    class="btn-favorito ${favorito ? "activo" : ""}"
                    data-accion="favorito"
                    data-id="${id}"
                    aria-pressed="${favorito}"
                    aria-label="${favorito
                        ? "Quitar de favoritos"
                        : "Agregar a favoritos"}">

                    <i class="bi ${favorito
                        ? "bi-heart-fill"
                        : "bi-heart"}"></i>

                </button>

                <img
                    src="${imagen}"
                    alt="${nombre}"
                    loading="lazy"
                    data-imagen-producto>

                <div class="imagen-provisional"
                    aria-hidden="true" hidden>

                    <i class="bi ${iconoCategoria}"></i>

                    <span>NEXORY</span>

                </div>

            </div>

            <div class="producto-info">

                <span class="producto-marca">
                    ${marca}
                </span>

                <h3 class="producto-nombre">
                    ${nombre}
                </h3>

                <p class="producto-descripcion">
                    ${descripcion}
                </p>

                <div class="producto-precios">

                    <strong class="producto-precio">
                        ${formatearPrecio(precioFinal)}
                    </strong>

                    ${precioAnterior}

                </div>

                ${generarEstadoStock(stock)}

                <div class="producto-acciones">

                    <button
                        type="button"
                        class="btn-agregar"
                        data-accion="agregar"
                        data-id="${id}"
                        ${stock === 0 ? "disabled" : ""}>

                        <i class="bi bi-cart-plus"></i>

                        ${stock === 0
                            ? "Agotado"
                            : "Agregar al carrito"}

                    </button>

                    <button
                        type="button"
                        class="btn-detalles"
                        data-accion="detalles"
                        data-id="${id}"
                        aria-label="Ver detalles de ${nombre}"
                        title="Ver detalles">

                        <i class="bi bi-eye"></i>

                    </button>

                </div>

            </div>

        </article>
    `;

}


// ========================================
// 12. RENDERIZAR PRODUCTOS
// ========================================

export function renderizarProductos() {

    const productosVisibles = productosFiltrados.slice(
        0,
        cantidadVisible
    );

    contenedorProductos.innerHTML = productosVisibles
        .map(crearTarjetaProducto)
        .join("");

    configurarImagenesProvisionales();

    contadorProductos.textContent =
        `Mostrando ${productosVisibles.length} de ` +
        `${productosFiltrados.length} productos`;

    sinResultados.hidden =
        productosFiltrados.length !== 0;

    cargarMas.hidden =
        cantidadVisible >= productosFiltrados.length;

}


// ========================================
// 13. IMÁGENES PROVISIONALES
// ========================================

function configurarImagenesProvisionales() {

    const imagenes = contenedorProductos
        .querySelectorAll("[data-imagen-producto]");

    imagenes.forEach(imagen => {

        function mostrarImagenProvisional() {

            imagen.hidden = true;

            const provisional = imagen.parentElement
                .querySelector(".imagen-provisional");

            if (provisional) {

                provisional.hidden = false;

            }

        }

        imagen.addEventListener(
            "error",
            mostrarImagenProvisional,
            { once: true }
        );

        if (imagen.complete && imagen.naturalWidth === 0) {

            mostrarImagenProvisional();

        }

    });

}


// ========================================
// 14. BUSCADOR Y FILTROS
// ========================================

export function aplicarFiltros() {

    const textoBusqueda =
        normalizarTexto(buscarProducto.value.trim());

    const categoriaSeleccionada =
        filtroCategoria.value || "todos";

    const marcaSeleccionada =
        filtroMarca.value || "todos";

    const ordenSeleccionado =
        ordenProductos.value || "predeterminado";


    productosFiltrados = productos.filter(producto => {

        const textoProducto = normalizarTexto(
            `${producto.nombre} ${producto.marca} ${producto.descripcion}`
        );

        const coincideBusqueda =
            textoProducto.includes(textoBusqueda);

        const coincideCategoria =
            categoriaSeleccionada === "todos" ||
            producto.categoria === categoriaSeleccionada;

        const coincideMarca =
            marcaSeleccionada === "todos" ||
            producto.marca === marcaSeleccionada;

        const coincideFavoritos =
            !soloFavoritos || esFavorito(producto.id);

        const coincideOfertas =
            !soloOfertas || producto.descuento > 0;

        return (
            coincideBusqueda &&
            coincideCategoria &&
            coincideMarca &&
            coincideFavoritos &&
            coincideOfertas
        );

    });


    switch (ordenSeleccionado) {

        case "menor-precio":

            productosFiltrados.sort(
                (primerProducto, segundoProducto) =>
                    calcularPrecioFinal(primerProducto) -
                    calcularPrecioFinal(segundoProducto)
            );

            break;


        case "mayor-precio":

            productosFiltrados.sort(
                (primerProducto, segundoProducto) =>
                    calcularPrecioFinal(segundoProducto) -
                    calcularPrecioFinal(primerProducto)
            );

            break;


        case "nombre-asc":

            productosFiltrados.sort(
                (primerProducto, segundoProducto) =>
                    primerProducto.nombre.localeCompare(
                        segundoProducto.nombre,
                        "es"
                    )
            );

            break;


        case "nombre-desc":

            productosFiltrados.sort(
                (primerProducto, segundoProducto) =>
                    segundoProducto.nombre.localeCompare(
                        primerProducto.nombre,
                        "es"
                    )
            );

            break;


        default:

            productosFiltrados.sort(
                (primerProducto, segundoProducto) =>
                    primerProducto.id - segundoProducto.id
            );

            break;

    }


    cantidadVisible = productosPorPagina;

    actualizarCategoriasActivas();
    renderizarProductos();

}


// ========================================
// 15. SELECCIONAR CATEGORÍA
// ========================================

export function seleccionarCategoria(categoria) {

    filtroCategoria.value = categoria;

    aplicarFiltros();

    document.querySelector("#productos")
        .scrollIntoView({
            block: "start"
        });

}


function actualizarCategoriasActivas() {

    const tarjetas = contenedorCategorias
        .querySelectorAll(".categoria-card");

    tarjetas.forEach(tarjeta => {

        const activa =
            tarjeta.dataset.categoria === filtroCategoria.value;

        tarjeta.classList.toggle("activa", activa);

        tarjeta.setAttribute("aria-pressed", activa);

    });

}


// ========================================
// 16. LIMPIAR FILTROS
// ========================================

export function limpiarFiltros() {

    buscarProducto.value = "";
    filtroCategoria.value = "todos";
    filtroMarca.value = "todos";
    ordenProductos.value = "predeterminado";

    soloFavoritos = false;
    soloOfertas = false;

    actualizarEstadoBotones();

    aplicarFiltros();

}


// ========================================
// 17. PAGINACIÓN
// ========================================

export function mostrarMasProductos() {

    cantidadVisible += productosPorPagina;

    renderizarProductos();

}


// ========================================
// 18. SISTEMA DE FAVORITOS
// ========================================

function cargarFavoritos() {

    try {

        const datosGuardados =
            localStorage.getItem(CLAVE_FAVORITOS);

        const datos = JSON.parse(datosGuardados || "[]");

        return Array.isArray(datos)
            ? [...new Set(datos.filter(Number.isInteger))]
            : [];

    } catch (error) {

        return [];

    }

}


function guardarFavoritos() {

    localStorage.setItem(
        CLAVE_FAVORITOS,
        JSON.stringify(favoritos)
    );

}


function esFavorito(id) {

    return favoritos.includes(Number(id));

}


function actualizarContadorFavoritos() {

    contadorFavoritos.textContent = favoritos.length;

}


export function alternarFavorito(id) {

    const producto = obtenerProductoPorId(id);

    if (!producto) {

        return;

    }

    const favoritosAnteriores = [...favoritos];

    const yaEsFavorito = esFavorito(producto.id);

    if (yaEsFavorito) {

        favoritos = favoritos.filter(
            favorito => favorito !== producto.id
        );

    } else {

        favoritos.push(producto.id);

    }

    try {

        guardarFavoritos();

    } catch (error) {

        favoritos = favoritosAnteriores;

        mostrarNotificacion(
            "No se pudieron guardar los favoritos",
            "error"
        );

        return;

    }

    actualizarContadorFavoritos();

    if (soloFavoritos) {

        productosFiltrados = productosFiltrados.filter(
            elemento => esFavorito(elemento.id)
        );

    }

    renderizarProductos();

    mostrarNotificacion(
        yaEsFavorito
            ? "Producto eliminado de favoritos"
            : "Producto agregado a favoritos",
        yaEsFavorito ? "info" : "success"
    );

}


// ========================================
// 19. FILTRO DE FAVORITOS Y OFERTAS
// ========================================

export function alternarFiltroFavoritos() {

    if (!baseDatos) {

        return;

    }

    soloFavoritos = !soloFavoritos;

    actualizarEstadoBotones();
    aplicarFiltros();

    document.querySelector("#productos")
        .scrollIntoView({
            block: "start"
        });

}


export function alternarFiltroOfertas() {

    if (!baseDatos) {

        return;

    }

    soloOfertas = !soloOfertas;

    actualizarEstadoBotones();
    aplicarFiltros();

    mostrarNotificacion(
        soloOfertas
            ? "Mostrando productos en oferta"
            : "Mostrando todas las ofertas y productos",
        "info"
    );

}


function actualizarEstadoBotones() {

    btnFavoritos.classList.toggle(
        "activo",
        soloFavoritos
    );

    btnFavoritos.setAttribute(
        "aria-pressed",
        soloFavoritos
    );

    verOfertas.classList.toggle(
        "activo",
        soloOfertas
    );

}


// ========================================
// 20. DETALLES DEL PRODUCTO
// ========================================

export function mostrarDetallesProducto(id) {

    const producto = obtenerProductoPorId(id);

    if (!producto) {

        return;

    }

    const {
        nombre,
        marca,
        categoria,
        descripcion,
        imagen,
        stock,
        descuento
    } = producto;

    const categoriaProducto = categorias.find(
        elemento => elemento.id === categoria
    );

    Swal.fire({

        title: nombre,

        imageUrl: imagen,
        imageAlt: nombre,
        imageWidth: 230,
        imageHeight: 200,

        width: 600,

        html: `
            <div class="detalles-producto">

                <p>
                    <strong>Marca:</strong>
                    ${marca}
                </p>

                <p>
                    <strong>Categoría:</strong>
                    ${categoriaProducto?.nombre || categoria}
                </p>

                <p>
                    <strong>Descripción:</strong>
                    ${descripcion}
                </p>

                <p>
                    <strong>Descuento:</strong>
                    ${descuento}%
                </p>

                ${generarEstadoStock(stock)}

                <p class="producto-precio">
                    ${formatearPrecio(
                        calcularPrecioFinal(producto)
                    )}
                </p>

            </div>
        `,

        confirmButtonText: "Cerrar",

        didOpen: popup => {

            const imagenModal =
                popup.querySelector(".swal2-image");

            if (!imagenModal) {

                return;

            }

            function ocultarImagen() {

                imagenModal.style.display = "none";

            }

            imagenModal.addEventListener(
                "error",
                ocultarImagen,
                { once: true }
            );

            if (
                imagenModal.complete &&
                imagenModal.naturalWidth === 0
            ) {

                ocultarImagen();

            }

        }

    });

}
