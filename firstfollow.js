// firstfollow.js — FIRST and FOLLOW set computation and table rendering

// Collect all terminal symbols from the grammar
function getTerminals(grammar, nonTerminals) {
    const terms = new Set();
    for (const nt of nonTerminals)
        for (const prod of grammar[nt])
            for (const sym of prod.split(" "))
                if (sym !== "ε" && !nonTerminals.includes(sym)) terms.add(sym);
    return [...terms];
}

// FIRST(A) = terminals that can start any string derived from A (includes ε if A =>* ε)
function computeFirst(grammar, nonTerminals) {
    const first = {};
    for (const nt of nonTerminals) first[nt] = new Set();

    let changed = true;
    while (changed) {
        changed = false;
        for (const nt of nonTerminals) {
            for (const prod of grammar[nt]) {
                const symbols = prod.split(" ");

                if (symbols[0] === "ε") {
                    if (!first[nt].has("ε")) { first[nt].add("ε"); changed = true; }
                    continue;
                }

                for (const sym of symbols) {
                    if (!nonTerminals.includes(sym)) {
                        // Terminal — add it and stop
                        if (!first[nt].has(sym)) { first[nt].add(sym); changed = true; }
                        break;
                    } else {
                        // Non-terminal — add its FIRST (minus ε)
                        for (const t of first[sym])
                            if (t !== "ε" && !first[nt].has(t)) { first[nt].add(t); changed = true; }

                        if (!first[sym].has("ε")) break; // stop if it can't derive ε

                        // If last symbol also derives ε, add ε to FIRST(nt)
                        if (sym === symbols[symbols.length - 1] && first[sym].has("ε"))
                            if (!first[nt].has("ε")) { first[nt].add("ε"); changed = true; }
                    }
                }
            }
        }
    }
    return first;
}

// FOLLOW(A) = terminals that can appear immediately after A in any sentential form
function computeFollow(grammar, nonTerminals, first) {
    const follow = {};
    for (const nt of nonTerminals) follow[nt] = new Set();

    follow[nonTerminals[0]].add("$"); // $ always in FOLLOW of start symbol

    let changed = true;
    while (changed) {
        changed = false;
        for (const nt of nonTerminals) {
            for (const prod of grammar[nt]) {
                const symbols = prod.split(" ").filter(s => s !== "ε");

                for (let i = 0; i < symbols.length; i++) {
                    const sym = symbols[i];
                    if (!nonTerminals.includes(sym)) continue;

                    const beta      = symbols.slice(i + 1);
                    const firstBeta = firstOfString(beta, nonTerminals, first);

                    // Add FIRST(beta) - ε to FOLLOW(sym)
                    for (const t of firstBeta)
                        if (t !== "ε" && !follow[sym].has(t)) { follow[sym].add(t); changed = true; }

                    // If beta =>* ε, add FOLLOW(nt) to FOLLOW(sym)
                    if (beta.length === 0 || firstBeta.has("ε"))
                        for (const t of follow[nt])
                            if (!follow[sym].has(t)) { follow[sym].add(t); changed = true; }
                }
            }
        }
    }
    return follow;
}

// Helper: FIRST of a sequence of symbols (used inside computeFollow)
function firstOfString(symbols, nonTerminals, first) {
    const result = new Set();
    for (const sym of symbols) {
        if (!nonTerminals.includes(sym)) { result.add(sym); return result; }
        for (const t of first[sym]) result.add(t);
        if (!first[sym].has("ε")) { result.delete("ε"); return result; }
    }
    return result; // all symbols derive ε
}

// Build and inject the HTML table into #ffTable
function renderFFTable(nonTerminals, first, follow) {
    const chip = (t) => {
        const cls = t === "ε" ? "eps" : t === "$" ? "dollar" : "term";
        return `<span class="ff-token ${cls}">${t}</span>`;
    };

    let html = `<table class="ff-tbl">
        <thead><tr><th>Non-Terminal</th><th>FIRST</th><th>FOLLOW</th></tr></thead>
        <tbody>`;

    for (const nt of nonTerminals) {
        const f1 = [...first[nt]].sort().map(chip).join("") || '<span class="ff-empty">∅</span>';
        const f2 = [...follow[nt]].sort().map(chip).join("") || '<span class="ff-empty">∅</span>';
        html += `<tr>
            <td class="ff-nt">${nt}</td>
            <td class="ff-set">${f1}</td>
            <td class="ff-set">${f2}</td>
        </tr>`;
    }

    html += `</tbody></table>`;
    document.getElementById("ffTable").innerHTML = html;
}

// Button handler — validates grammar then shows the table
function showFirstFollow() {
    const grammarText = document.getElementById("grammar").value.trim();
    if (!grammarText) { showLRMessage("Please enter a grammar first.", "error"); return; }

    const grammar = processGrammar(grammarText);
    if (checkLeftRecursion(grammar)) {
        showLRMessage("Remove left recursion before computing FIRST/FOLLOW.", "error");
        return;
    }

    const nonTerminals = Object.keys(grammar);
    const first        = computeFirst(grammar, nonTerminals);
    const follow       = computeFollow(grammar, nonTerminals, first);

    renderFFTable(nonTerminals, first, follow);

    const section = document.getElementById("ffSection");
    section.style.display = "block";
    section.scrollIntoView({ behavior: "smooth", block: "start" });
}

function hideFF() {
    document.getElementById("ffSection").style.display = "none";
}
