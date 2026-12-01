# Builds essays/bm-cerita-mi-pedas-t1.json (Kloz bank format) + tayang gap list.
# Token: "text|CODE|flags|alt1;alt2|note"  flags: g=gap on projection page, S/R = confidence (default T), p=penanda wacana
# "~xyz" = literal separator text.
import json, sys

P = [
 # P1
 ["Petang|KN.am", "Sabtu|KN.khas", "itu|KN.gn.tunjuk.umum", "~, ", "saya|KN.gn.diri1", "dan|KT.hubung.gabungan|g",
  "Hafiz|KN.khas", "menonton|KK.tr.aktif|g|melihat;menyaksikan", "sebuah|KN.pb|S||se- + penjodoh bilangan buah",
  "video|KN.am", "tular|KA.sifat|S||tular = tersebar luas dengan cepat (viral)", "di|KT.sendi|g", "telefon pintar|KN.am", "~. ",
  "Seorang|KN.pb|S", "pempengaruh|KN.am", "menghabiskan|KK.tr.aktif", "semangkuk|KN.pb|S", "mi|KN.am",
  "pedas|KA.pancaindera", "tahap|KN.am", "sepuluh|KT.bilangan.tentu", "tanpa|KT.sendi|g", "minum|KK.tr.aktif",
  "setitik|KN.pb|S", "air|KN.am", "pun|KT.penegas", "~. “",
  "Senang|KA.sifat|g|Mudah", "sahaja|KT.penegas", "~!” ", "kata|KK.tr.aktif|S", "Hafiz|KN.khas",
  "dengan|KT.sendi", "bangga|KA.perasaan|g|yakin;megah", "~. ",
  "Kami|KN.gn.diri1", "terus|KT.adverba|S", "berbasikal|KK.ttr.tanpa|g|bergegas;pergi;mengayuh basikal", "ke|KT.sendi|g",
  "gerai|KN.am", "Pak Mat|KN.khas", "yang|KT.hubung.relatif", "terkenal|KA.sifat|g|popular;masyhur;tersohor", "di|KT.sendi|g",
  "pasar malam|KN.am", "~. ",
  "Saya|KN.gn.diri1", "pula|KT.penegas|R", "mahu|KT.bantu.ragam", "merakam|KK.tr.aktif|g|merekod", "cabaran|KN.am",
  "kami|KN.gn.diri1", "kerana|KT.hubung.keterangan|g|sebab", "saya|KN.gn.diri1", "berharap|KK.ttr.pelengkap|S", "video|KN.am",
  "itu|KN.gn.tunjuk.umum", "akan|KT.bantu.aspek", "tular|KA.sifat|S", "~."],
 # P2
 ["Pak Mat|KN.khas", "menghidangkan|KK.tr.aktif|g|menyediakan", "dua|KT.bilangan.tentu", "mangkuk|KN.pb|S", "mi|KN.am",
  "yang|KT.hubung.relatif", "merah menyala|KA.warna|gS|merah|merah yang sangat terang", "~. ",
  "Baunya|KN.am|S||bau + -nya", "sahaja|KT.penegas", "sudah|KT.bantu.aspek", "menyebabkan|KK.tr.aktif|g|membuat;menjadikan",
  "mata|KN.am", "kami|KN.gn.diri1", "pedih|KA.pancaindera|g|berair", "~. ",
  "Kami|KN.gn.diri1", "mula|KT.bantu.aspek|S", "makan|KK.tr.aktif|g|menikmati;menjamah", "mi|KN.am", "itu|KN.gn.tunjuk.umum",
  "dengan|KT.sendi|g", "penuh|KA.ukuran|R", "semangat|KN.am", "~. ",
  "Pada mulanya|FRASA|gp|Mula-mula;Pada awalnya", "~, ", "rasa|KN.am", "mi|KN.am", "itu|KN.gn.tunjuk.umum", "biasa|KA.sifat|g",
  "sahaja|KT.penegas", "~. ",
  "Namun|KT.hubung.gabungan|gp|Walau bagaimanapun;Namun begitu", "~, ", "beberapa|KT.bilangan.taktentu", "saat|KN.am",
  "kemudian|KT.adverba|R", "~, ", "lidah|KN.am", "saya|KN.gn.diri1", "terasa|KK.ttr.pelengkap|S",
  "seperti|KT.sendi|g|bagai;bagaikan;seolah-olah", "terbakar|KK.ttr.tanpa|S", "~. ",
  "Muka|KN.am", "Hafiz|KN.khas", "menjadi|KK.ttr.pelengkap|g|bertukar;berubah", "merah padam|KA.warna|gS|merah|merah sekali (muka)",
  "dan|KT.hubung.gabungan|g", "peluh|KN.am", "membasahi|KK.tr.aktif|g", "dahinya|KN.am|S", "~. ",
  "Kami|KN.gn.diri1", "terjerit-jerit|KK.ttr.tanpa|S", "kepedasan|KA.pancaindera|R", "sambil|KT.hubung.keterangan|g",
  "mengipas|KK.tr.aktif|g|mengipas-ngipas;mengipas-ngipaskan", "mulut|KN.am", "dengan|KT.sendi|g", "tangan|KN.am", "~."],
 # P3
 ["Akhirnya|FRASA|gp|Kemudian", "~, ", "kami|KN.gn.diri1", "mengalah|KK.ttr.tanpa|g|menyerah;berhenti", "lalu|KT.hubung.gabungan|g|dan",
  "membeli|KK.tr.aktif", "susu|KN.am", "sejuk|KA.pancaindera|g|dingin", "dari|KT.sendi|g|di", "gerai|KN.am",
  "sebelah|KT.arah|R", "~. ",
  "Orang ramai|KN.am", "yang|KT.hubung.relatif|g", "melihat|KK.tr.aktif", "gelagat|KN.am", "kami|KN.gn.diri1",
  "ketawa|KK.ttr.tanpa|g|tertawa;gelak", "terbahak-bahak|KA.cara|S", "~. ",
  "Video|KN.am", "itu|KN.gn.tunjuk.umum", "memang|KT.penegas|R", "tular|KA.sifat|S", "~, ", "tetapi|KT.hubung.gabungan|g|namun", "kami|KN.gn.diri1",
  "kelihatan|KK.ttr.pelengkap|S", "bagai|KT.sendi|S", "cacing|KN.am", "kepanasan|KA.pancaindera|S", "~! ",
  "Pada|KT.sendi|g", "malam|KN.am", "itu|KN.gn.tunjuk.umum", "~, ", "perut|KN.am", "saya|KN.gn.diri1",
  "meragam|KK.ttr.tanpa|S", "dan|KT.hubung.gabungan", "saya|KN.gn.diri1", "berulang-alik|KK.ttr.tanpa|g",
  "ke|KT.sendi|g", "tandas|KN.am", "~."],
 # P4
 ["Sejak|KT.sendi|g|Mulai;Semenjak", "hari|KN.am", "itu|KN.gn.tunjuk.umum", "~, ", "saya|KN.gn.diri1", "sedar|KK.ttr.pelengkap|R",
  "bahawa|KT.hubung.komplemen|g", "tidak|KT.nafi", "semua|KT.bilangan.himpunan", "perkara|KN.am",
  "yang|KT.hubung.relatif|g", "tular|KA.sifat|S", "wajar|KT.bantu.ragam|R", "ditiru|KK.tr.pasif|g|diikuti;dicuba;dicontohi", "~. ",
  "Kesihatan|KN.am", "kita|KN.gn.diri1", "jauh|KT.penguat.hadapan|R", "lebih|KT.penguat.hadapan",
  "berharga|KA.sifat|g|penting;bernilai", "daripada|KT.sendi|g", "populariti|KN.am", "di|KT.sendi", "media sosial|KN.am", "~."],
]

