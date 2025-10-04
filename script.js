let reservas = [];
let editIndex = -1;
// DURACION DE ACTIVIDAD PREDETERMINADA EN HORAS
const DURACION_ACTIVIDAD_HRS = 1; 

// --- ESTRUCTURA DE DATOS PARA FILTRADO DE CARRERAS ---
const CARRERAS_POR_FACULTAD = {
    "Ciencias e Ingeniería": [
        "Ingeniería de Sistemas e Informática",
        "Ingeniería Electrónica con mención en Telecomunicaciones",
        "Ingeniería Industrial",
        "Ingeniería Ambiental"
    ],
    "Ciencias Contables, Económicas y Financieras": [
        "Marketing y Negocios Internacionales",
        "Contabilidad con mención en Finanzas",
        "Administración"
    ],
    "Humanidades y Ciencias Sociales": [
        "Educación Primaria e Interculturalidad",
        "Educación Inicial",
        "Comunicación y Medios digitales",
        "Derecho"
    ],
    "Ciencias de la Salud": [
        "Psicología",
        "Enfermería",
        "Farmacia y Bioquímica",
        "Nutrición y Dietética"
    ]
};
// ----------------------------------------------------


// Referencias a elementos del DOM
const form = document.getElementById('reservaForm');
const nombreInput = document.getElementById('nombre');
const matriculaInput = document.getElementById('matricula');
const actividadSelect = document.getElementById('actividad');
const fechaInput = document.getElementById('fecha');

// NUEVAS REFERENCIAS A LOS SELECTS
const facultadSelect = document.getElementById('facultad');
const carreraSelect = document.getElementById('carrera');

const cicloSelect = document.getElementById('ciclo');
const horarioDisponibleSelect = document.getElementById('horarioDisponible'); 

const matricularInput = document.getElementById('matricular');
const btnGuardar = document.getElementById('btnGuardar');
const btnCancelar = document.getElementById('btnCancelar');
const tablaBody = document.querySelector('#tablaReservas tbody');


// --- LÓGICA DE FILTRADO DE CARRERAS ---

/**
 * Filtra y carga las carreras en el select de Carrera, 
 * basado en la Facultad seleccionada.
 */
function actualizarCarreras() {
    const facultadSeleccionada = facultadSelect.value;
    carreraSelect.innerHTML = ''; // Limpiar opciones anteriores

    if (facultadSeleccionada && CARRERAS_POR_FACULTAD[facultadSeleccionada]) {
        carreraSelect.disabled = false;
        carreraSelect.innerHTML = '<option value="">Seleccione Carrera</option>';
        
        CARRERAS_POR_FACULTAD[facultadSeleccionada].forEach(carrera => {
            const option = document.createElement('option');
            option.value = carrera;
            option.textContent = carrera;
            carreraSelect.appendChild(option);
        });
    } else {
        carreraSelect.disabled = true;
        carreraSelect.innerHTML = '<option value="">Seleccione Facultad primero</option>';
    }
}


// --- LÓGICA DE HORARIOS (MANTENIDA) ---

/**
 * Función auxiliar para formatear la hora (HH:MM)
 */
function formatTime(date) {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
}

/**
 * Genera una lista de todos los posibles slots de 1 hora entre 8:00 y 20:00.
 * @returns {Array<object>} Lista de {inicio: 'HH:MM', fin: 'HH:MM'}
 */
function generarSlotsPosibles() {
    const slots = [];
    // Horario laboral simulado: de 08:00 a 20:00
    for (let h = 8; h < 20; h++) { 
        let inicio = new Date();
        inicio.setHours(h, 0, 0, 0);
        
        let fin = new Date(inicio.getTime());
        fin.setHours(fin.getHours() + DURACION_ACTIVIDAD_HRS); // Añade 1 hora
        
        if (fin.getHours() <= 20) { // Asegura que el fin sea antes o a las 20:00
            slots.push({
                inicio: formatTime(inicio),
                fin: formatTime(fin)
            });
        }
    }
    return slots;
}

