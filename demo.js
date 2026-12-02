(() => {
  const button = document.getElementById('join-demo');
  const notice = document.getElementById('demo-status');
  button.onclick = async () => {
    button.disabled = true;
    try {
      let id = localStorage.getItem('hv.demo-id');
      if (!id) { id = crypto.randomUUID(); localStorage.setItem('hv.demo-id',id); }
      const response = await fetch('/api/demo-users',{method:'POST',headers:{'X-Demo-ID':id}});
      if (response.status !== 204) throw Error();
      notice.textContent = 'Осы браузер демоға қатысушы ретінде сақталды.';
      button.textContent = 'Қосылдың';
    } catch {
      notice.textContent = 'Сақтау мүмкін болмады. Сайтты интернет арқылы ашып, қайта көр.';
      button.disabled = false;
    }
  };
})();
