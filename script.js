// Adresa webové aplikace z Apps Scriptu (jediný zdroj dat)
const WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbyx9tM-CL5smo2dW-KBeEwz3yqg3O-0QOprWT_IVT2D5Xao6t-6RbRT2c2Fcvuvca5TiQ/exec';

const REFRESH_INTERVAL = 30000;

let hlavni = { hlavicka: [], zaci: [] };
let seznamAkci = [];  // [{ nazev, c }], c = sloupec v hlavní tabulce
let akceInfo = {};    // název -> { cislo, cena, termin }
let platbyStav = {};  // VS -> stav ('čeká', 'potvrzeno', 'zamítnuto')

function esc(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// VS: 2 číslice žáka + 3 číslice akce, např. 08154
function vsPro(i, j) {
  const info = akceInfo[seznamAkci[j].nazev];
  if (!info) return null;
  return hlavni.zaci[i].cislo + info.cislo;
}

// Indexy žáků, kteří mají vyplněné jméno
function aktivniZaci() {
  return hlavni.zaci.map((z, i) => i).filter(i => hlavni.zaci[i].jmeno !== '');
}

// Dnešní datum ve tvaru yyyy-MM-dd
function dnesDatum() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// Tlačítko Zaplatit jen když má akce VS a termín ještě neuplynul
function tlacitkoZaplatit(i, j) {
  const info = akceInfo[seznamAkci[j].nazev];
  if (!info || !vsPro(i, j)) return '';
  if (info.termin && dnesDatum() > info.termin) return '';
  return ` <button class="retro-btn" onclick="zobrazPlatbu(${i}, ${j})">Zaplatit</button>`;
}

async function nactiData() {
  try {
    const odpoved = await fetch(WEB_APP_URL + '?t=' + Date.now(), { cache: 'no-store' });
    const data = await odpoved.json();
    if (!data.hlavni) throw new Error('Neplatná odpověď serveru.');

    hlavni = data.hlavni;

    akceInfo = {};
    data.akce.forEach(a => { akceInfo[a.nazev] = { cislo: a.cislo, cena: a.cena, termin: a.termin || '' }; });

    platbyStav = {};
    data.platby.forEach(p => { platbyStav[p.vs] = p.stav; });

    seznamAkci = hlavni.hlavicka
      .map((nazev, c) => ({ nazev: nazev, c: c }))
      .filter(a => a.c > 0 && a.nazev !== '');

    naplnRoletky();
    zmenFiltr();
  } catch (err) {
    console.error("Chyba načítání:", err);
    const list = document.getElementById('dluznici-list');
    if (list) {
      list.innerHTML = '<li><font color="#FF0000"><b>Chyba: Nepodařilo se načíst data. Zkontrolujte WEB_APP_URL a nasazení Apps Scriptu!</b></font></li>';
    }
  }
}

function naplnRoletky() {
  const akceSelect = document.getElementById('akce-select');
  const zaciSelect = document.getElementById('zaci-select');
  if (!akceSelect || !zaciSelect) return;

  const predchoziAkce = akceSelect.value;
  const predchoziZak = zaciSelect.value;

  akceSelect.innerHTML = '<option value="vse">-- VŠE / VŠECHNY AKCE --</option>' +
    seznamAkci.map((a, j) => `<option value="${j}">${esc(a.nazev.toUpperCase())}</option>`).join('');

  zaciSelect.innerHTML = '<option value="vse">-- VŠICHNI ŽÁCI --</option>' +
    aktivniZaci().map(i => `<option value="${i}">${esc(hlavni.zaci[i].jmeno.toUpperCase())}</option>`).join('');

  if (akceSelect.querySelector(`option[value="${predchoziAkce}"]`)) akceSelect.value = predchoziAkce;
  if (zaciSelect.querySelector(`option[value="${predchoziZak}"]`)) zaciSelect.value = predchoziZak;
}

// Stav buňky: 1/ANO = zaplaceno, v = vráceno, n = nevráceno, - = nevztahuje se,
// prázdné = nezaplaceno, nebo čeká na vyřízení po volbě žáka
function stavBunky(i, j) {
  const hodnota = (hlavni.zaci[i].bunky[seznamAkci[j].c] || '').trim().toLowerCase();

  if (hodnota === '1' || hodnota === 'ano' || hodnota === 'zaplaceno' || hodnota === 'ok') return 'zaplaceno';
  if (hodnota === 'v') return 'vraceno';
  if (hodnota === 'n') return 'nevraceno';
  if (hodnota === '-' || hodnota === '—' || hodnota === 'neúčast' || hodnota === 'neucast') return 'nevztahuje';

  const vs = vsPro(i, j);
  if (vs && platbyStav[vs] === 'čeká') return 'ceka';
  return 'nezaplaceno';
}

function bunkaPlatby(i, j) {
  switch (stavBunky(i, j)) {
    case 'zaplaceno':  return '<td align="center"><font color="#008000"><b>ANO</b></font></td>';
    case 'vraceno':    return '<td align="center"><font color="#008000"><b>VRÁCENO</b></font></td>';
    case 'nevraceno':  return '<td align="center"><font color="#FF8C00"><b>NEVRÁCENO</b></font></td>';
    case 'nevztahuje': return '<td align="center"><font color="#808080"><b>—</b></font></td>';
    case 'ceka':       return '<td align="center"><font color="#808000"><b>ČEKÁ NA VYŘÍZENÍ</b></font></td>';
    default:
      return `<td align="center"><font color="#FF0000"><b>NE</b></font>${tlacitkoZaplatit(i, j)}</td>`;
  }
}

function zmenFiltr() {
  vyhodnotDluzniky();
  zobrazTabulku();
}

function vyhodnotDluzniky() {
  const valAkce = document.getElementById('akce-select').value;
  const valZak = document.getElementById('zaci-select').value;
  const list = document.getElementById('dluznici-list');
  const nadpisDluznici = document.getElementById('nadpis-dluznici');
  const hlavniNadpisTd = document.getElementById('hlavni-nadpis-td');

  if (list) list.innerHTML = '';
  let pocetDluzniku = 0;

  function ziskejStatistiku(j) {
    let x = 0;
    let y = 0;
    aktivniZaci().forEach(i => {
      const stav = stavBunky(i, j);
      if (stav !== 'nevztahuje') {
        y++;
        if (stav === 'zaplaceno') x++;
      }
    });
    const procenta = y > 0 ? Math.round((x / y) * 100) : 0;
    return `${x}/${y} - ${procenta}%`;
  }

  // Nastavení horního červeného řádku se statistikou akce
  if (hlavniNadpisTd) {
    if (valAkce !== 'vse' && valAkce !== '') {
      const j = parseInt(valAkce, 10);
      const stat = ziskejStatistiku(j);
      hlavniNadpisTd.innerHTML = `<font color="#FFFFFF" size="4"><b id="hlavni-nadpis-text">INFORMACE O NEDOPLATCÍCH = ${stat}</b></font>`;
    } else {
      hlavniNadpisTd.innerHTML = `<font color="#FFFFFF" size="4"><b id="hlavni-nadpis-text">INFORMACE O NEDOPLATCÍCH</b></font>`;
    }
  }

  const akceIdx = valAkce === 'vse' || valAkce === '' ? seznamAkci.map((_, j) => j) : [parseInt(valAkce, 10)];

  if (valZak !== 'vse' && valZak !== '') {
    const i = parseInt(valZak, 10);
    const vybranyZak = hlavni.zaci[i].jmeno;
    if (nadpisDluznici) nadpisDluznici.textContent = `STAV PLATBÍ ŽÁKA: ${vybranyZak.toUpperCase()}`;

    if (list) {
      akceIdx.forEach(j => {
        const akce = seznamAkci[j].nazev;
        const stav = stavBunky(i, j);
        const li = document.createElement('li');

        if (stav === 'zaplaceno') {
          li.innerHTML = `AKCE: <b>${esc(akce.toUpperCase())}</b> — <font color="#008000"><b>ZAPLACENO (OK)</b></font>`;
        } else if (stav === 'nevztahuje') {
          li.innerHTML = `AKCE: <b>${esc(akce.toUpperCase())}</b> — <font color="#808080"><b>NEÚČASTNÍ SE (NENÍ DLUH)</b></font>`;
        } else if (stav === 'nevraceno') {
          pocetDluzniku++;
          li.innerHTML = `AKCE: <b>${esc(akce.toUpperCase())}</b> — <font color="#FF8C00"><b>NEVRÁCENO (VYŽADUJE VRATKU)</b></font>`;
        } else if (stav === 'vraceno') {
          li.innerHTML = `AKCE: <b>${esc(akce.toUpperCase())}</b> — <font color="#008000"><b>VRÁCENO (VYROVNÁNO)</b></font>`;
        } else if (stav === 'ceka') {
          li.innerHTML = `AKCE: <b>${esc(akce.toUpperCase())}</b> — <font color="#808000"><b>ČEKÁ NA VYŘÍZENÍ</b></font>`;
        } else {
          pocetDluzniku++;
          const info = akceInfo[akce];
          const cenaText = info && info.cena > 0 ? ` (${info.cena} Kč)` : '';
          const tlacitko = tlacitkoZaplatit(i, j);
          li.innerHTML = `AKCE: <b>${esc(akce.toUpperCase())}</b> — <font color="#FF0000"><b>NEZAPLACENO (DLUH${esc(cenaText)})</b></font>${tlacitko}`;
        }
        list.appendChild(li);
      });
    }

    if (pocetDluzniku === 0 && (valAkce === 'vse' || valAkce === '') && list) {
      list.innerHTML = '<li><font color="#008000"><b>TENTO ŽÁK MÁ VŠECHNY AKCE ŘÁDNĚ UHRAZENY NEBO OMLOVENY!</b></font></li>';
    }

  } else {
    if (valAkce === 'vse' || valAkce === '') {
      if (nadpisDluznici) nadpisDluznici.textContent = 'SEZNAM ŽÁKŮ S JAKÝMKOLIV NEDOPLATKEM NEBO NEVRÁCENÝMI PENĚZI:';

      aktivniZaci().forEach(i => {
        const jmeno = hlavni.zaci[i].jmeno;
        let nezaplaceneAkce = [];

        seznamAkci.forEach((a, j) => {
          const stav = stavBunky(i, j);
          if (stav === 'nevraceno') {
            nezaplaceneAkce.push(`${esc(a.nazev)} (NEVRÁCENO)`);
          } else if (stav === 'nezaplaceno') {
            const info = akceInfo[a.nazev];
            const cenaText = info && info.cena > 0 ? ` (${info.cena} Kč)` : '';
            const tlacitko = tlacitkoZaplatit(i, j);
            nezaplaceneAkce.push(`${esc(a.nazev)}${esc(cenaText)}${tlacitko}`);
          }
        });

        if (nezaplaceneAkce.length > 0 && list) {
          pocetDluzniku++;
          const li = document.createElement('li');
          li.innerHTML = `<b>${esc(jmeno.toUpperCase())}</b> — <font color="#FF0000">CHYBÍ / NEVRÁCENO:</font> ${nezaplaceneAkce.join(', ')}`;
          list.appendChild(li);
        }
      });

    } else {
      const j = parseInt(valAkce, 10);
      const vybranaAkce = seznamAkci[j].nazev;
      if (nadpisDluznici) nadpisDluznici.textContent = `SEZNAM ŽÁKŮ S NEDOPLATKEM NEBO NEVRÁCENOU ČÁSTKOU U AKCE: ${vybranaAkce.toUpperCase()}`;

      aktivniZaci().forEach(i => {
        const jmeno = hlavni.zaci[i].jmeno;
        const stav = stavBunky(i, j);

        if ((stav === 'nezaplaceno' || stav === 'nevraceno') && list) {
          pocetDluzniku++;
          const li = document.createElement('li');
          if (stav === 'nevraceno') {
            li.innerHTML = `<b>${esc(jmeno.toUpperCase())}</b> — <font color="#FF8C00">NEVRÁCENO (PENÍZE K VRÁCENÍ)</font>`;
          } else {
            const info = akceInfo[vybranaAkce];
            const cenaText = info && info.cena > 0 ? ` (${info.cena} Kč)` : '';
            const tlacitko = tlacitkoZaplatit(i, j);
            li.innerHTML = `<b>${esc(jmeno.toUpperCase())}</b> — <font color="#FF0000">DLUH PLNĚ TRVÁ${esc(cenaText)}</font>${tlacitko}`;
          }
          list.appendChild(li);
        }
      });
    }

    if (pocetDluzniku === 0 && list) {
      list.innerHTML = '<li><font color="#008000"><b>CELÉ ŽACTVO VŠECHNO ŘÁDNĚ ZAPLACENO, OMLOVENO NEBO VYROVNÁNO.</b></font></li>';
    }
  }
}

function zobrazTabulku() {
  const valAkce = document.getElementById('akce-select').value;
  const valZak = document.getElementById('zaci-select').value;
  const thead = document.getElementById('tabulka-hlavicka');
  const tbody = document.getElementById('tabulka-telo');

  if (!thead || !tbody) return;

  const akceIdx = valAkce === 'vse' || valAkce === '' ? seznamAkci.map((_, j) => j) : [parseInt(valAkce, 10)];
  const zaciIdx = valZak === 'vse' || valZak === '' ? aktivniZaci() : [parseInt(valZak, 10)];

  if (valAkce === 'vse' || valAkce === '') {
    thead.innerHTML = '<tr><th align="left">JMÉNO ŽÁKA</th>' +
      akceIdx.map(j => `<th align="center">${esc(seznamAkci[j].nazev.toUpperCase())}</th>`).join('') +
      '</tr>';
  } else {
    const vybranaAkce = seznamAkci[akceIdx[0]].nazev;
    thead.innerHTML = `<tr><th align="left">JMÉNO ŽÁKA</th><th align="center">STAV PLATBY (${esc(vybranaAkce.toUpperCase())})</th></tr>`;
  }

  tbody.innerHTML = zaciIdx.map(i =>
    `<tr><td><b>${esc(hlavni.zaci[i].jmeno)}</b></td>` +
    akceIdx.map(j => bunkaPlatby(i, j)).join('') +
    '</tr>'
  ).join('');
}

function zobrazPlatbu(i, j) {
  const akce = seznamAkci[j].nazev;
  const info = akceInfo[akce];
  const vs = vsPro(i, j);

  if (!info || !vs || !(info.cena > 0)) {
    alert(`Pro akci „${akce}“ nelze zadat platbu. Zkontrolujte, zda je v administraci zaregistrovaná a má cenu.`);
    return;
  }

  if (info.termin && dnesDatum() > info.termin) {
    alert(`Termín pro digitální platbu akce „${akce}“ už vypršel.`);
    return;
  }

  const parametry = new URLSearchParams({
    jmeno: hlavni.zaci[i].jmeno,
    akce: akce,
    castka: Number(info.cena).toFixed(2),
    vs: vs
  });

  window.open('digitalni-platba/overeni.html?' + parametry.toString(), '_blank');
}

document.addEventListener('DOMContentLoaded', () => {
  nactiData();
  setInterval(nactiData, REFRESH_INTERVAL);
});