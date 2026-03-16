const svg = d3.select("#network-graph");
let width = window.innerWidth - 400; // Sidebar width
let height = window.innerHeight - 130; // Header + Footer

let currentData = null;
let simulation = null;
let zoom = null;
let link, node, labels;
let lockedNode = null;

// Color scales
const colors = {
    disease: "#ef4444",
    symptom: "#10b981"
};

async function init() {
    try {
        const data = await d3.json("graph_data.json");
        currentData = data;
        
        // Update stats
        document.getElementById("stat-nodes").textContent = data.nodes.length;
        document.getElementById("stat-links").textContent = data.links.length;
        
        renderGraph(data);
        setupControls();
    } catch (error) {
        console.error("Error loading graph data:", error);
    }
}

function renderGraph(data) {
    svg.selectAll("*").remove();
    
    const g = svg.append("g").attr("class", "container");

    // Zoom behavior
    zoom = d3.zoom()
        .scaleExtent([0.05, 5])
        .on("zoom", (event) => {
            g.attr("transform", event.transform);
        });

    svg.call(zoom);

    simulation = d3.forceSimulation(data.nodes)
        .force("link", d3.forceLink(data.links).id(d => d.id).distance(150))
        .force("charge", d3.forceManyBody().strength(-400))
        .force("center", d3.forceCenter(width / 2, height / 2))
        .force("collision", d3.forceCollide().radius(d => d.radius + 15));

    link = g.append("g")
        .attr("class", "links")
        .selectAll("line")
        .data(data.links)
        .join("line")
        .attr("class", "link")
        .attr("stroke", d => d.type === 'disease-symptom' ? '#cbd5e1' : (d.type === 'symptom-symptom' ? '#10b981' : '#ef4444'))
        .attr("stroke-width", d => Math.sqrt(d.value) * 4);

    node = g.append("g")
        .attr("class", "nodes")
        .selectAll("circle")
        .data(data.nodes)
        .join("circle")
        .attr("class", "node")
        .attr("id", d => `node-${d.id.replace(/\s+/g, '-')}`)
        .attr("r", d => d.radius + 5) // Slightly larger circles
        .attr("fill", d => colors[d.group])
        .attr("stroke", "white")
        .attr("stroke-width", 2)
        .call(drag(simulation));

    labels = g.append("g")
        .attr("class", "labels")
        .selectAll("text")
        .data(data.nodes)
        .join("text")
        .attr("class", "node-label")
        .text(d => d.id)
        .attr("dx", d => d.radius + 10)
        .attr("dy", 5);

    node.on("mouseover", handleMouseOver)
        .on("mouseout", handleMouseOut)
        .on("click", handleClick);

    simulation.on("tick", () => {
        link
            .attr("x1", d => d.source.x)
            .attr("y1", d => d.source.y)
            .attr("x2", d => d.target.x)
            .attr("y2", d => d.target.y);

        node
            .attr("cx", d => d.x)
            .attr("cy", d => d.y);
            
        labels
            .attr("x", d => d.x)
            .attr("y", d => d.y);
    });
}

function handleMouseOver(event, d) {
    if (lockedNode) return; // Don't highlight on hover if a node is locked
    highlightNetwork(d);
}

function highlightNetwork(d) {
    const connectedNodes = new Set();
    connectedNodes.add(d.id);
    
    link.classed("active", l => {
        const isConnected = l.source.id === d.id || l.target.id === d.id;
        if (isConnected) {
            connectedNodes.add(l.source.id);
            connectedNodes.add(l.target.id);
        }
        return isConnected;
    });

    node.style("opacity", n => connectedNodes.has(n.id) ? 1 : 0.1);
    labels.classed("visible", n => connectedNodes.has(n.id));
    labels.classed("important", n => n.id === d.id);

    // Update Side Panel
    updateSidePanel(d);
}

