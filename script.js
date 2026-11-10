// Přímý odkaz na publikovanou tabulku (bez externí proxy)
const CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRgxqcHMwAtkXobgFNTggz-X0l-EwfshtsG9mYOWHv8aOEARnYpCwz8cvgdATDFU83or-q9q6wzgzEc/pub?output=csv';

const REFRESH_INTERVAL = 30000;

let nactenaData = [];
let seznamAkci = [];
let seznamZakum = [];

function nactiData() {
  Papa.parse(CSV_URL, {
    download: true,
    header: true,
    skipEmptyLines: true,
    complete: function(results) {
      if (!results.data || results.data.length === 0) {
        const list = document.getElementById('dluznici-list');
        if (list) list.innerHTML = '<li><font color="#FF0000"><b>Chyba: CSV soubor je prázdný nebo se data nepodařilo načíst!</b></font></li>';
        return;
      }

      nactenaData = results.data;
      
      const vsechnySloupce = Object.keys(nactenaData[0]);
      seznamAkci = vsechnySloupce.slice(1);

      seznamZakum = nactenaData
        .map(row => row[vsechnySloupce[0]]?.trim())
        .filter(jmeno => jmeno);

      naplnRoletkyVylepsene();
      zmenFiltr();
    },
    error: function(err) {
      console.error("Chyba PapaParse:", err);
      const list = document.getElementById('dluznici-list');
      if (list) list.innerHTML = '<li><font color="#FF0000"><b>Chyba: Nepodařilo se navázat spojení s databází CSV (CORS / síťová chyba)!</b></font></li>';
    }
  });
}

function naplnRoletkyVylepsene() {
  const selectAkce = document.getElementById('akce-select');
  const selectZaci = document.getElementById('zaci-select');
  if (!selectAkce || !selectZaci) return;

  const ulozenaAkce = selectAkce.value;
  const ulozenyZak = selectZaci.value;

  selectAkce.innerHTML = '<option value="vse">-- VŠE / VŠECHNY AKCE --</option>';
  seznamAkci.forEach((akce, index) => {
    const option = document.createElement('option');
    option.value = index;
    option.textContent = akce.toUpperCase();
    selectAkce.appendChild(option);
  });
  if (ulozenaAkce !== "") selectAkce.value = ulozenaAkce;

  selectZaci.innerHTML = '<option value="vse">-- VŠICHNI ŽÁCI --</option>';
  seznamZakum.forEach((zak, index) => {
    const option = document.createElement('option');
    option.value = index;
    option.textContent = zak.toUpperCase();
    selectZaci.appendChild(option);
  });
  if (ulozenyZak !== "") selectZaci.value = ulozenyZak;
}

function zmenFiltr() {
  vyhodnotDluzniky();
  zobrazTabulku();
}

function formatujStav(stav) {
  const s = stav?.trim().toLowerCase();
  if (s === '1' || s === 'ano' || s === 'zaplaceno' || s === 'ok') {
    return '<font color="#008000"><b>ANO</b></font>';
  } else if (s === '-' || s === 'neúčast' || s === 'neucast') {
    return '<font color="#808080"><b>—</b></font>';
  } else if (s === 'n') {
    return '<font color="#FF8C00"><b>NEVRÁCENO</b></font>';
  } else if (s === 'v') {
    return '<font color="#008000"><b>VRÁCENO</b></font>';
  } else {
    return '<font color="#FF0000"><b>NE</b></font>';
  }
}

