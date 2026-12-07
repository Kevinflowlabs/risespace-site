<script>
(function () {
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (!f || !f.querySelector || !f.querySelector('input[type="email"]')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    var data = {};
    f.querySelectorAll('input,select,textarea').forEach(function (el) { var k = el.name || el.id; if (k && el.type !== 'submit' && el.type !== 'button') data[k] = el.value; });
    var em = f.querySelector('input[type="email"]'); data.email = em ? em.value.trim() : '';
    data.source = location.pathname;
    var btn = f.querySelector('button[type="submit"]');
    if (btn) { btn.disabled = true; }
    fetch('/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var msg = document.createElement('p');
        msg.className = 'contact-ok';
        msg.setAttribute('role', 'status');
        msg.style.cssText = 'margin:0;color:var(--bone);font-size:16px;line-height:1.6';
        msg.textContent = j && j.ok ? 'Thanks. We have your details and will be in touch.' : 'Sorry, something went wrong. Please try again.';
        f.replaceWith(msg);
      })
      .catch(function () {
        if (btn) { btn.disabled = false; }
      });
  }, true);
})();
</script>
