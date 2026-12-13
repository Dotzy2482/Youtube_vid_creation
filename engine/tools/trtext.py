"""Turkish text -> text Piper reads correctly, one caption token at a time.

Every caption token becomes a list of spoken words, so that word timings from
Piper's phoneme alignment can be mapped back onto the caption exactly.

  * numbers are read out:     1984'te  -> bin dokuz yüz seksen dörtte
                              %40      -> yüzde kırk
                              3.       -> üçüncü
  * apostrophes are dropped:  Uşak'ın  -> Uşakın
  * lexicon entries replace whole words (case-insensitive). A value may be a
    respelling ("Nüyork") or raw phonemes in Piper's [[ ... ]] syntax, e.g.
    "osman": "[[ˈɔsman]]". Lexicons: engine/lexicon_tr.json + the video's own
    "lexicon" in script.json (the video wins).
  * "|" tokens are pause marks: no spoken word, handled by tts.py.
"""
import json, os, re

UNITS = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"]
TENS = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"]
BIG = [(10**9, "milyar"), (10**6, "milyon"), (1000, "bin")]
VOWELS = "aeıioöuüâîû"
LOWER = str.maketrans("Iİ", "ıi")


def lower_tr(s):
    return s.translate(LOWER).lower()


def num_words(n):
    """Turkish cardinal as a list of words: 1984 -> [bin, dokuz, yüz, seksen, dört]."""
    if n == 0:
        return ["sıfır"]
    out = []
    for val, name in BIG:
        if n >= val:
            k = n // val
            if not (k == 1 and name == "bin"):
                out += num_words(k)
            out.append(name)
            n %= val
    if n >= 100:
        h = n // 100
        if h > 1:
            out.append(UNITS[h])
        out.append("yüz")
        n %= 100
    if n >= 10:
        out.append(TENS[n // 10])
    if n % 10:
        out.append(UNITS[n % 10])
    return out


def last_vowel(w):
    for ch in reversed(lower_tr(w)):
        if ch in VOWELS:
            return ch
    return "e"


def ordinal(word):
    """bir -> birinci, dört -> dördüncü, altı -> altıncı (4-way vowel harmony)."""
    v = last_vowel(word)
    hv = {"a": "ı", "ı": "ı", "e": "i", "i": "i", "o": "u", "u": "u", "ö": "ü", "ü": "ü"}.get(v, "i")
    stem = word[:-1] + "d" if word.endswith("dört") else word
    return stem + ("" if lower_tr(word)[-1] in VOWELS else hv) + "nc" + hv


def join_suffix(word, suffix):
    if suffix and suffix[0] in VOWELS and word.endswith("dört"):
        word = word[:-1] + "d"           # dört + ü -> dördü
    return word + suffix


def load_lexicon(script=None):
    here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    lex = {}
    path = os.path.join(here, "lexicon_tr.json")
    if os.path.exists(path):
        lex.update({lower_tr(k): v for k, v in json.load(open(path, encoding="utf-8")).items() if not k.startswith("_")})
    if script:
        lex.update({lower_tr(k): v for k, v in script.get("lexicon", {}).items()})
    return lex


TOKEN_RE = re.compile(r"^(?P<pre>[\"“‘'(…\-–—]*)(?P<core>.*?)(?P<post>[\"”’)\.,;:!?…\-–—]*)$")
NUM_RE = re.compile(r"^(?P<pct>%)?(?P<num>\d[\d.]*?)(?P<dot>\.)?(?:[’'](?P<suf>\w+))?$")


def speak_token(tok, lex):
    """Return (spoken_words, trailing_punct) for one caption token."""
    if tok in ("|", "||"):
        return [], ""
    m = TOKEN_RE.match(tok)
    core, post = m.group("core"), m.group("post")
    # keep sentence punctuation (Piper uses it for intonation and pauses), drop quotes
    punct = re.sub(r"[\"”’)]", "", post).replace("…", "...")
    if not core:
        return [], punct
    key = lower_tr(core)
    if key in lex:
        return lex[key].split(), punct
    nm = NUM_RE.match(core)
    if nm:
        digits = nm.group("num").replace(".", "")
        words = num_words(int(digits))
        if nm.group("dot") and not nm.group("suf") and punct == "":
            words[-1] = ordinal(words[-1])            # "3. kez" -> üçüncü kez
        if nm.group("suf"):
            words[-1] = join_suffix(words[-1], lower_tr(nm.group("suf")))
        if nm.group("pct"):
            words = ["yüzde"] + words
        return words, punct
    # apostrophe before a suffix: Uşak'ın -> Uşakın; lexicon may hold the stem
    if "'" in core or "’" in core:
        stem, suf = re.split(r"[’']", core, maxsplit=1)
        if lower_tr(stem) in lex and not lex[lower_tr(stem)].startswith("[["):
            return [lex[lower_tr(stem)] + suf], punct
        return [stem + suf], punct
    return [core], punct


def speakable(text, lex):
    """Caption text -> (tokens, spoken words per token, full spoken string)."""
    toks = text.split()
    per, parts = [], []
    for i, t in enumerate(toks):
        nxt = toks[i + 1] if i + 1 < len(toks) else ""
        if re.fullmatch(r"\d+\.", t) and nxt[:1].islower():
            words, punct = num_words(int(t[:-1])), ""          # "3. kez" -> üçüncü kez
            words[-1] = ordinal(words[-1])
        else:
            words, punct = speak_token(t, lex)
        per.append(len(words))
        if words:
            parts.append(" ".join(words) + punct)
        elif punct and parts:
            parts[-1] += punct
    return toks, per, " ".join(parts)


if __name__ == "__main__":
    import sys
    lex = load_lexicon()
    for line in sys.argv[1:]:
        print(speakable(line, lex)[2])
