import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { importarMatriculasCsv } from "../lib/import-matriculas.js";

const arquivo = process.argv[2] || path.join(process.cwd(), "db", "import-matriculas.csv");
if (!fs.existsSync(arquivo)) {
  console.error("Arquivo não encontrado:", arquivo);
  console.error("Baixe a planilha em CSV e salve como db/import-matriculas.csv");
  process.exit(1);
}

const bruto = fs.readFileSync(arquivo, "utf8");
const resultado = await importarMatriculasCsv(bruto);
console.log("Importação concluída:", resultado);
process.exit(0);
