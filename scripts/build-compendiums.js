const fs = require('fs');
const os = require('os');
const path = require('path');
const { createHash } = require('crypto');
const { v4: uuidv4 } = require('uuid');
const { marked } = require('marked');

const editions = {
    modern: {
        abilities: 'abilities.db',
        groupAbilities: 'group-abilities',
        guides: 'modern-guides',
        journals: {
            gameRules: {
                source: 'game_rules.md',
                id: 'k3l5m7n9o1p3q5r7',
                name: 'Game Rules',
                pageName: 'Game Rules',
                pageIds: { 'Game Rules': 's9t1u3v5w7x9y1z3' },
                icon: 'icons/svg/book.svg'
            },
            systemGuide: {
                source: 'system_guide.md',
                id: 'a8f3d9e2b4c6h1k5',
                name: 'System Guide',
                pageName: 'System Overview',
                splitSections: true,
                pageIds: {
                    'System Overview': 'm7n9p2q4r6s8t0u1',
                    'Character Creation & Management': 'v3w5x7y9z1a3b5c7',
                    'Interactive Dice Roller': 'd9e1f3g5h7i9j1k3',
                    'Abilities & Items': 'l5m7n9o1p3q5r7s9',
                    'GM Tools & Features': 't1u3v5w7x9y1z3a5',
                    'Tips & Best Practices': 'b7c9d1e3f5g7h9i1'
                },
                icon: 'icons/svg/d20-black.svg'
            }
        }
    },
    fantasy: {
        abilities: 'fantasy-abilities.db',
        groupAbilities: 'fantasy-group-abilities',
        guides: 'fantasy-guides',
        journals: {
            gameRules: {
                source: 'game_rules.md',
                id: 'd86ddb52a5574194',
                name: 'Game Rules',
                pageName: 'Game Rules',
                pageIds: { 'Game Rules': 'f0660beabf5a4d40' },
                icon: 'icons/svg/book.svg'
            },
            systemGuide: {
                source: 'system_guide.md',
                id: '33364a90bc544c15',
                name: 'System Guide',
                pageName: 'System Overview',
                splitSections: true,
                pageIds: {
                    'System Overview': '8530fa75c4954f0c',
                    'Character Creation and Management': '77d1df1600214ee5',
                    'Interactive Dice Roller': 'e6e27b7997ff4cf9',
                    'Abilities and Items': 'faeeabac0cea400b',
                    'GM Tools and Features': '5b2f7faeafc341bb',
                    'Campaign Management': 'f068b00daaa74692',
                    'Tips and Best Practices': '45613a71695943b4'
                },
                icon: 'icons/svg/d20-black.svg'
            }
        }
    }
};

function getEdition(edition) {
    if (!Object.prototype.hasOwnProperty.call(editions, edition)) {
        throw new Error(`Unknown edition: ${edition}`);
    }
    return editions[edition];
}

// Helper function to convert CSV to array of objects with proper quote handling
function parseCSV(csvContent) {
    const lines = csvContent.trim().split('\n');
    const headers = parseCSVLine(lines[0]);
    
    return lines.slice(1).map(line => {
        const values = parseCSVLine(line);
        const obj = {};
        headers.forEach((header, index) => {
            obj[header] = values[index] || '';
        });
        return obj;
    });
}

// Helper function to parse a single CSV line handling quotes properly
function parseCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    let i = 0;
    
    while (i < line.length) {
        const char = line[i];
        const nextChar = line[i + 1];
        
        if (char === '"') {
            if (inQuotes && nextChar === '"') {
                // Escaped quote
                current += '"';
                i += 2;
            } else {
                // Start or end of quoted field
                inQuotes = !inQuotes;
                i++;
            }
        } else if (char === ',' && !inQuotes) {
            // Field separator
            result.push(current.trim());
            current = '';
            i++;
        } else {
            current += char;
            i++;
        }
    }
    
    // Add the last field
    result.push(current.trim());
    
    return result;
}

// Helper function to create a slug from a name
function createSlug(name) {
    return name.toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9\-]/g, '')
        .replace(/\-+/g, '-')
        .replace(/^-|-$/g, '');
}

