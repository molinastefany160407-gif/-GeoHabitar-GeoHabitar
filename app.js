function showSection(id) {
  // Ocultar todas
  document.querySelectorAll('.section').forEach(sec => {
    sec.classList.remove('active');
  });

  // Mostrar la seleccionada
  document.getElementById(id).classList.add('active');

  // Activar menú
  document.querySelectorAll('.sidebar li').forEach(li => {
    li.classList.remove('active');
  });

  event.currentTarget.classList.add('active');

  // Cambiar título
  const titles = {
    inicio: "Bienvenido, Cliente",
    lotes: "Lotes disponibles",
    estado: "Estado de cuenta",
    misLotes: "Mis lotes"
  };

  document.getElementById("titulo").innerText = titles[id];
}