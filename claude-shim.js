// Verbindet die App mit dem eigenen Server (/api/claude) statt mit der Claude-Oberfläche.
(function () {
  var ENDPOINT = '/api/claude';
  function b64(blob) {
    return new Promise(function (ok, no) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result).split(',')[1]); };
      r.onerror = no;
      r.readAsDataURL(blob);
    });
  }
  async function call(prompt, opts, json) {
    opts = opts || {};
    var imgs = [];
    for (var i = 0; i < (opts.images || []).length; i++) {
      var bl = opts.images[i];
      imgs.push({ media_type: bl.type || 'image/jpeg', data: await b64(bl) });
    }
    var r = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: prompt, images: imgs, tier: opts.modelTier === 'quick' ? 'quick' : 'standard', json: json })
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  var sample = async function (prompt, opts) { return { text: (await call(prompt, opts, false)).text }; };
  sample.json = async function (prompt, opts) { return (await call(prompt, opts, true)).data; };
  window.claude = { use: async function (n) { return n === 'sample' ? sample : null; } };
})();