function validateIcons(entries) {
    const seen = new Set();
    const systemPrefix = 'systems/never-stop-blowing-up/';
    for (const entry of entries) {
        if (seen.has(entry.img)) {
            throw new Error(`Duplicate icon path: ${entry.img}`);
        }
        seen.add(entry.img);
        const assetPath = path.join(__dirname, '..', entry.img.slice(systemPrefix.length));
        if (!fs.existsSync(assetPath)) {
            throw new Error(`Missing icon: ${entry.img}`);
        }
    }
}

function getGroupSuiteOrder(markdown, suiteNames) {
    const tokens = marked.lexer(markdown);
    const sections = tokens.filter(token => token.type === 'heading' && token.text === 'Group Suites');
    if (sections.length !== 1) throw new Error('Expected exactly one Group Suites section in game rules');
    const section = sections[0];
    const sectionIndex = tokens.indexOf(section);
    const candidates = [];
    for (const token of tokens.slice(sectionIndex + 1)) {
        if (token.type === 'heading' && token.depth <= section.depth) break;
        if (token.type === 'heading' && token.depth === section.depth + 1) {
            const match = token.text.match(/^(.*?)\s+\(d(\d+)\)$/);
            if (match) candidates.push({ name: match[1], die: `d${match[2]}` });
        } else if (token.type === 'list') {
            for (const item of token.items) {
                const match = item.text.match(/^\*\*(.*?)\s+\(d(\d+)\):\*\*/);
                if (match) candidates.push({ name: match[1], die: `d${match[2]}` });
            }
        }
    }

    const order = new Map();
    for (const candidate of candidates) {
        const matches = suiteNames.filter(name => candidate.name === name || candidate.name.endsWith(` ${name}`));
        if (matches.length !== 1 || order.has(matches[0])) {
            throw new Error(`Unknown, ambiguous, or duplicate group suite in game rules: ${candidate.name}`);
        }
        order.set(matches[0], { index: order.size, die: candidate.die });
    }
    const missing = suiteNames.filter(name => !order.has(name));
    if (missing.length) throw new Error(`Group suites missing from game rules: ${missing.join(', ')}`);
    return order;
}

// Build individual abilities compendium
function buildAbilitiesCompendium(edition = 'modern') {
    const config = getEdition(edition);
    console.log(`📋 Building ${edition} abilities compendium...`);
    
    const csvPath = path.join(__dirname, '../game_data/editions', edition, 'abilities.csv');
    const csvContent = fs.readFileSync(csvPath, 'utf8');
    const abilities = parseCSV(csvContent);
    
    const compendiumEntries = abilities.map((ability, index) => {
        const name = ability['Ability Name'];
        const slug = createSlug(name);
        const iconPath = `systems/never-stop-blowing-up/assets/editions/${edition}/abilities/${slug}.svg`;
        
        // Generate more unique ID using timestamp + index to avoid collisions
        const uniqueId = uuidv4().replace(/-/g, '').substring(0, 16);
        
        return {
            _id: uniqueId,
            name: name,
            type: 'ability',
            img: iconPath,
            system: {
                description: ability['Effect'],
                category: 'individual'
            },
            effects: [],
            flags: {},
            sort: index * 100000,
            ownership: { default: 0 },
            folder: null
        };
    });
    
    validateIcons(compendiumEntries);
    // Write compendium entries to .db file (NeDB format)
    const outputPath = path.join(__dirname, '../packs', config.abilities);
    const content = compendiumEntries.map(entry => JSON.stringify(entry)).join('\n');
    fs.writeFileSync(outputPath, content);
    
    console.log(`✅ Created ${compendiumEntries.length} ability entries`);
    return compendiumEntries.length;
}

