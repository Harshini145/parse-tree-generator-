// parser.js — recursive descent parsing, AST building, and UI handlers

let globalParseTree = null;

// Load a sample grammar and input into the UI
function loadExample() {
    document.getElementById("grammar").value =
        "E -> E + T | T\nT -> T * F | F\nF -> id";
    document.getElementById("inputString").value = "id + id * id";
    hideLRMessage();
}

// Main entry point — reads grammar + input, runs parser, draws tree
function generateTree() {
    hideLRMessage();

    const grammarText = document.getElementById("grammar").value.trim();
    const input       = document.getElementById("inputString").value.trim();

    if (!grammarText || !input) { alert("Please enter both grammar and input string."); return; }

    const grammar = processGrammar(grammarText);

    if (checkLeftRecursion(grammar)) {
        setResult("error", "✗", "Left Recursion detected. Use 'Remove Left Recursion' first.");
        return;
    }

    const tokens = input.split(" ");
    let index = 0;

    // Recursive descent parser — tries each production, backtracks on failure
    function parse(symbol) {
        const node = { name: symbol, children: [] };

        if (!grammar[symbol]) {
            // Terminal: must match current token
            if (tokens[index] === symbol) { index++; return node; }
            throw "Unexpected token: " + (tokens[index] ?? "end of input");
        }

        // Non-terminal: try every production until one succeeds
        for (const prod of grammar[symbol]) {
            const savedIndex = index;
            const children   = [];
            try {
                for (const s of prod.split(" ")) {
                    if (s === "ε") continue;
                    children.push(parse(s));
                }
                node.children = children;
                return node;
            } catch (e) {
                index = savedIndex; // backtrack
            }
        }

        throw "No valid production for " + symbol;
    }

    try {
        const tree = parse(Object.keys(grammar)[0]);
        if (index !== tokens.length) throw "Input not fully consumed.";

        globalParseTree = tree;
        setResult("success", "✓", "Parsing successful!");
        document.getElementById("astBtn").style.display   = "inline-block";
        document.getElementById("parseBtn").style.display = "none";
        document.getElementById("treeLabel").textContent  = "Parse Tree";
        document.getElementById("treeSection").style.display = "block";
        drawTree(tree);

    } catch (err) {
        setResult("error", "✗", "Parse error: " + err);
        document.getElementById("astBtn").style.display      = "none";
        document.getElementById("treeSection").style.display = "none";
    }
}

// Update the result status bar
function setResult(type, icon, msg) {
    const bar = document.getElementById("resultBar");
    bar.className    = "result-bar " + type;
    bar.style.display = "flex";
    document.getElementById("resultIcon").textContent = icon;
    document.getElementById("result").textContent     = msg;
    document.getElementById("result").style.color     =
        type === "success" ? "var(--success)" : "var(--error)";
}

// Show AST and swap the toggle button
function showAST() {
    if (!globalParseTree) return;
    drawTree(buildAST(globalParseTree));
    document.getElementById("treeLabel").textContent  = "Abstract Syntax Tree";
    document.getElementById("astBtn").style.display   = "none";
    document.getElementById("parseBtn").style.display = "inline-block";
    setResult("success", "✓", "AST generated!");
}

// Show original parse tree and swap the toggle button back
function showParseTree() {
    if (!globalParseTree) return;
    drawTree(globalParseTree);
    document.getElementById("treeLabel").textContent   = "Parse Tree";
    document.getElementById("parseBtn").style.display  = "none";
    document.getElementById("astBtn").style.display    = "inline-block";
    setResult("success", "✓", "Parsing successful!");
}

// ─── AST Construction ────────────────────────────────────────────────────────

// Recursively collapse parse tree into a cleaner AST
function buildAST(node) {
    if (!node.children || node.children.length === 0) return node;

    const children = node.children.filter(c => c.name !== "ε");

    if (node.name === "E") return handleEPrime(buildAST(children[0]), children[1]);
    if (node.name === "T") return handleTPrime(buildAST(children[0]), children[1]);
    if (children.length === 1) return buildAST(children[0]);

    return { name: node.name, children: children.map(buildAST) };
}

// Collapse E' -> + T E' into operator nodes
function handleEPrime(left, node) {
    if (!node?.children?.length) return left;
    const ch = node.children.filter(c => c.name !== "ε");
    if (!ch.length) return left;
    const newNode = { name: ch[0].name, children: [left, buildAST(ch[1])] };
    return ch.length === 3 ? handleEPrime(newNode, ch[2]) : newNode;
}

// Collapse T' -> * F T' into operator nodes
function handleTPrime(left, node) {
    if (!node?.children?.length) return left;
    const ch = node.children.filter(c => c.name !== "ε");
    if (!ch.length) return left;
    const newNode = { name: ch[0].name, children: [left, buildAST(ch[1])] };
    return ch.length === 3 ? handleTPrime(newNode, ch[2]) : newNode;
}
