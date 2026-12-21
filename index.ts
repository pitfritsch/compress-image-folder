import fs from "fs";
import path from "path";
import sharp from "sharp";

// Directories
const imagesDir = "images";
const compressedDir = "compressed";
const printDir = "print";

// Ensure necessary directories exist
if (!fs.existsSync(compressedDir)) {
  fs.mkdirSync(compressedDir, { recursive: true });
}
if (!fs.existsSync(printDir)) {
  fs.mkdirSync(printDir, { recursive: true });
}

async function compressImages() {
  try {
    const files = fs.readdirSync(imagesDir);

    for (const file of files) {
      if (file.endsWith(".jpeg")) {
        const inputPath = path.join(imagesDir, file);
        const outputPath = path.join(compressedDir, file);

        try {
          // Get original timestamps
          const stats = fs.statSync(inputPath);

          // Compress image
          await sharp(inputPath)
            .withMetadata()
            .jpeg({ quality: 70 })
            .toFile(outputPath);

          // Apply original timestamps
          fs.utimesSync(outputPath, stats.atime, stats.mtime);

          console.log(`Compressed: ${file}`);
        } catch (err) {
          console.error(`Error processing ${file}:`, err);
        }
      }
    }

    // After all images are processed, randomly move 100 to print folder
    moveDynamicallyBlockedRandomImages();
  } catch (err) {
    console.error("Error reading images directory:", err);
  }
}

function moveRandomImages() {
  try {
    const files = fs
      .readdirSync(compressedDir)
      .filter((file) => file.endsWith(".jpg"));

    if (files.length === 0) {
      console.log("No images to move.");
      return;
    }

    // Shuffle and pick 100 images
    const selectedFiles = files.sort(() => Math.random() - 0.5).slice(0, 100);

    selectedFiles.forEach((file) => {
      const oldPath = path.join(compressedDir, file);
      const newPath = path.join(printDir, file);

      fs.renameSync(oldPath, newPath);
      console.log(`Moved: ${file}`);
    });

    console.log("Finished moving 100 images.");
  } catch (err) {
    console.error("Error moving images:", err);
  }
}

const NUM_TO_MOVE = 100;
function moveDynamicallyBlockedRandomImages() {
  try {
    // 1. LER E FILTRAR as fotos
    const files = fs
      .readdirSync(compressedDir)
      .filter((file) => file.endsWith(".jpg"));

    const totalFiles = files.length;
    const selectedFiles: string[] = [];

    if (totalFiles < NUM_TO_MOVE) {
      console.warn(`Apenas ${totalFiles} imagens encontradas. Movendo todas.`);
      selectedFiles.push(...files);
    } else {
      // 2. CALCULAR O TAMANHO DO BLOCO (STEP) DINAMICAMENTE
      // Ex: 10000 fotos / 100 = 100. O tamanho do bloco é 100.
      const dynamicBlockSize = Math.floor(totalFiles / NUM_TO_MOVE);

      console.log(`Total de fotos: ${totalFiles}`);
      console.log(`Tamanho do bloco calculado: ${dynamicBlockSize}`);

      // 3. SELECIONAR 1 FOTO ALEATÓRIA POR CADA UM dos 100 BLOCOS
      for (let i = 0; i < NUM_TO_MOVE; i++) {
        // O bloco começa em: 0, 100, 200, 300, etc.
        const blockStart = i * dynamicBlockSize;

        // Geração do Offset Aleatório (dentro do bloco)
        // Gera um número aleatório entre 0 (inclusivo) e dynamicBlockSize (exclusivo).
        const randomOffset = Math.floor(Math.random() * dynamicBlockSize);

        // Índice Final (posição da foto a ser movida)
        const index = blockStart + randomOffset;

        // Se o índice calculado cair além do limite da pasta (o que não deve acontecer
        // se o cálculo estiver correto, mas é bom ter uma checagem de segurança):
        if (index < totalFiles) {
          selectedFiles.push(files[index]);
        } else {
          // Se houver algum erro de cálculo, garantimos que a última foto válida é usada
          // e paramos o loop para evitar problemas.
          selectedFiles.push(files[totalFiles - 1]);
          break;
        }
      }

      // Garante que temos exatamente 100, apenas por segurança.
      selectedFiles.length = Math.min(selectedFiles.length, NUM_TO_MOVE);
    }

    // 4. MOVER as fotos selecionadas
    selectedFiles.forEach((file) => {
      const oldPath = path.join(compressedDir, file);
      const newPath = path.join(printDir, file);

      fs.renameSync(oldPath, newPath);
      console.log(`Movido: ${file}`);
    });

    console.log(
      `Terminado de mover EXATAMENTE ${selectedFiles.length} imagens (1 de cada bloco dinâmico).`
    );
  } catch (err) {
    console.error("Erro ao mover imagens:", err);
  }
}