function createGroupAbilityDocuments(edition = 'modern') {
    getEdition(edition);
    const csvPath = path.join(__dirname, '../game_data/editions', edition, 'group_abilities.csv');
    const csvContent = fs.readFileSync(csvPath, 'utf8');
    const groupAbilities = parseCSV(csvContent);
    const idsPath = path.join(__dirname, '../game_data/editions', edition, 'group_ability_ids.json');
    const ids = JSON.parse(fs.readFileSync(idsPath, 'utf8'));
    const rulesPath = path.join(__dirname, '../game_data/editions', edition, 'game_rules.md');
    const suiteNames = [...new Set(groupAbilities.map(ability => ability['Group Suite'].split(' (')[0]))];
    const suiteOrder = getGroupSuiteOrder(fs.readFileSync(rulesPath, 'utf8'), suiteNames);
    const usedIds = new Set();
    const usedNames = new Set();
    const folders = new Map();
    
    // Define dice order for sorting
    const diceOrder = { 'd6': 1, 'd8': 2, 'd10': 3, 'd12': 4, 'd20': 5 };
    
    // Sort abilities by dice requirement then by suite name
    const sortedAbilities = groupAbilities.sort((a, b) => {
        const aDice = a['Group Suite'].match(/d(\d+)/)?.[0] || 'd6';
        const bDice = b['Group Suite'].match(/d(\d+)/)?.[0] || 'd6';
        const aDiceOrder = diceOrder[aDice] || 999;
        const bDiceOrder = diceOrder[bDice] || 999;
        
        if (aDiceOrder !== bDiceOrder) {
            return aDiceOrder - bDiceOrder;
        }
        
        // If same dice requirement, sort by suite name
        const aSuite = a['Group Suite'].split(' (')[0];
        const bSuite = b['Group Suite'].split(' (')[0];
        return aSuite.localeCompare(bSuite);
    });
    
    const compendiumEntries = sortedAbilities.map((ability, index) => {
        const suiteName = ability['Group Suite'].split(' (')[0]; // Remove unlock requirement from name
        const abilityName = ability['Ability Name'];
        const unlockRequirement = ability['Group Suite'].match(/\(([^)]+)\)/)?.[1] || '';
        const diceRequirement = ability['Group Suite'].match(/d(\d+)/)?.[0];
        if (!diceRequirement || diceRequirement !== suiteOrder.get(suiteName).die) {
            throw new Error(`Group suite unlock does not match game rules: ${ability['Group Suite']}`);
        }
        
        const suiteSlug = createSlug(suiteName);
        const abilitySlug = createSlug(abilityName);
        const fileName = `${suiteSlug}-${abilitySlug}.svg`;
        const iconPath = `systems/never-stop-blowing-up/assets/editions/${edition}/individual-group-abilities/${fileName}`;
        
        const originalName = `${suiteName}: ${abilityName}`;
        const uniqueId = ids[originalName];
        if (!suiteName || !abilityName || usedNames.has(originalName)) {
            throw new Error(`Invalid or duplicate group ability: ${originalName}`);
        }
        if (typeof uniqueId !== 'string' || !/^[a-zA-Z0-9]{16}$/.test(uniqueId) || usedIds.has(uniqueId)) {
            throw new Error(`Missing, invalid, or duplicate group ability ID: ${originalName}`);
        }
        usedNames.add(originalName);
        usedIds.add(uniqueId);
        if (!folders.has(suiteName)) {
            const folderId = createHash('sha256')
                .update(`nsbu:group-ability-folder:${edition}:${suiteName}`)
                .digest('hex').slice(0, 16);
            folders.set(suiteName, {
                _id: folderId,
                name: `${suiteName} (Unlocks at ${diceRequirement.toUpperCase()})`,
                type: 'Item',
                folder: null,
                sorting: 'm',
                sort: suiteOrder.get(suiteName).index * 100000,
                flags: {}
            });
        }
        
        return {
            _id: uniqueId,
            name: originalName,
            type: 'group-ability',
            img: iconPath,
            system: {
                description: ability['Effect'],
                groupSuite: suiteName,
                unlockRequirement: unlockRequirement,
                diceRequirement: diceRequirement,
                category: 'group',
                originalName: originalName // Store the clean name for display
            },
            effects: [],
            flags: {},
            sort: index * 100000,
            ownership: { default: 0 },
            folder: folders.get(suiteName)._id
        };
    });

    const unusedNames = Object.keys(ids).filter(name => !usedNames.has(name));
    if (unusedNames.length) {
        throw new Error(`Group ability IDs have no matching source entry: ${unusedNames.join(', ')}`);
    }
    const folderIds = new Set();
    for (const folder of folders.values()) {
        if (folderIds.has(folder._id) || usedIds.has(folder._id)) {
            throw new Error(`Duplicate group folder ID: ${folder.name}`);
        }
        folderIds.add(folder._id);
    }
    validateIcons(compendiumEntries);
    return { folders: [...folders.values()], items: compendiumEntries };
}