/**
 * Filtra los slots disponibles basándose en las reservas existentes 
 * para la actividad y fecha seleccionadas.
 */
function actualizarHorariosDisponibles() {
    const actividad = actividadSelect.value;
    const fecha = fechaInput.value;
    
    // Resetear el select de horarios
    horarioDisponibleSelect.innerHTML = '<option value="">Cargando horarios...</option>';
    
    if (!actividad || !fecha) {
        horarioDisponibleSelect.innerHTML = '<option value="">Horario (Seleccione Actividad y Fecha)</option>';
        return;
    }
    
    const todosLosSlots = generarSlotsPosibles();
    const reservasEnMismoDia = reservas.filter(res => 
        res.actividad === actividad && res.fecha === fecha
    );

    const slotsDisponibles = todosLosSlots.filter(slot => {
        const conflicto = reservasEnMismoDia.some(reserva => {
            return (slot.inicio < reserva.horarioFin && slot.fin > reserva.horarioInicio);
        });
        
        return !conflicto;
    });

    // Rellenar el select con los slots disponibles
    horarioDisponibleSelect.innerHTML = '<option value="">Seleccione Horario Disponible</option>';
    if (slotsDisponibles.length === 0) {
        horarioDisponibleSelect.innerHTML = '<option value="">⌚ NO HAY HORARIOS DISPONIBLES</option>';
    } else {
        slotsDisponibles.forEach(slot => {
            const horarioTexto = `${slot.inicio} - ${slot.fin}`;
            const option = document.createElement('option');
            option.value = `${slot.inicio}-${slot.fin}`; 
            option.textContent = horarioTexto;
            horarioDisponibleSelect.appendChild(option);
        });
    }
}

// --- LÓGICA PRINCIPAL (CRUD) ---

/**
 * Valida los campos del formulario.
 */
function validarCampos() {
    const matricula = matriculaInput.value.trim();
    if (!/^[a-zA-Z0-9]{8}$/.test(matricula)) {
        alert('⌚ El código de matrícula debe tener exactamente 8 caracteres alfanuméricos.');
        return false;
    }

    const fechaSeleccionada = new Date(fechaInput.value);
    const hoy = new Date();
    hoy.setHours(0,0,0,0);
    if (fechaSeleccionada < hoy) {
        alert('⌚ La fecha de la reserva debe ser hoy o una fecha futura.');
        return false;
    }

    if (horarioDisponibleSelect.value === "") {
        alert('⌚ Debe seleccionar un horario disponible.');
        return false;
    }
    
    return true;
}

/**
 * Limpia el formulario y resetea el modo de edición.
 */
function limpiarFormulario() {
    form.reset(); 
    editIndex = -1;
    btnGuardar.textContent = 'Agregar Reserva';
    btnGuardar.classList.remove('btn-warning');
    btnGuardar.classList.add('btn-success');
    btnCancelar.style.display = 'none';
    
    // Reiniciar los selects dependientes
    facultadSelect.value = "";
    actualizarCarreras(); // Reinicia el select de carreras
    horarioDisponibleSelect.innerHTML = '<option value="">Horario (Seleccione Actividad y Fecha)</option>';
}

/**
 * Renderiza la lista de reservas en la tabla.
 */