function updateSidePanel(d) {
    const panel = document.getElementById("node-info");
    panel.querySelector(".placeholder").classList.add("hidden");
    panel.querySelector(".details").classList.remove("hidden");
    
    document.getElementById("info-name").textContent = d.id;
    document.getElementById("info-group").textContent = `Group: ${d.group}`;
    
    const connList = document.getElementById("info-connections");
    connList.innerHTML = "";
    
    // Find top connections
    const connections = currentData.links
        .filter(l => l.source.id === d.id || l.target.id === d.id)
        .map(l => {
            const other = l.source.id === d.id ? l.target.id : l.source.id;
            return { name: other, value: l.value };
        })
        .sort((a,b) => b.value - a.value)
        .slice(0, 8);
        
    connections.forEach(c => {
        const li = document.createElement("li");
        li.innerHTML = `<span>${c.name}</span> <span>${(c.value * 100).toFixed(0)}%</span>`;
        connList.appendChild(li);
    });
}

function handleMouseOut() {
    if (lockedNode) return;
    resetNetworkHighlight();
}

function resetNetworkHighlight() {
    link.classed("active", false);
    node.style("opacity", 1);
    labels.classed("visible", false);
    labels.classed("important", false);
    
    const panel = document.getElementById("node-info");
    panel.querySelector(".placeholder").classList.remove("hidden");
    panel.querySelector(".details").classList.add("hidden");
}

function handleClick(event, d) {
    if (lockedNode === d.id) {
        // Unlock
        lockedNode = null;
        node.classed("locked", false);
        resetNetworkHighlight();
    } else {
        // Lock this node
        lockedNode = d.id;
        node.classed("locked", n => n.id === d.id);
        highlightNetwork(d);
        
        // Focus zoom on node
        const k = 1.5;
        const x = width / 2 - d.x * k;
        const y = height / 2 - d.y * k;
        svg.transition().duration(750).call(zoom.transform, d3.zoomIdentity.translate(x, y).scale(k));
    }
}

function drag(simulation) {
    function dragstarted(event) {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        event.subject.fx = event.subject.x;
        event.subject.fy = event.subject.y;
    }
    
    function dragged(event) {
        event.subject.fx = event.x;
        event.subject.fy = event.y;
    }
    
    function dragended(event) {
        if (!event.active) simulation.alphaTarget(0);
        event.subject.fx = null;
        event.subject.fy = null;
    }
    
    return d3.drag()
        .on("start", dragstarted)
        .on("drag", dragged)
        .on("end", dragended);
}

function setupControls() {
    const toggleSymp = document.getElementById("toggle-symptoms");
    const toggleDis = document.getElementById("toggle-diseases");
    const resetZoomBtn = document.getElementById("reset-zoom");
    const searchInput = document.getElementById("search-input");
    
    const filter = () => {
        const showSymp = toggleSymp.classList.contains("active");
        const showDis = toggleDis.classList.contains("active");
        
        const filteredNodes = currentData.nodes.filter(n => 
            (n.group === 'symptom' && showSymp) || (n.group === 'disease' && showDis)
        );
        
        const nodeIds = new Set(filteredNodes.map(n => n.id));
        const filteredLinks = currentData.links.filter(l => 
            nodeIds.has(l.source.id) && nodeIds.has(l.target.id)
        );
        
        renderGraph({ nodes: filteredNodes, links: filteredLinks });
    };

    toggleSymp.addEventListener("click", () => {
        toggleSymp.classList.toggle("active");
        filter();
    });
    
    toggleDis.addEventListener("click", () => {
        toggleDis.classList.toggle("active");
        filter();
    });

    resetZoomBtn.addEventListener("click", () => {
        svg.transition().duration(750).call(zoom.transform, d3.zoomIdentity);
        lockedNode = null;
        node.classed("locked", false);
        resetNetworkHighlight();
    });

    searchInput.addEventListener("input", (e) => {
        const term = e.target.value.toLowerCase();
        if (!term) {
            resetNetworkHighlight();
            return;
        }

        const match = currentData.nodes.find(n => n.id.toLowerCase().includes(term));
        if (match) {
            highlightNetwork(match);
        }
    });

    searchInput.addEventListener("keypress", (e) => {
        if (e.key === 'Enter') {
            const term = e.target.value.toLowerCase();
            const match = simulation.nodes().find(n => n.id.toLowerCase().includes(term));
            if (match) {
                handleClick(null, match);
            }
        }
    });
}

const handleResize = () => {
    width = window.innerWidth - 400;
    height = window.innerHeight - 130;
    if (simulation) {
        simulation.force("center", d3.forceCenter(width / 2, height / 2));
        simulation.alpha(0.3).restart();
    }
};

window.addEventListener("resize", handleResize);

init();
