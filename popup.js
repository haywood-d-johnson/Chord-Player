/* Chord Player popup — synth playback (Web Audio) + UI wiring.
   Uses ChordEngine from chords.js. No external dependencies. */

(function () {
  "use strict";

  var E = window.ChordEngine;
  var audioCtx = null;

  function ctx() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audioCtx;
  }

  // Play a list of MIDI notes as a warm, lightly-staggered synth chord.
  function playMidis(midis) {
    var c = ctx();
    if (c.state === "suspended") c.resume();

    var now = c.currentTime;
    var dur = 2.6;

    var master = c.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.55, now + 0.02);
    master.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    master.connect(c.destination);

    var per = 0.85 / Math.max(midis.length, 1);

    midis.forEach(function (m, i) {
      var freq = E.midiToFreq(m);
      var start = now + i * 0.05; // gentle roll, low note first

      // Two detuned oscillators per voice for a fuller tone.
      [0, 6].forEach(function (cents, k) {
        var osc = c.createOscillator();
        var g = c.createGain();
        osc.type = k === 0 ? "triangle" : "sine";
        osc.frequency.value = freq * Math.pow(2, cents / 1200);

        g.gain.setValueAtTime(0.0001, start);
        g.gain.exponentialRampToValueAtTime(per * (k === 0 ? 1 : 0.5) + 0.02, start + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        osc.connect(g);
        g.connect(master);
        osc.start(start);
        osc.stop(now + dur + 0.1);
      });
    });
  }

  // Pretty-print a chord symbol: real flat/sharp glyphs, slash bass as superscript.
  function prettyName(raw) {
    function glyph(s) {
      return s.replace(/b/g, "\u266d").replace(/#/g, "\u266f");
    }
    var slash = raw.indexOf("/");
    if (slash > -1) {
      var after = raw.slice(slash + 1).trim();
      if (/^[A-Ga-g]/.test(after)) {
        return glyph(raw.slice(0, slash)) +
          '<span class="sup">/' + glyph(after) + "</span>";
      }
    }
    return glyph(raw);
  }

  var input = document.getElementById("chordInput");
  var nameEl = document.getElementById("chordName");
  var statusEl = document.getElementById("status");

  function go() {
    var raw = input.value.trim();
    if (!raw) { statusEl.textContent = "Type a chord first."; return; }

    var chord = E.parse(raw);
    if (!chord) {
      statusEl.textContent = "Couldn\u2019t read \u201c" + raw + "\u201d \u2014 try Cmaj7 or Db/Eb.";
      return;
    }

    nameEl.innerHTML = prettyName(raw);
    var midis = E.voice(chord);
    playMidis(midis);

    statusEl.textContent = chord.bassName
      ? chord.rootName + " over " + chord.bassName + " bass"
      : "Playing\u2026";
  }

  document.getElementById("playBtn").addEventListener("click", go);
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter") go();
  });
  Array.prototype.forEach.call(document.querySelectorAll(".chip"), function (b) {
    b.addEventListener("click", function () {
      input.value = b.getAttribute("data-c");
      go();
    });
  });

  input.focus();
  input.select();
})();