async function buildGroupAbilitiesCompendium(edition = 'modern', outputDirectory = path.join(__dirname, '../packs')) {
    const config = getEdition(edition);
    const { folders, items } = createGroupAbilityDocuments(edition);
    const sourceDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'nsbu-group-pack-'));
    try {
        for (const [collection, documents] of [['folders', folders], ['items', items]]) {
            for (const document of documents) {
                const source = { ...document, _key: `!${collection}!${document._id}` };
                fs.writeFileSync(path.join(sourceDirectory, `${collection}-${document._id}.json`), JSON.stringify(source));
            }
        }
        const { compilePack } = await import('@foundryvtt/foundryvtt-cli');
        await compilePack(sourceDirectory, path.join(outputDirectory, config.groupAbilities));
    } finally {
        fs.rmSync(sourceDirectory, { recursive: true, force: true });
    }
    console.log(`✅ Created ${items.length} ${edition} group abilities in ${folders.length} suite folders`);
    return items.length;
}

function markdownToJournalPages(markdown, defaultPageName, splitSections = false) {
    let content = markdown
        .replace(/^\uFEFF/, '')
        .replace(/^#\s+[^\r\n]+\r?\n+/, '')
        .trim();

    if (!splitSections) {
        return [{ name: defaultPageName, content: marked.parse(content) }];
    }

    content = content.replace(/^(?:[ \t]*---[ \t]*(?:\r?\n|$))+/, '').trim();
    const lines = content.split(/\r?\n/);
    const pages = [];
    let currentPage = null;
    let preamble = [];

    for (const line of lines) {
        const heading = line.match(/^##\s+(.+?)\s*#*\s*$/);
        if (heading) {
            if (currentPage) {
                pages.push(currentPage);
            } else if (preamble.some((entry) => entry.trim())) {
                pages.push({
                    name: defaultPageName,
                    lines: preamble
                });
            }
            currentPage = { name: heading[1], lines: [line] };
        } else if (currentPage) {
            currentPage.lines.push(line);
        } else {
            preamble.push(line);
        }
    }

    if (currentPage) {
        pages.push(currentPage);
    } else if (preamble.some((entry) => entry.trim())) {
        pages.push({ name: defaultPageName, lines: preamble });
    }

    return pages.map((page) => ({
        name: page.name,
        content: marked.parse(page.lines.join('\n').trim())
    }));
}

function createJournalDocuments(edition = 'modern') {
    const config = getEdition(edition);
    return Object.entries(config.journals).map(([journalType, journalConfig], journalIndex) => {
        const sourcePath = path.join(__dirname, '../game_data/editions', edition, journalConfig.source);
        const markdown = fs.readFileSync(sourcePath, 'utf8');
        const ids = new Set();
        const pages = markdownToJournalPages(markdown, journalConfig.pageName, journalConfig.splitSections)
            .map((page, index) => {
                const id = Object.prototype.hasOwnProperty.call(journalConfig.pageIds, page.name)
                    ? journalConfig.pageIds[page.name]
                    : createHash('sha256').update(`${edition}:${journalType}:${page.name}`).digest('hex').slice(0, 16);
                if (ids.has(id)) throw new Error(`Duplicate journal page ID or name: ${page.name}`);
                ids.add(id);
                return {
                    _id: id,
                    name: page.name,
                    type: 'text',
                    title: { show: true, level: 1 },
                    text: { format: 1, content: page.content },
                    image: {},
                    video: {},
                    src: null,
                    sort: index * 100000,
                    ownership: { default: -1 },
                    flags: {}
                };
            });

        return {
            _id: journalConfig.id,
            name: journalConfig.name,
            img: journalConfig.icon,
            pages,
            folder: null,
            sort: journalIndex * 100000,
            ownership: { default: -1 },
            flags: {}
        };
    });
}

async function buildJournalCompendium(edition = 'modern', outputDirectory = path.join(__dirname, '../packs')) {
    const config = getEdition(edition);
    const journals = createJournalDocuments(edition);
    const sourceDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'nsbu-guides-pack-'));
    try {
        for (const journal of journals) {
            const pages = journal.pages.map(page => ({
                ...page,
                _key: `!journal.pages!${journal._id}.${page._id}`
            }));
            fs.writeFileSync(path.join(sourceDirectory, `${journal._id}.json`),
                JSON.stringify({ ...journal, pages, _key: `!journal!${journal._id}` }));
        }
        const { compilePack } = await import('@foundryvtt/foundryvtt-cli');
        await compilePack(sourceDirectory, path.join(outputDirectory, config.guides));
    } finally {
        fs.rmSync(sourceDirectory, { recursive: true, force: true });
    }
    console.log(`✅ Created ${journals.length} journals in ${config.guides}`);
    return journals.length;
}

