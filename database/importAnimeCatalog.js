const fs = require('node:fs/promises');
const path = require('node:path');

const catalogFields = ['title', 'genre', 'ageSuitability', 'episodeCount', 'releaseDate'];
const ageSuitabilityValues = new Set([
  'ALL_AGES',
  '7_PLUS',
  '10_PLUS',
  '13_PLUS',
  '16_PLUS',
  '18_PLUS'
]);

function parseCsvLine(line, lineNumber) {
  const fields = [];
  let field = '';
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"') {
      if (inQuotes && line[index + 1] === '"') {
        field += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (character === ',' && !inQuotes) {
      fields.push(field);
      field = '';
    } else {
      field += character;
    }
  }

  if (inQuotes) {
    throw new Error(`Unclosed quoted field on CSV line ${lineNumber}.`);
  }

  fields.push(field);
  return fields;
}

function parseAnimeCsv(csv) {
  const lines = csv.replace(/^\uFEFF/, '').split(/\r?\n/).filter((line) => line.length > 0);
  if (lines.length < 2) {
    throw new Error('Anime catalog CSV must include a header and at least one record.');
  }

  const headers = parseCsvLine(lines[0], 1);
  if (headers.length !== catalogFields.length
    || headers.some((header, index) => header !== catalogFields[index])) {
    throw new Error(`Anime catalog CSV headers must be: ${catalogFields.join(', ')}.`);
  }

  return lines.slice(1).map((line, index) => {
    const lineNumber = index + 2;
    const values = parseCsvLine(line, lineNumber);
    if (values.length !== catalogFields.length) {
      throw new Error(`Anime catalog CSV line ${lineNumber} has an unexpected number of fields.`);
    }

    const [title, genre, ageSuitability, episodeCountText, releaseDate] = values;
    const episodeCount = Number(episodeCountText);
    const isYear = /^\d{4}$/.test(releaseDate);
    const parsedReleaseDate = releaseDate
      ? new Date(`${releaseDate}T00:00:00.000Z`)
      : null;
    const isValidDate = !releaseDate || isYear || (
      /^\d{4}-\d{2}-\d{2}$/.test(releaseDate)
      && !Number.isNaN(parsedReleaseDate.getTime())
      && parsedReleaseDate.toISOString().slice(0, 10) === releaseDate
    );
    if (!title.trim() || !genre.trim() || !ageSuitabilityValues.has(ageSuitability)
      || !Number.isSafeInteger(episodeCount) || episodeCount < 1 || !isValidDate) {
      throw new Error(`Anime catalog CSV line ${lineNumber} contains invalid data.`);
    }

    return {
      title,
      genre,
      ageSuitability,
      episodeCount,
      releaseDate: releaseDate || null,
      description: `Catalog entry for ${title}. Genres: ${genre}.`
    };
  });
}

async function importAnimeCatalog(models, records) {
  const { Anime, sequelize } = models;
  await sequelize.authenticate();
  await sequelize.sync();

  const transaction = await sequelize.transaction();
  let created = 0;
  let updated = 0;
  let existing = 0;

  try {
    for (const record of records) {
      const [anime, wasCreated] = await Anime.findOrCreate({
        where: {
          title: record.title,
          genre: record.genre,
          ageSuitability: record.ageSuitability
        },
        defaults: record,
        transaction
      });

      if (wasCreated) {
        created += 1;
      } else {
        existing += 1;
        const updates = {};
        for (const field of ['episodeCount', 'releaseDate', 'description']) {
          if (anime[field] !== record[field]) {
            updates[field] = record[field];
          }
        }
        if (Object.keys(updates).length > 0) {
          await anime.update(updates, { transaction });
          updated += 1;
        }
      }
    }

    await transaction.commit();
    return { created, updated, existing };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

async function runImport() {
  const { sequelize, Anime } = require('./models');

  try {
    const csvPath = path.join(__dirname, '..', 'postman', 'anime-catalog.csv');
    const csv = await fs.readFile(csvPath, 'utf8');
    const result = await importAnimeCatalog({ sequelize, Anime }, parseAnimeCsv(csv));
    console.log(`Anime catalog import complete: ${result.created} created, ${result.updated} updated, ${result.existing} unchanged.`);
  } catch (error) {
    console.error('Anime catalog import failed:', error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

if (require.main === module) {
  runImport();
}

module.exports = { importAnimeCatalog, parseAnimeCsv };
