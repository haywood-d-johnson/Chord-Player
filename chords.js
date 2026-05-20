/* Chord Player — self-contained chord engine.
   Parses a chord symbol into pitch classes, applies smart voicing,
   and resolves slash chords. No external dependencies. */

(function (global) {
  "use strict";

  var PC = {
    C: 0, "C#": 1, Db: 1, "Db": 1, D: 2, "D#": 3, Eb: 3, E: 4, Fb: 4,
    "E#": 5, F: 5, "F#": 6, Gb: 6, G: 7, "G#": 8, Ab: 8, A: 9,
    "A#": 10, Bb: 10, B: 11, Cb: 11, "B#": 0
  };

  var LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

  // Resolve a note name (letter + accidentals) to a pitch class 0-11.
  function noteToPc(name) {
    if (!name) return null;
    var m = name.match(/^([A-Ga-g])(#{1,2}|b{1,2}|x)?$/);
    if (!m) return null;
    var base = LETTER[m[1].toUpperCase()];
    var acc = m[2] || "";
    if (acc === "x") base += 2;
    else for (var i = 0; i < acc.length; i++) base += acc[i] === "#" ? 1 : -1;
    return ((base % 12) + 12) % 12;
  }

  // Quality table: maps a normalized quality string to interval set (semitones).
  // Order of checks below handles the messy real-world symbols.
  function intervalsFor(quality) {
    var q = quality.trim();

    // Case-fold the spelled-out quality words (maj, min, dim, aug, sus, add)
    // so "Maj7", "MAJ7", "maj7" all match. The lone single-letter M / m is
    // left alone on purpose: capital M = major, lowercase m = minor.
    q = q.replace(/maj/gi, "maj").replace(/min/gi, "min").replace(/dim/gi, "dim")
         .replace(/aug/gi, "aug").replace(/sus/gi, "sus").replace(/add/gi, "add");

    // Normalize some unicode / shorthand
    q = q.replace(/Δ/g, "maj7").replace(/°/g, "dim").replace(/ø/g, "m7b5")
         .replace(/\+/g, "aug").replace(/–|—/g, "-");

    // Pull off explicit alterations like b5 #5 b9 #9 #11 b13, and adds.
    var alts = [];
    q = q.replace(/(?:\(|\s)?(b5|#5|b9|#9|#11|b13|add9|add11|add13|add2|add4|sus2|sus4|sus)(?:\)|\s)?/g,
      function (_, a) { alts.push(a); return ""; });

    q = q.trim();

    var iv; // base interval set as a map for easy alteration

    function set(arr) { var o = {}; arr.forEach(function (n) { o[n] = true; }); return o; }

    // ---- base quality + seventh/extension ----
    // minor family
    if (/^(m|min|-)(maj7|M7)/.test(q))      iv = set([0,3,7,11]);            // m(maj7)
    else if (/^(m|min|-)(13)/.test(q))      iv = set([0,3,7,10,14,21]);
    else if (/^(m|min|-)(11)/.test(q))      iv = set([0,3,7,10,14,17]);
    else if (/^(m|min|-)(9)/.test(q))       iv = set([0,3,7,10,14]);
    else if (/^(m|min|-)(7)/.test(q))       iv = set([0,3,7,10]);
    else if (/^(m|min|-)(6)/.test(q))       iv = set([0,3,7,9]);
    else if (/^(m|min|-)$/.test(q))         iv = set([0,3,7]);
    // half-diminished already mapped above via ø -> m7b5; explicit:
    else if (/^m7b5$/.test(q))              iv = set([0,3,6,10]);
    // diminished family
    else if (/^dim7$/.test(q))              iv = set([0,3,6,9]);
    else if (/^dim$/.test(q))               iv = set([0,3,6]);
    // augmented
    else if (/^aug7$/.test(q))              iv = set([0,4,8,10]);
    else if (/^aug$/.test(q))               iv = set([0,4,8]);
    // dominant / major-seventh family
    else if (/^maj13$|^M13$/.test(q))       iv = set([0,4,7,11,14,21]);
    else if (/^maj9$|^M9$/.test(q))         iv = set([0,4,7,11,14]);
    else if (/^maj7$|^M7$/.test(q))         iv = set([0,4,7,11]);
    else if (/^13$/.test(q))                iv = set([0,4,7,10,14,21]);
    else if (/^11$/.test(q))                iv = set([0,4,7,10,14,17]);
    else if (/^9$/.test(q))                 iv = set([0,4,7,10,14]);
    else if (/^7$/.test(q))                 iv = set([0,4,7,10]);
    else if (/^6\/9$|^69$/.test(q))         iv = set([0,4,7,9,14]);
    else if (/^6$/.test(q))                 iv = set([0,4,7,9]);
    else if (/^5$/.test(q))                 iv = set([0,7]);                  // power chord
    else if (/^(maj|M)$/.test(q))           iv = set([0,4,7]);
    else if (q === "")                      iv = set([0,4,7]);                // bare = major
    else                                    iv = null;                       // unknown

    if (!iv) return null;

    // ---- apply sus (replaces the 3rd) ----
    alts.forEach(function (a) {
      if (a === "sus2") { delete iv[3]; delete iv[4]; iv[2] = true; }
      if (a === "sus4" || a === "sus") { delete iv[3]; delete iv[4]; iv[5] = true; }
    });

    // ---- apply alterations ----
    alts.forEach(function (a) {
      switch (a) {
        case "b5":  delete iv[7]; iv[6] = true; break;
        case "#5":  delete iv[7]; iv[8] = true; break;
        case "b9":  iv[13] = true; break;
        case "#9":  iv[15] = true; break;
        case "#11": iv[18] = true; break;
        case "b13": iv[20] = true; break;
        case "add9": case "add2": iv[14] = true; break;
        case "add11": case "add4": iv[17] = true; break;
        case "add13": iv[21] = true; break;
      }
    });

    return Object.keys(iv).map(Number).sort(function (a, b) { return a - b; });
  }

  // Parse a full symbol like "Db/Eb", "Cmaj7", "G7#9".
  function parse(raw) {
    if (!raw) return null;
    var input = raw.trim();
    var bass = null, main = input;

    var slash = input.indexOf("/");
    if (slash > -1) {
      var after = input.slice(slash + 1).trim();
      // Only a real bass note (starts with A-G) counts as a slash bass;
      // this preserves chord shorthands like "C6/9".
      if (/^[A-Ga-g]/.test(after)) {
        main = input.slice(0, slash).trim();
        bass = after;
      }
    }

    var rm = main.match(/^([A-Ga-g](?:#{1,2}|b{1,2}|x)?)(.*)$/);
    if (!rm) return null;

    var rootName = rm[1];
    var rootPc = noteToPc(rootName);
    if (rootPc === null) return null;

    var ivs = intervalsFor(rm[2]);
    if (!ivs) return null;

    var bassPc = null;
    if (bass) {
      bassPc = noteToPc(bass);
      if (bassPc === null) return null;
    }

    return {
      input: input,
      rootName: rootName,
      rootPc: rootPc,
      intervals: ivs,
      bassName: bass,
      bassPc: bassPc
    };
  }

  // Smart voicing -> array of MIDI note numbers.
  // Chord tones rise from a comfortable register; an explicit bass note
  // sits below in its own octave so slash chords sound right.
  function voice(chord, baseOctave) {
    if (!chord) return [];
    var oct = baseOctave == null ? 4 : baseOctave;
    var midis = [];
    var prev = -Infinity;

    chord.intervals.forEach(function (semi) {
      var m = 12 * (oct + 1) + chord.rootPc + semi;
      while (m <= prev) m += 12;     // keep notes ascending, no clustering
      prev = m;
      midis.push(m);
    });

    if (chord.bassPc !== null) {
      // place bass two octaves down from the chord root register
      var bassMidi = 12 * (oct - 1 + 1) + chord.bassPc;
      while (bassMidi >= midis[0]) bassMidi -= 12;   // ensure it's the lowest voice
      midis.unshift(bassMidi);
    }
    return midis;
  }

  function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  global.ChordEngine = {
    parse: parse,
    voice: voice,
    midiToFreq: midiToFreq,
    noteToPc: noteToPc
  };
})(typeof window !== "undefined" ? window : globalThis);