// Main execution
async function main({ groupsOnly = false, guidesOnly = false, outputDirectory } = {}) {
    console.log('🎬 Building NSBU Compendiums with Icons...\n');
    
    try {
        let itemTotal = 0;
        let journalPackCount = 0;
        for (const edition of Object.keys(editions)) {
            if (groupsOnly) {
                await buildGroupAbilitiesCompendium(edition, outputDirectory);
                continue;
            }
            if (guidesOnly) {
                await buildJournalCompendium(edition, outputDirectory);
                continue;
            }
            const abilitiesCount = buildAbilitiesCompendium(edition);
            const groupAbilitiesCount = await buildGroupAbilitiesCompendium(edition, outputDirectory);
            itemTotal += abilitiesCount + groupAbilitiesCount;
            await buildJournalCompendium(edition, outputDirectory);
            journalPackCount += 1;
            console.log(`📋 ${edition}: ${abilitiesCount} abilities, ${groupAbilitiesCount} group abilities`);
        }
        
        if (groupsOnly || guidesOnly) {
            console.log(`\n🎯 ${groupsOnly ? 'Group' : 'Guides'} compendium build complete!`);
            return;
        }
        console.log('\n🎯 Compendium Build Complete!');
        console.log(`💥 Total: ${itemTotal} item entries; generated ${journalPackCount} journal packs`);
        
        console.log('\n📂 Icon Paths Used:');
        console.log('   Individual: systems/never-stop-blowing-up/assets/editions/<edition>/abilities/*.svg');
        console.log('   Group Abilities: systems/never-stop-blowing-up/assets/editions/<edition>/individual-group-abilities/*.svg');
        
    } catch (error) {
        console.error('❌ Error building compendiums:', error);
        process.exit(1);
    }
}

// Run if called directly
if (require.main === module) {
    const args = process.argv.slice(2);
    const groupsOnly = args[0] === '--groups-only';
    const guidesOnly = args[0] === '--guides-only';
    const valid = args.length === 0 || ((groupsOnly || guidesOnly) && (args.length === 1
        || (args.length === 3 && args[1] === '--output-dir' && !args[2].startsWith('--'))));
    if (!valid) {
        console.error('Usage: node scripts/build-compendiums.js [--groups-only|--guides-only [--output-dir DIRECTORY]]');
        process.exitCode = 1;
    } else {
        main({ groupsOnly, guidesOnly, outputDirectory: args.length === 3 ? path.resolve(args[2]) : undefined });
    }
}

module.exports = {
    buildAbilitiesCompendium,
    buildGroupAbilitiesCompendium,
    createGroupAbilityDocuments,
    createJournalDocuments,
    buildJournalCompendium,
    markdownToJournalPages,
    main
};