units, paras, gaps = [], [], []
for para in P:
    out = []
    for tok in para:
        if tok.startswith("~"):
            s = tok[1:]
            if out and isinstance(out[-1], str):
                out[-1] += s
            else:
                out.append(s)
            continue
        parts = tok.split("|") + [""] * 5
        t, k, fl, alts, note = parts[:5]
        if out and isinstance(out[-1], int):
            out.append(" ")
        u = {"t": t, "k": k, "y": "R" if "R" in fl else ("S" if "S" in fl else "T")}
        if alts:
            u["a"] = alts.split(";")
        if note:
            u["o"] = note
        if "p" in fl:
            u["w"] = "pw"
        i = len(units)
        units.append(u)
        out.append(i)
        if "g" in fl:
            gaps.append(i)
    paras.append(out)

def find(t, nth=0):
    hits = [i for i, u in enumerate(units) if u["t"] == t]
    return hits[nth]

L = lambda t, l, o, alt=None, n=0: {"a": find(t, n), "b": find(t, n), "l": l, "alt": alt or [], "o": o}
lens = [
 L("tular", "kt", "Tular bermaksud tersebar dengan cepat dan meluas, terutamanya di media sosial."),
 L("pempengaruh", "kt", "Pempengaruh ialah istilah DBP untuk 'influencer'."),
 L("tanpa", "tb", "Tanpa ialah kata sendi nama yang bermaksud 'tidak dengan'."),
 L("ke", "tb", "Ke digunakan di depan tempat. Kepada digunakan di depan orang, haiwan atau perkara abstrak.", n=0),
 L("terkenal", "kt", "Terkenal bermaksud diketahui oleh ramai orang.", ["popular", "masyhur"]),
 L("merah menyala", "kt", "Merah menyala ialah merah yang sangat terang, seperti api."),
 L("menyebabkan", "tb", "Gunakan 'menyebabkan' atau 'membuat'. Jangan tulis 'membuatkan' di sini.", ["membuat", "menjadikan"]),
 L("Pada mulanya", "pw", "Penanda wacana permulaan: menunjukkan perkara yang berlaku dahulu.", ["Mula-mula"]),
 L("Namun", "pw", "Penanda wacana pertentangan: keadaan berubah daripada jangkaan.", ["Walau bagaimanapun", "Namun begitu"]),
 L("seperti", "tb", "Seperti ialah kata sendi nama untuk membandingkan sesuatu.", ["bagai", "bagaikan"]),
 L("merah padam", "kt", "Merah padam bermaksud sangat merah, biasanya untuk muka."),
 L("sambil", "tb", "Sambil ialah kata hubung: dua perbuatan berlaku pada masa yang sama."),
 L("Akhirnya", "pw", "Penanda wacana turutan: perkara yang berlaku pada penghujung peristiwa."),
 L("kerana", "tb", "Kerana ialah kata hubung keterangan yang memberi sebab."),
 L("tetapi", "tb", "Tetapi ialah kata hubung gabungan yang menunjukkan pertentangan."),
 {"a": find("bagai"), "b": find("kepanasan"), "l": "pb", "alt": [], "o": "Bagai cacing kepanasan: sangat gelisah dan tidak dapat duduk diam."},
 L("dari", "tb", "Dari digunakan untuk tempat atau arah asal. Daripada digunakan untuk orang, perbandingan dan asal kejadian.", ["di"]),
 L("gelagat", "kt", "Gelagat bermaksud tingkah laku atau aksi seseorang yang menarik perhatian."),
 L("terbahak-bahak", "kt", "Ketawa terbahak-bahak bermaksud ketawa dengan kuat."),
 L("meragam", "kt", "Perut meragam bermaksud perut sakit atau tidak selesa."),
 L("Sejak", "tb", "Sejak ialah kata sendi nama yang menunjukkan permulaan masa.", ["Mulai"]),
 L("bahawa", "tb", "Bahawa ialah kata hubung komplemen. Klausanya melengkapkan kata 'sedar'."),
 L("daripada", "tb", "Daripada digunakan untuk membandingkan dua perkara.")
]

essay = {
 "id": "bm-cerita-mi-pedas-t1", "lang": "bm", "title": "Cabaran Mi Pedas Tahap 10", "level": "kssm-1",
 "jenis": "cerita-pengalaman",
 "soalan": "Anda dan rakan anda pernah mencuba satu cabaran makanan yang sedang tular di media sosial. Ceritakan pengalaman anda itu dan pengajaran yang anda peroleh.",
 "sumber": "Claude draft 2026-12-01", "status": "draf",
 "umpan": ["kepada", "oleh", "kenyang", "tidur"], "nogap": [],
 "cabaran": "Tulis tiga ayat tentang satu makanan tular yang anda pernah cuba. Gunakan satu kata hubung dan satu kata sendi nama.",
 "paras": paras, "units": units, "lens": lens,
}
json.dump(essay, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
json.dump(gaps, open(sys.argv[2], "w"))
words = sum(len(u["t"].split()) for u in units)
from collections import Counter
print("words", words, "gaps", len(gaps), Counter(units[g]["k"].split(".")[0] for g in gaps))
print("\n\n".join("".join(units[x]["t"] if isinstance(x, int) else x for x in p) for p in paras))
