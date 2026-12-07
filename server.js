const express = require("express");
const cors = require("cors");
const { createClient } = require("@supabase/supabase-js");

const app = express();
const PORT = process.env.PORT || 3000;

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.warn("Peringatan: SUPABASE_URL atau SUPABASE_KEY belum diatur.");
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ status: "NETKOLEKSI API aktif" });
});

// 1. Ambil semua film dari Supabase (GET)
app.get("/api/films", async (req, res) => {
  const { data, error } = await supabase
    .from("films")
    .select("*")
    .order("id", { ascending: false });

  if (error) {
    return res.status(500).json({ error: error.message });
  }
  res.json(data);
});

// 2. Tambah film baru ke Supabase (POST)
app.post("/api/films", async (req, res) => {
  const { title, category, image, note } = req.body;

  const { data, error } = await supabase
    .from("films")
    .insert([{ title, category, image, note }])
    .select()
    .single();

  if (error) {
    return res.status(500).json({ error: error.message });
  }
  res.status(201).json(data);
});

// 3. Ubah kategori atau catatan film di Supabase (PATCH)
app.patch("/api/films/:id", async (req, res) => {
  const id = Number(req.params.id);
  const updateData = {};
  if (req.body.category !== undefined) updateData.category = req.body.category;
  if (req.body.note !== undefined) updateData.note = req.body.note;

  const { data, error } = await supabase
    .from("films")
    .update(updateData)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return res.status(500).json({ error: error.message });
  }
  res.json(data);
});

// 4. Hapus film dari Supabase (DELETE)
app.delete("/api/films/:id", async (req, res) => {
  const id = Number(req.params.id);

  const { error } = await supabase.from("films").delete().eq("id", id);

  if (error) {
    return res.status(500).json({ error: error.message });
  }
  res.json({ message: "Film dihapus dari Supabase" });
});

app.listen(PORT, () => {
  console.log(`Server API jalan di http://localhost:${PORT}`);
});