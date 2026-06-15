// grammar.js — grammar parsing, validation, and left recursion removal

// Parse grammar text into an object: { "E": ["T E'", "id"], ... }
function processGrammar(text) {
    const grammar = {};
    for (const line of text.split("\n")) {
        const parts = line.split("->");
        if (parts.length !== 2) continue;
        const left = parts[0].trim();
        const right = parts[1].trim();
        grammar[left] = right.split("|").map(p => p.trim());
    }
    return grammar;
}

// Returns true if any production directly starts with its own non-terminal
function checkLeftRecursion(grammar) {
    for (const nt in grammar) {
        for (const prod of grammar[nt]) {
            if (prod.split(" ")[0] === nt) return true;
        }
    }
    return false;
}

// Removes direct left recursion from one non-terminal
// A -> A α | β  becomes  A -> β A'  and  A' -> α A' | ε
function removeDirectLR(A, productions, grammar) {
    const alpha = []; // left-recursive parts
    const beta  = []; // non-recursive parts

    for (const prod of productions) {
        const first = prod.split(" ")[0];
        if (first === A) {
            const rest = prod.split(" ").slice(1).join(" ").trim();
            alpha.push(rest || "ε");
        } else {
            beta.push(prod);
        }
    }

    if (alpha.length === 0) return productions; // nothing to remove

    // Find a unique name for A' that doesn't clash
    let primeName = A + "'";
    while (grammar[primeName]) primeName += "'";

    const newA      = beta.length > 0
        ? beta.map(b => (b === "ε" ? primeName : b + " " + primeName))
        : [primeName];

    const newAPrime = alpha.map(a => (a === "ε" ? primeName : a + " " + primeName));
    newAPrime.push("ε");

    grammar[primeName] = newAPrime;
    return newA;
}

// Main handler — runs full LR removal algorithm and updates the textarea
function removeLR() {
    const grammarText = document.getElementById("grammar").value.trim();
    if (!grammarText) { showLRMessage("Please enter a grammar first.", "error"); return; }

    const grammar      = processGrammar(grammarText);
    const nonTerminals = Object.keys(grammar);

    if (!checkLeftRecursion(grammar)) {
        showLRMessage("✓ No left recursion found. Grammar is already clean!", "success");
        return;
    }

    // Standard algorithm: substitute earlier non-terminals, then remove direct LR
    for (let i = 0; i < nonTerminals.length; i++) {
        const Ai = nonTerminals[i];

        for (let j = 0; j < i; j++) {
            const Aj = nonTerminals[j];
            const newProductions = [];

            for (const prod of grammar[Ai]) {
                const symbols = prod.split(" ");
                if (symbols[0] === Aj) {
                    for (const ajProd of grammar[Aj]) {
                        const rest   = symbols.slice(1).join(" ");
                        const newProd = rest ? ajProd + " " + rest : ajProd;
                        newProductions.push(newProd.trim());
                    }
                } else {
                    newProductions.push(prod);
                }
            }
            grammar[Ai] = newProductions;
        }

        grammar[Ai] = removeDirectLR(Ai, grammar[Ai], grammar);
    }

    // Write result back to textarea
    const lines = Object.keys(grammar).map(nt => `${nt} -> ${grammar[nt].join(" | ")}`);
    document.getElementById("grammar").value = lines.join("\n");

    showLRMessage("✓ Left recursion removed!\n\nGrammar updated above. You can now parse.", "success");
}

// Show/hide the message box below the grammar panel
function showLRMessage(msg, type) {
    const el = document.getElementById("lrMessage");
    el.textContent = msg;
    el.className   = "lr-message " + (type || "");
    el.style.display = "block";
}

function hideLRMessage() {
    document.getElementById("lrMessage").style.display = "none";
}
