(function (global) {
  'use strict';

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function escapeWifi(value) {
    return String(value).replace(/([\\;,:"])/g, '\\$1');
  }

  function escapeVCard(value) {
    return String(value)
      .replace(/\\/g, '\\\\')
      .replace(/\n/g, '\\n')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,');
  }

  function escapeMeCard(value) {
    return String(value).replace(/([\\;:,])/g, '\\$1');
  }

  function normalizeUrl(value) {
    let url = String(value || '').trim();
    if (!url) return '';
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(url)) {
      url = 'https://' + url;
    }
    return url;
  }

  function isValidUrl(value) {
    try {
      const parsed = new URL(value);
      if (!/^https?:$/.test(parsed.protocol)) return false;
      return parsed.hostname === 'localhost' || parsed.hostname.indexOf('.') !== -1;
    } catch (error) {
      return false;
    }
  }

  function isValidEmail(value) {
    return EMAIL_RE.test(value);
  }

  function toIcalDate(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value || '');
    if (!match) return null;
    return match[1] + match[2] + match[3] + 'T' + match[4] + match[5] + (match[6] || '00');
  }

  function field(name, label, type, extra) {
    return Object.assign({ name: name, label: label, type: type || 'text' }, extra || {});
  }

  const TYPES = [
    {
      id: 'url',
      label: 'URL',
      fields: [
        field('url', 'Website-Adresse', 'url', { placeholder: 'https://example.com', defaultValue: 'https://example.com', wide: true })
      ],
      build: function (v) {
        const raw = String(v.url || '').trim();
        if (!raw) return { ok: false, error: 'Bitte eine Website-Adresse eingeben.' };
        const url = normalizeUrl(raw);
        if (!isValidUrl(url)) return { ok: false, error: 'Bitte eine gültige URL angeben, zum Beispiel https://example.com.' };
        return { ok: true, data: url };
      }
    },
    {
      id: 'text',
      label: 'Text',
      fields: [
        field('text', 'Dein Text', 'textarea', { placeholder: 'Dein Text oder deine Nachricht', defaultValue: 'Hallo Welt!', wide: true })
      ],
      build: function (v) {
        const text = String(v.text || '').replace(/\s+$/, '');
        if (!text.trim()) return { ok: false, error: 'Bitte einen Text eingeben.' };
        return { ok: true, data: text };
      }
    },
    {
      id: 'email',
      label: 'E-Mail',
      fields: [
        field('to', 'Empfänger', 'email', { placeholder: 'name@example.com', wide: true }),
        field('subject', 'Betreff', 'text', { placeholder: 'Betreff der E-Mail', wide: true }),
        field('body', 'Nachricht', 'textarea', { placeholder: 'Nachricht der E-Mail', wide: true })
      ],
      build: function (v) {
        const to = String(v.to || '').trim();
        if (!to) return { ok: false, error: 'Bitte eine Empfänger-Adresse eingeben.' };
        if (!isValidEmail(to)) return { ok: false, error: 'Bitte eine gültige E-Mail-Adresse angeben.' };
        const params = [];
        if (String(v.subject || '').trim()) params.push('subject=' + encodeURIComponent(String(v.subject).trim()));
        if (String(v.body || '').trim()) params.push('body=' + encodeURIComponent(String(v.body)));
        return { ok: true, data: 'mailto:' + to + (params.length ? '?' + params.join('&') : '') };
      }
    },
    {
      id: 'phone',
      label: 'Telefon',
      fields: [
        field('phone', 'Telefonnummer', 'tel', { placeholder: '+49 30 1234567', wide: true })
      ],
      build: function (v) {
        const raw = String(v.phone || '').trim();
        if (!raw) return { ok: false, error: 'Bitte eine Telefonnummer eingeben.' };
        if (!/^[+0-9()/\-.\s]{3,}$/.test(raw)) return { ok: false, error: 'Bitte eine gültige Telefonnummer angeben.' };
        const digits = raw.replace(/[^0-9]/g, '');
        if (digits.length < 3) return { ok: false, error: 'Bitte eine gültige Telefonnummer angeben.' };
        return { ok: true, data: 'tel:' + raw.replace(/[\s().\-/]/g, '') };
      }
    },
    {
      id: 'sms',
      label: 'SMS',
      fields: [
        field('phone', 'Telefonnummer', 'tel', { placeholder: '+49 170 1234567', wide: true }),
        field('message', 'Nachricht', 'textarea', { placeholder: 'Deine SMS-Nachricht', wide: true })
      ],
      build: function (v) {
        const raw = String(v.phone || '').trim();
        if (!raw) return { ok: false, error: 'Bitte eine Telefonnummer eingeben.' };
        if (!/^[+0-9()/\-.\s]{3,}$/.test(raw)) return { ok: false, error: 'Bitte eine gültige Telefonnummer angeben.' };
        const number = raw.replace(/[\s().\-/]/g, '');
        const message = String(v.message || '').trim();
        if (!message) return { ok: false, error: 'Bitte eine Nachricht eingeben.' };
        return { ok: true, data: 'SMSTO:' + number + ':' + message };
      }
    },
    {
      id: 'wifi',
      label: 'WLAN',
      fields: [
        field('ssid', 'Netzwerkname (SSID)', 'text', { placeholder: 'MeinWLAN', wide: true }),
        field('password', 'Passwort', 'text', { placeholder: 'WLAN-Passwort', wide: true }),
        field('encryption', 'Verschlüsselung', 'select', {
          options: [
            { value: 'WPA', label: 'WPA / WPA2' },
            { value: 'WEP', label: 'WEP' },
            { value: 'nopass', label: 'Keine Verschlüsselung' }
          ],
          defaultValue: 'WPA'
        }),
        field('hidden', 'Verstecktes Netzwerk', 'checkbox', { defaultValue: false })
      ],
      build: function (v) {
        const ssid = String(v.ssid || '');
        if (!ssid.trim()) return { ok: false, error: 'Bitte den Netzwerknamen (SSID) eingeben.' };
        const encryption = ['WPA', 'WEP', 'nopass'].indexOf(v.encryption) !== -1 ? v.encryption : 'WPA';
        const password = String(v.password || '');
        if (encryption !== 'nopass' && !password) return { ok: false, error: 'Bitte das WLAN-Passwort eingeben.' };
        let data = 'WIFI:T:' + encryption + ';S:' + escapeWifi(ssid) + ';';
        if (encryption !== 'nopass') data += 'P:' + escapeWifi(password) + ';';
        if (v.hidden) data += 'H:true;';
        data += ';';
        return { ok: true, data: data };
      }
    },
    {
      id: 'vcard',
      label: 'vCard',
      fields: [
        field('firstName', 'Vorname', 'text', { placeholder: 'Max' }),
        field('lastName', 'Nachname', 'text', { placeholder: 'Mustermann' }),
        field('org', 'Organisation', 'text', { placeholder: 'Firma GmbH' }),
        field('title', 'Position', 'text', { placeholder: 'Softwareentwickler' }),
        field('phone', 'Telefon geschäftlich', 'tel', { placeholder: '+49 30 1234567' }),
        field('mobile', 'Mobil', 'tel', { placeholder: '+49 170 1234567' }),
        field('email', 'E-Mail', 'email', { placeholder: 'name@example.com' }),
        field('website', 'Website', 'url', { placeholder: 'https://example.com' }),
        field('street', 'Straße und Hausnummer', 'text', { placeholder: 'Musterstraße 1', wide: true }),
        field('zip', 'PLZ', 'text', { placeholder: '12345' }),
        field('city', 'Stadt', 'text', { placeholder: 'Berlin' }),
        field('country', 'Land', 'text', { placeholder: 'Deutschland', wide: true })
      ],
      build: function (v) {
        const firstName = String(v.firstName || '').trim();
        const lastName = String(v.lastName || '').trim();
        if (!firstName && !lastName) return { ok: false, error: 'Bitte Vorname oder Nachname ausfüllen.' };
        const email = String(v.email || '').trim();
        if (email && !isValidEmail(email)) return { ok: false, error: 'Bitte eine gültige E-Mail-Adresse angeben.' };
        const lines = ['BEGIN:VCARD', 'VERSION:3.0'];
        lines.push('N:' + escapeVCard(lastName) + ';' + escapeVCard(firstName) + ';;;');
        lines.push('FN:' + escapeVCard([firstName, lastName].filter(Boolean).join(' ')));
        if (String(v.org || '').trim()) lines.push('ORG:' + escapeVCard(String(v.org).trim()));
        if (String(v.title || '').trim()) lines.push('TITLE:' + escapeVCard(String(v.title).trim()));
        if (String(v.phone || '').trim()) lines.push('TEL;TYPE=WORK,VOICE:' + escapeVCard(String(v.phone).trim()));
        if (String(v.mobile || '').trim()) lines.push('TEL;TYPE=CELL:' + escapeVCard(String(v.mobile).trim()));
        if (email) lines.push('EMAIL:' + escapeVCard(email));
        if (String(v.website || '').trim()) lines.push('URL:' + escapeVCard(normalizeUrl(v.website)));
        const street = String(v.street || '').trim();
        const zip = String(v.zip || '').trim();
        const city = String(v.city || '').trim();
        const country = String(v.country || '').trim();
        if (street || zip || city || country) {
          lines.push('ADR;TYPE=WORK:;;' + [street, city, '', zip, country].map(escapeVCard).join(';'));
        }
        lines.push('END:VCARD');
        return { ok: true, data: lines.join('\n') };
      }
    },
    {
      id: 'mecard',
      label: 'MeCard',
      fields: [
        field('firstName', 'Vorname', 'text', { placeholder: 'Max' }),
        field('lastName', 'Nachname', 'text', { placeholder: 'Mustermann' }),
        field('phone', 'Telefon', 'tel', { placeholder: '+49 170 1234567' }),
        field('email', 'E-Mail', 'email', { placeholder: 'name@example.com' }),
        field('website', 'Website', 'url', { placeholder: 'https://example.com' }),
        field('street', 'Straße und Hausnummer', 'text', { placeholder: 'Musterstraße 1', wide: true }),
        field('zip', 'PLZ', 'text', { placeholder: '12345' }),
        field('city', 'Stadt', 'text', { placeholder: 'Berlin' }),
        field('note', 'Anmerkung', 'text', { placeholder: 'Notiz', wide: true })
      ],
      build: function (v) {
        const firstName = String(v.firstName || '').trim();
        const lastName = String(v.lastName || '').trim();
        if (!firstName && !lastName) return { ok: false, error: 'Bitte Vorname oder Nachname ausfüllen.' };
        const email = String(v.email || '').trim();
        if (email && !isValidEmail(email)) return { ok: false, error: 'Bitte eine gültige E-Mail-Adresse angeben.' };
        const parts = ['N:' + escapeMeCard(lastName) + ',' + escapeMeCard(firstName)];
        if (String(v.phone || '').trim()) parts.push('TEL:' + escapeMeCard(String(v.phone).trim()));
        if (email) parts.push('EMAIL:' + escapeMeCard(email));
        if (String(v.website || '').trim()) parts.push('URL:' + escapeMeCard(normalizeUrl(v.website)));
        const address = [String(v.street || '').trim(), String(v.zip || '').trim(), String(v.city || '').trim()].filter(Boolean).join(' ');
        if (address) parts.push('ADR:' + escapeMeCard(address));
        if (String(v.note || '').trim()) parts.push('NOTE:' + escapeMeCard(String(v.note).trim()));
        return { ok: true, data: 'MECARD:' + parts.join(';') + ';;' };
      }
    },
    {
      id: 'geo',
      label: 'Ort',
      fields: [
        field('lat', 'Breitengrad', 'text', { placeholder: '52.5200' }),
        field('lng', 'Längengrad', 'text', { placeholder: '13.4050' }),
        field('label', 'Ortsname (optional)', 'text', { placeholder: 'Berlin', wide: true })
      ],
      build: function (v) {
        const latRaw = String(v.lat || '').trim().replace(',', '.');
        const lngRaw = String(v.lng || '').trim().replace(',', '.');
        if (!latRaw || !lngRaw) return { ok: false, error: 'Bitte Breiten- und Längengrad eingeben.' };
        const lat = Number(latRaw);
        const lng = Number(lngRaw);
        if (!isFinite(lat) || !isFinite(lng)) return { ok: false, error: 'Breiten- und Längengrad müssen Zahlen sein.' };
        if (lat < -90 || lat > 90) return { ok: false, error: 'Der Breitengrad muss zwischen -90 und 90 liegen.' };
        if (lng < -180 || lng > 180) return { ok: false, error: 'Der Längengrad muss zwischen -180 und 180 liegen.' };
        const label = String(v.label || '').trim();
        let data = 'geo:' + lat + ',' + lng + '?q=' + lat + ',' + lng;
        if (label) data += '(' + encodeURIComponent(label) + ')';
        return { ok: true, data: data };
      }
    },
    {
      id: 'event',
      label: 'Event',
      fields: [
        field('title', 'Veranstaltung', 'text', { placeholder: 'Sommerfest', wide: true }),
        field('location', 'Ort', 'text', { placeholder: 'Musterstraße 1, Berlin', wide: true }),
        field('start', 'Beginn', 'datetime-local', {}),
        field('end', 'Ende (optional)', 'datetime-local', {})
      ],
      build: function (v) {
        const title = String(v.title || '').trim();
        if (!title) return { ok: false, error: 'Bitte einen Namen für die Veranstaltung eingeben.' };
        const start = toIcalDate(v.start);
        if (!start) return { ok: false, error: 'Bitte den Beginn der Veranstaltung angeben.' };
        let end = null;
        if (v.end) {
          end = toIcalDate(v.end);
          if (!end) return { ok: false, error: 'Bitte ein gültiges Ende angeben.' };
          if (end <= start) return { ok: false, error: 'Das Ende muss nach dem Beginn liegen.' };
        }
        const lines = ['BEGIN:VEVENT', 'SUMMARY:' + escapeVCard(title)];
        if (String(v.location || '').trim()) lines.push('LOCATION:' + escapeVCard(String(v.location).trim()));
        lines.push('DTSTART:' + start);
        if (end) lines.push('DTEND:' + end);
        lines.push('END:VEVENT');
        return { ok: true, data: lines.join('\n') };
      }
    },
    {
      id: 'facebook',
      label: 'Facebook',
      fields: [
        field('value', 'Profilname oder Link', 'text', { placeholder: 'z. B. freundlichegeste oder https://facebook.com/seite', wide: true })
      ],
      build: function (v) {
        const raw = String(v.value || '').trim();
        if (!raw) return { ok: false, error: 'Bitte einen Profilnamen oder eine Facebook-URL angeben.' };
        if (/^https?:\/\//i.test(raw)) {
          if (!isValidUrl(raw)) return { ok: false, error: 'Bitte eine gültige URL angeben.' };
          return { ok: true, data: raw };
        }
        const name = raw.replace(/^@/, '').replace(/^facebook\.com\//i, '');
        if (!/^[A-Za-z0-9.]{3,}$/.test(name)) return { ok: false, error: 'Bitte einen gültigen Profilnamen oder eine vollständige URL angeben.' };
        return { ok: true, data: 'https://www.facebook.com/' + name };
      }
    },
    {
      id: 'x',
      label: 'X / Twitter',
      fields: [
        field('value', 'Benutzername oder Link', 'text', { placeholder: 'z. B. @name oder https://x.com/name', wide: true })
      ],
      build: function (v) {
        const raw = String(v.value || '').trim();
        if (!raw) return { ok: false, error: 'Bitte einen Benutzernamen oder eine URL angeben.' };
        if (/^https?:\/\//i.test(raw)) {
          if (!isValidUrl(raw)) return { ok: false, error: 'Bitte eine gültige URL angeben.' };
          return { ok: true, data: raw };
        }
        const handle = raw.replace(/^@/, '').replace(/^(x|twitter)\.com\//i, '');
        if (!/^[A-Za-z0-9_]{1,15}$/.test(handle)) return { ok: false, error: 'Bitte einen gültigen Benutzernamen (ohne Leerzeichen) angeben.' };
        return { ok: true, data: 'https://x.com/' + handle };
      }
    },
    {
      id: 'youtube',
      label: 'YouTube',
      fields: [
        field('value', 'Video-Link, Kanal oder Video-ID', 'text', { placeholder: 'https://youtu.be/... oder @kanal', wide: true })
      ],
      build: function (v) {
        const raw = String(v.value || '').trim();
        if (!raw) return { ok: false, error: 'Bitte einen YouTube-Link, eine Video-ID oder einen Kanal angeben.' };
        if (/^https?:\/\//i.test(raw)) {
          if (!isValidUrl(raw)) return { ok: false, error: 'Bitte eine gültige URL angeben.' };
          return { ok: true, data: raw };
        }
        if (/^[A-Za-z0-9_-]{11}$/.test(raw)) return { ok: true, data: 'https://youtu.be/' + raw };
        if (/^@[A-Za-z0-9._-]{3,}$/.test(raw)) return { ok: true, data: 'https://www.youtube.com/' + raw };
        return { ok: false, error: 'Bitte einen YouTube-Link, eine Video-ID (11 Zeichen) oder eine Kanal-Adresse (@name) angeben.' };
      }
    },
    {
      id: 'bitcoin',
      label: 'Bitcoin',
      fields: [
        field('address', 'Bitcoin-Adresse', 'text', { placeholder: 'bc1...', wide: true }),
        field('amount', 'Betrag (BTC, optional)', 'text', { placeholder: '0.001' }),
        field('label', 'Bezeichnung (optional)', 'text', { placeholder: 'Spende' })
      ],
      build: function (v) {
        const address = String(v.address || '').trim();
        if (!address) return { ok: false, error: 'Bitte eine Bitcoin-Adresse eingeben.' };
        if (!/^(bc1[a-zA-Z0-9]{20,}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/.test(address)) {
          return { ok: false, error: 'Bitte eine gültige Bitcoin-Adresse eingeben.' };
        }
        const params = [];
        const amount = String(v.amount || '').trim().replace(',', '.');
        if (amount) {
          if (!/^\d+(\.\d+)?$/.test(amount) || Number(amount) <= 0) return { ok: false, error: 'Der Betrag muss eine positive Zahl sein.' };
          params.push('amount=' + amount);
        }
        const label = String(v.label || '').trim();
        if (label) params.push('label=' + encodeURIComponent(label));
        return { ok: true, data: 'bitcoin:' + address + (params.length ? '?' + params.join('&') : '') };
      }
    }
  ];

  const TYPE_MAP = {};
  TYPES.forEach(function (type) {
    TYPE_MAP[type.id] = type;
  });

  function defaultValues() {
    const values = {};
    TYPES.forEach(function (type) {
      const bag = {};
      type.fields.forEach(function (f) {
        if (f.defaultValue !== undefined) bag[f.name] = f.defaultValue;
      });
      values[type.id] = bag;
    });
    return values;
  }

  function build(typeId, values) {
    const type = TYPE_MAP[typeId] || TYPES[0];
    try {
      return type.build(values || {});
    } catch (error) {
      return { ok: false, error: 'Die Eingaben konnten nicht verarbeitet werden.' };
    }
  }

  global.QRPayload = {
    TYPES: TYPES,
    getType: function (id) { return TYPE_MAP[id] || TYPES[0]; },
    defaultValues: defaultValues,
    build: build
  };
})(window);