function vyhodnotDluzniky() {
  const valAkce = document.getElementById('akce-select').value;
  const valZak = document.getElementById('zaci-select').value;
  const list = document.getElementById('dluznici-list');
  const nadpisDluznici = document.getElementById('nadpis-dluznici');
  const hlavniNadpisTd = document.getElementById('hlavni-nadpis-td');
  
  if (list) list.innerHTML = '';
  let pocetDluzniku = 0;

  function ziskejStatistiku(akceJmeno) {
    let x = 0;
    let y = 0;
    nactenaData.forEach(row => {
      const jmeno = row[Object.keys(row)[0]]?.trim();
      if (!jmeno) return;
      const stav = row[akceJmeno]?.trim().toLowerCase();
      const jeNeucast = stav === '-' || stav === 'neúčast' || stav === 'neucast';
      if (!jeNeucast) {
        y++;
        const jeZaplaceno = stav === '1' || stav === 'ano' || stav === 'zaplaceno' || stav === 'ok';
        if (jeZaplaceno) {
          x++;
        }
      }
    });
    const procenta = y > 0 ? Math.round((x / y) * 100) : 0;
    return `${x}/${y} - ${procenta}%`;
  }

  // Nastavení horního červeného řádku (pokud v index.html existuje id="hlavni-nadpis-td", jinak spolehlivě přeskočí)
  if (hlavniNadpisTd) {
    if (valAkce !== 'vse' && valAkce !== '') {
      const vybranaAkce = seznamAkci[valAkce];
      const stat = ziskejStatistiku(vybranaAkce);
      hlavniNadpisTd.innerHTML = `<font color="#FFFFFF" size="4"><b>INFORMACE O NEDOPLATCÍCH = ${stat}</b></font>`;
    } else {
      hlavniNadpisTd.innerHTML = `<font color="#FFFFFF" size="4"><b> INFORMACE O NEDOPLATCÍCH </b></font>`;
    }
  }

  if (valZak !== 'vse' && valZak !== '') {
    const vybranyZak = seznamZakum[valZak];
    if (nadpisDluznici) nadpisDluznici.textContent = `STAV PLATBÍ ŽÁKA: ${vybranyZak ? vybranyZak.toUpperCase() : ''}`;

    const radekZaka = nactenaData.find(row => row[Object.keys(row)[0]]?.trim() === vybranyZak);
    if (radekZaka && list) {
      seznamAkci.forEach(akce => {
        if (valAkce !== 'vse' && valAkce !== '' && seznamAkci[valAkce] !== akce) return;

        const stav = radekZaka[akce]?.trim().toLowerCase();
        const li = document.createElement('li');

        if (stav === '1' || stav === 'ano' || stav === 'zaplaceno' || stav === 'ok') {
          li.innerHTML = `AKCE: <b>${akce.toUpperCase()}</b> — <font color="#008000"><b>ZAPLACENO (OK)</b></font>`;
        } else if (stav === '-' || stav === 'neúčast' || stav === 'neucast') {
          li.innerHTML = `AKCE: <b>${akce.toUpperCase()}</b> — <font color="#808080"><b>NEÚČASTNÍ SE (NENÍ DLUH)</b></font>`;
        } else if (stav === 'n') {
          pocetDluzniku++;
          li.innerHTML = `AKCE: <b>${akce.toUpperCase()}</b> — <font color="#FF8C00"><b>NEVRÁCENO (VYŽADUJE VRATKU)</b></font>`;
        } else if (stav === 'v') {
          li.innerHTML = `AKCE: <b>${akce.toUpperCase()}</b> — <font color="#008000"><b>VRÁCENO (VYROVNÁNO)</b></font>`;
        } else {
          pocetDluzniku++;
          li.innerHTML = `AKCE: <b>${akce.toUpperCase()}</b> — <font color="#FF0000"><b>NEZAPLACENO (DLUH)</b></font>`;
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
      
      nactenaData.forEach(row => {
        const jmeno = row[Object.keys(row)[0]]?.trim();
        if (!jmeno) return;

        let nezaplaceneAkce = [];
        seznamAkci.forEach(akce => {
          const stav = row[akce]?.trim().toLowerCase();
          const jeZaplaceno = stav === '1' || stav === 'ano' || stav === 'zaplaceno' || stav === 'ok';
          const jeNeucast = stav === '-' || stav === 'neúčast' || stav === 'neucast';
          const jeVraceno = stav === 'v';

          if (!jeZaplaceno && !jeNeucast && !jeVraceno) {
            if (stav === 'n') {
              nezaplaceneAkce.push(`${akce} (NEVRÁCENO)`);
            } else {
              nezaplaceneAkce.push(akce);
            }
          }
        });

        if (nezaplaceneAkce.length > 0 && list) {
          pocetDluzniku++;
          const li = document.createElement('li');
          li.innerHTML = `<b>${jmeno.toUpperCase()}</b> — <font color="#FF0000">CHYBÍ / NEVRÁCENO:</font> ${nezaplaceneAkce.join(', ')}`;
          list.appendChild(li);
        }
      });

    } else {
      const vybranaAkce = seznamAkci[valAkce];
      if (nadpisDluznici) nadpisDluznici.textContent = `SEZNAM ŽÁKŮ S NEDOPLATKEM NEBO NEVRÁCENOU ČÁSTKOU U AKCE: ${vybranaAkce ? vybranaAkce.toUpperCase() : ''}`;

      nactenaData.forEach(row => {
        const jmeno = row[Object.keys(row)[0]]?.trim();
        if (!jmeno) return;

        const stav = row[vybranaAkce]?.trim().toLowerCase();
        const jeZaplaceno = stav === '1' || stav === 'ano' || stav === 'zaplaceno' || stav === 'ok';
        const jeNeucast = stav === '-' || stav === 'neúčast' || stav === 'neucast';
        const jeVraceno = stav === 'v';

        if (!jeZaplaceno && !jeNeucast && !jeVraceno && list) {
          pocetDluzniku++;
          const li = document.createElement('li');
          if (stav === 'n') {
            li.innerHTML = `<b>${jmeno.toUpperCase()}</b> — <font color="#FF8C00">NEVRÁCENO (PENÍZE K VRÁCENÍ)</font>`;
          } else {
            li.innerHTML = `<b>${jmeno.toUpperCase()}</b> — <font color="#FF0000">DLUH PLNĚ TRVÁ</font>`;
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

  thead.innerHTML = '';
  tbody.innerHTML = '';

  let zobrazovanaData = nactenaData;
  if (valZak !== 'vse' && valZak !== '') {
    const vybranyZak = seznamZakum[valZak];
    zobrazovanaData = nactenaData.filter(row => row[Object.keys(row)[0]]?.trim() === vybranyZak);
  }

  if (valAkce === 'vse' || valAkce === '') {
    let headHtml = '<tr><th align="left">JMÉNO ŽÁKA</th>';
    seznamAkci.forEach(akce => headHtml += `<th align="center">${akce.toUpperCase()}</th>`);
    headHtml += '</tr>';
    thead.innerHTML = headHtml;

    zobrazovanaData.forEach(row => {
      const jmeno = row[Object.keys(row)[0]]?.trim();
      if (!jmeno) return;

      let bodyHtml = `<tr><td><b>${jmeno}</b></td>`;
      seznamAkci.forEach(akce => {
        bodyHtml += `<td align="center">${formatujStav(row[akce])}</td>`;
      });
      bodyHtml += '</tr>';
      tbody.innerHTML += bodyHtml;
    });

  } else {
    const vybranaAkce = seznamAkci[valAkce];
    thead.innerHTML = `<tr><th align="left">JMÉNO ŽÁKA</th><th align="center">STAV PLATBY (${vybranaAkce ? vybranaAkce.toUpperCase() : ''})</th></tr>`;

    zobrazovanaData.forEach(row => {
      const jmeno = row[Object.keys(row)[0]]?.trim();
      if (!jmeno) return;

      tbody.innerHTML += `
        <tr>
          <td><b>${jmeno}</b></td>
          <td align="center">${formatujStav(row[vybranaAkce])}</td>
        </tr>
      `;
    });
  }
}

// Spuštění po načtení skriptu
nactiData();
setInterval(nactiData, REFRESH_INTERVAL);
