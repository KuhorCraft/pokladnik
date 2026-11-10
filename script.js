// Upravená funkce pro vyhodnocení stavu žáka / dlužníků
function vyhodnotDluzniky() {
  const valAkce = document.getElementById('akce-select').value;
  const valZak = document.getElementById('zaci-select').value;
  const list = document.getElementById('dluznici-list');
  const nadpis = document.getElementById('nadpis-dluznici');
  
  list.innerHTML = '';
  let pocetDluzniku = 0;

  if (valZak !== 'vse' && valZak !== '') {
    const vybranyZak = seznamZakum[valZak];
    const radekZaka = nactenaData.find(row => row[Object.keys(row)[0]]?.trim() === vybranyZak);

    nadpis.textContent = `STAV PLATBÍ ŽÁKA: ${vybranyZak ? vybranyZak.toUpperCase() : ''}`;

    if (radekZaka) {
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
          li.innerHTML = `AKCE: <b>${akce.toUpperCase()}</b> — <font color="#FF8C00"><b>NEVRÁCENO (VRATKA)</b></font>`;
        } else if (stav === 'v') {
          li.innerHTML = `AKCE: <b>${akce.toUpperCase()}</b> — <font color="#008000"><b>VRÁCENO (VRATKA OK)</b></font>`;
        } else {
          pocetDluzniku++;
          li.innerHTML = `AKCE: <b>${akce.toUpperCase()}</b> — <font color="#FF0000"><b>NEZAPLACENO (DLUH)</b></font>`;
        }
        list.appendChild(li);
      });
    }

    if (pocetDluzniku === 0 && (valAkce === 'vse' || valAkce === '')) {
      list.innerHTML = '<li><font color="#008000"><b>TENTO ŽÁK MÁ VŠECHNY AKCE ŘÁDNĚ UHRAZENY NEBO OMLOVENY!</b></font></li>';
    }

  } else {
    if (valAkce === 'vse' || valAkce === '') {
      nadpis.textContent = 'SEZNAM ŽÁKŮ S JAKÝMKOLIV NEDOPLATKEM NEBO NEVRÁCENÝMI PENĚZI:';
      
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

        if (nezaplaceneAkce.length > 0) {
          pocetDluzniku++;
          const li = document.createElement('li');
          li.innerHTML = `<b>${jmeno.toUpperCase()}</b> — <font color="#FF0000">CHYBÍ / NEVRÁCENO:</font> ${nezaplaceneAkce.join(', ')}`;
          list.appendChild(li);
        }
      });

    } else {
      const vybranaAkce = seznamAkci[valAkce];
      nadpis.textContent = `SEZNAM ŽÁKŮ S NEDOPLATKEM NEBO NEVRÁCENOU ČÁSTKOU U AKCE: ${vybranaAkce ? vybranaAkce.toUpperCase() : ''}`;

      nactenaData.forEach(row => {
        const jmeno = row[Object.keys(row)[0]]?.trim();
        if (!jmeno) return;

        const stav = row[vybranaAkce]?.trim().toLowerCase();
        const jeZaplaceno = stav === '1' || stav === 'ano' || stav === 'zaplaceno' || stav === 'ok';
        const jeNeucast = stav === '-' || stav === 'neúčast' || stav === 'neucast';
        const jeVraceno = stav === 'v';

        if (!jeZaplaceno && !jeNeucast && !jeVraceno) {
          pocetDluzniku++;
          const li = document.createElement('li');
          if (stav === 'n') {
            li.innerHTML = `<b>${jmeno.toUpperCase()}</b> — <font color="#FF8C00">NEVRÁCENO (PŘEPLATEK/VRATKA)</font>`;
          } else {
            li.innerHTML = `<b>${jmeno.toUpperCase()}</b> — <font color="#FF0000">DLUH PLNĚ TRVÁ</font>`;
          }
          list.appendChild(li);
        }
      });
    }

    if (pocetDluzniku === 0) {
      list.innerHTML = '<li><font color="#008000"><b>CELÉ ŽACTVO VŠECHNO ŘÁDNĚ ZAPLACENO, OMLOVENO NEBO VYROVNÁNO.</b></font></li>';
    }
  }
}

// Upravená funkce pro vykreslení tabulky
function zobrazTabulku() {
  const valAkce = document.getElementById('akce-select').value;
  const valZak = document.getElementById('zaci-select').value;
  const thead = document.getElementById('tabulka-hlavicka');
  const tbody = document.getElementById('tabulka-telo');

  thead.innerHTML = '';
  tbody.innerHTML = '';

  let zobrazovanaData = nactenaData;
  if (valZak !== 'vse' && valZak !== '') {
    const vybranyZak = seznamZakum[valZak];
    zobrazovanaData = nactenaData.filter(row => row[Object.keys(row)[0]]?.trim() === vybranyZak);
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