const TARGET_COUNT = NUM_TO_MOVE; // O número alvo de fotos

function fillTo100Randomly() {
  try {
    // 1. CONTAR AS FOTOS ATUAIS NA PASTA DE IMPRESSÃO
    const currentPrintFiles = fs
      .readdirSync(printDir)
      .filter(
        (file) =>
          file.toLowerCase().endsWith(".jpg") ||
          file.toLowerCase().endsWith(".jpeg")
      );

    const currentCount = currentPrintFiles.length;

    if (currentCount >= TARGET_COUNT) {
      console.log(
        `A pasta de impressão já tem ${currentCount} fotos. Nada a fazer.`
      );
      return;
    }

    const neededCount = TARGET_COUNT - currentCount;
    console.log(
      `Faltam ${neededCount} fotos para atingir o total de ${TARGET_COUNT}.`
    );

    // 2. LER TODAS AS FOTOS DA PASTA ORIGINAL
    const allOriginalFiles = fs
      .readdirSync(compressedDir)
      .filter(
        (file) =>
          file.toLowerCase().endsWith(".jpg") ||
          file.toLowerCase().endsWith(".jpeg")
      );

    // 3. IDENTIFICAR FOTOS DISPONÍVEIS (ORIGINAIS que NÃO estão na pasta de impressão)

    // Convertemos a lista atual de impressão para um Set para pesquisa rápida
    const currentPrintSet = new Set(currentPrintFiles);

    const availableFiles = allOriginalFiles.filter(
      (file) => !currentPrintSet.has(file)
    );

    if (availableFiles.length === 0) {
      console.log(
        "Nenhuma foto restante na pasta original que ainda não esteja na pasta de impressão."
      );
      return;
    }

    // 4. SELECIONAR A QUANTIDADE NECESSÁRIA (TOTALMENTE ALEATÓRIO)

    // Embaralhamos (Shuffle) a lista de arquivos disponíveis de forma totalmente aleatória
    const shuffledAvailableFiles = availableFiles.sort(
      () => Math.random() - 0.5
    );

    // Pegamos exatamente a quantidade necessária
    const filesToMove = shuffledAvailableFiles.slice(0, neededCount);

    console.log(`Serão movidas ${filesToMove.length} fotos aleatórias.`);

    // 5. MOVER AS FOTOS
    filesToMove.forEach((file) => {
      const oldPath = path.join(compressedDir, file);
      const newPath = path.join(printDir, file);

      fs.renameSync(oldPath, newPath);
      console.log(`Movido aleatoriamente: ${file}`);
    });

    console.log(
      `Processo concluído! Pasta de impressão agora tem aproximadamente ${
        currentCount + filesToMove.length
      } fotos.`
    );
  } catch (err) {
    console.error(
      "Erro ao completar as imagens. Verifique os caminhos e permissões:",
      err
    );
  }
}

// Start the process
compressImages();
// moveDynamicallyBlockedRandomImages();
// fillTo100Randomly();
