import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

export default async function handler(req, res) {
  const id = Number(req.query.id);

  if (req.method === "PATCH") {
    const updateData = {};
    if (req.body.category !== undefined) updateData.category = req.body.category;
    if (req.body.note !== undefined) updateData.note = req.body.note;
    if (req.body.image !== undefined) updateData.image = req.body.image;

    const { data, error } = await supabase
      .from("films")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json(data);
  }

  if (req.method === "DELETE") {
    const { error } = await supabase.from("films").delete().eq("id", id);
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ message: "Film dihapus dari Supabase" });
  }

  return res.status(405).json({ error: "Method not allowed" });
}