function mostrarReservas() {
    tablaBody.innerHTML = '';
    reservas.forEach((reserva, index) => {
        const fila = document.createElement('tr');
        const matriculadoClase = reserva.matricular ? 'table-success' : 'table-light';
        fila.classList.add(matriculadoClase);
        
        const horarioTexto = `${reserva.horarioInicio} - ${reserva.horarioFin}`;
        
        fila.innerHTML = `
            <td>${reserva.nombre}</td>
            <td>${reserva.matricula}</td>
            <td>${reserva.actividad}</td>
            <td>${reserva.fecha}</td>
            <td>${reserva.carrera}</td>
            <td>${reserva.facultad}</td>
            <td>${reserva.ciclo}</td>
            <td>${horarioTexto}</td>
            <td>${reserva.matricular ? '✅ Sí' : '⌚ No'}</td>
            <td>
                <button class="btn btn-sm btn-edit me-1" onclick="editarReserva(${index})">Editar</button>
                <button class="btn btn-sm btn-delete" onclick="eliminarReserva(${index})">Eliminar</button>
            </td>
        `;
        tablaBody.appendChild(fila);
    });
}

/**
 * Maneja el evento de agregar o guardar una reserva.
 */
function agregarReserva(event) {
    event.preventDefault();
    if (!validarCampos()) return;
    
    const [horarioInicio, horarioFin] = horarioDisponibleSelect.value.split('-');

    const reservaNueva = {
        nombre: nombreInput.value.trim(),
        matricula: matriculaInput.value.trim(),
        actividad: actividadSelect.value,
        fecha: fechaInput.value,
        carrera: carreraSelect.value, 
        facultad: facultadSelect.value, 
        ciclo: cicloSelect.value,
        horarioInicio: horarioInicio, 
        horarioFin: horarioFin,       
        matricular: matricularInput.checked 
    };

    if (editIndex !== -1) {
        reservas[editIndex] = reservaNueva;
        alert('✅ Reserva actualizada con éxito.');
    } else {
        alert('✅ Reserva registrada y matriculación confirmada.');
        reservas.push(reservaNueva);
    }

    mostrarReservas();
    limpiarFormulario();
}

/**
 * Carga los datos de una reserva en el formulario para su edición.
 */
window.editarReserva = function(index) {
    const reserva = reservas[index];
    nombreInput.value = reserva.nombre;
    matriculaInput.value = reserva.matricula;
    actividadSelect.value = reserva.actividad;
    fechaInput.value = reserva.fecha;
    
    // Carga la facultad y luego actualiza y selecciona la carrera
    facultadSelect.value = reserva.facultad;
    actualizarCarreras(); 
    carreraSelect.value = reserva.carrera;
    
    cicloSelect.value = reserva.ciclo;
    matricularInput.checked = reserva.matricular;
    
    // Mantener el horario actual preseleccionado
    horarioDisponibleSelect.innerHTML = '';
    const option = document.createElement('option');
    option.value = `${reserva.horarioInicio}-${reserva.horarioFin}`; 
    option.textContent = `${reserva.horarioInicio} - ${reserva.horarioFin}`;
    horarioDisponibleSelect.appendChild(option);
    horarioDisponibleSelect.value = option.value;
    
    editIndex = index;

    btnGuardar.textContent = 'Guardar cambios';
    btnGuardar.classList.remove('btn-success');
    btnGuardar.classList.add('btn-warning');
    btnCancelar.style.display = 'inline-block';
};

/**
 * Elimina una reserva de la lista.
 */
window.eliminarReserva = function(index) {
    if (confirm('¿Está seguro que desea eliminar esta reserva?')) {
        reservas.splice(index, 1);
        mostrarReservas();
        if (editIndex === index) {
            limpiarFormulario();
        }
        alert('🗑️ Reserva eliminada.');
    }
};

/**
 * Cancela el modo de edición y limpia el formulario.
 */
function cancelarEdicion() {
    limpiarFormulario();
}

// --- EVENT LISTENERS DE INICIALIZACIÓN Y CAMBIO ---
form.addEventListener('submit', agregarReserva);
btnCancelar.addEventListener('click', cancelarEdicion);
actividadSelect.addEventListener('change', actualizarHorariosDisponibles);
fechaInput.addEventListener('change', actualizarHorariosDisponibles);
facultadSelect.addEventListener('change', actualizarCarreras);

// Inicialización de la tabla y los selects
mostrarReservas();
actualizarCarreras();