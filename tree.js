let svgZoom = null;
let zoomBehavior = null;

function drawTree(treeData) {
    const container = document.getElementById("tree");
    container.innerHTML = "";

    const width  = container.clientWidth  || 900;
    const height = Math.max(400, container.clientHeight || 400);

    const svg = d3.select("#tree")
        .append("svg")
        .attr("width", "100%")
        .attr("height", height);

    // Zoom group
    const g = svg.append("g").attr("class", "zoom-group");

    svgZoom = svg;

    zoomBehavior = d3.zoom()
        .scaleExtent([0.2, 3])
        .on("zoom", (event) => {
            g.attr("transform", event.transform);
        });

    svg.call(zoomBehavior);

    const root = d3.hierarchy(treeData);
    const nodeCount = root.descendants().length;
    const treeWidth  = Math.max(width - 80, nodeCount * 60);
    const treeHeight = Math.max(300, root.height * 90);

    const treeLayout = d3.tree().size([treeWidth, treeHeight]);
    treeLayout(root);

    // Center initially
    const initialScale = Math.min(1, (width - 60) / treeWidth);
    const initialX = (width - treeWidth * initialScale) / 2 + 20;
    svg.call(zoomBehavior.transform,
        d3.zoomIdentity.translate(initialX, 40).scale(initialScale));

    // Curved links
    g.selectAll(".link")
        .data(root.links())
        .enter()
        .append("path")
        .attr("class", "link")
        .attr("d", d3.linkVertical()
            .x(d => d.x)
            .y(d => d.y)
        )
        .attr("stroke", "rgba(93,156,245,0.25)")
        .attr("stroke-width", 1.5)
        .attr("fill", "none");

    // Determine node type colors
    const isTerminal = d => !d.children || d.children.length === 0;
    const isOperator = d => ["+", "-", "*", "/"].includes(d.data.name);

    const nodeColor = d => {
        if (isTerminal(d)) return "#34d399";      // green — terminals
        if (isOperator(d)) return "#f59e0b";      // amber — operators
        return "#5d9cf5";                          // blue  — non-terminals
    };

    const nodeStroke = d => {
        if (isTerminal(d)) return "#059669";
        if (isOperator(d)) return "#d97706";
        return "#3b82f6";
    };

    // Node groups
    const node = g.selectAll(".node")
        .data(root.descendants())
        .enter()
        .append("g")
        .attr("class", "node")
        .attr("transform", d => `translate(${d.x},${d.y})`);

    // Circle
    node.append("circle")
        .attr("r", 18)
        .attr("fill", d => nodeColor(d))
        .attr("stroke", d => nodeStroke(d))
        .attr("stroke-width", 2)
        .style("filter", "drop-shadow(0 2px 6px rgba(0,0,0,0.4))");

    // Label
    node.append("text")
        .attr("text-anchor", "middle")
        .attr("dominant-baseline", "central")
        .attr("fill", "#0d0f14")
        .attr("font-family", "'JetBrains Mono', monospace")
        .attr("font-size", d => d.data.name.length > 2 ? "9px" : "11px")
        .attr("font-weight", "700")
        .text(d => d.data.name);

    // Tooltip on hover
    node.append("title").text(d => d.data.name);
}

function zoomIn() {
    if (svgZoom && zoomBehavior)
        svgZoom.transition().duration(250).call(zoomBehavior.scaleBy, 1.3);
}

function zoomOut() {
    if (svgZoom && zoomBehavior)
        svgZoom.transition().duration(250).call(zoomBehavior.scaleBy, 0.75);
}

function resetZoom() {
    if (svgZoom && zoomBehavior) {
        const width = document.getElementById("tree").clientWidth || 900;
        svgZoom.transition().duration(300)
            .call(zoomBehavior.transform, d3.zoomIdentity.translate(width / 2, 40).scale(0.8));
    }
}
