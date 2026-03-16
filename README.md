# HealthGraph AI: Disease & Symptom Spider Web Visualization

HealthGraph AI is an interactive, force-directed graph visualization designed to uncover and explore the complex relationships between various diseases and their associated symptoms. Built with D3.js, it provides a physics-based "spider web" animation that naturally clusters related medical conditions.

## Features

- **Interactive Spider Web**: A dynamic, force-directed graph where nodes represent diseases and symptoms.
- **Node Searching**: Instantly find and focus on specific medical terms.
- **Sticky Focus (Node Locking)**: Click any node to pin it and its entire network of connections for deeper analysis.
- **Detailed Analytics**: Hover over nodes to see precise correlation percentages and top connections in a sliding side panel.
- **Premium UI**: A clean, light-themed interface with high-contrast typography and fluid animations.

## Data Source

This project utilizes the **Symptom-Disease Prediction Dataset (SDPD)**.

- **Dataset URL**: [Mendeley Data - Symptom-Disease Prediction Dataset](https://data.mendeley.com/datasets/dv5z3v2xyd/1)
- **Description**: The SDPD is a comprehensive collection of structured data linking symptoms to various diseases, meticulously curated to facilitate research in predictive healthcare analytics. Inspired by methodology from institutions like the CDC, it encompasses a diverse range of symptoms sourced from reputable medical literature and clinical observations.
- **License**: CC BY 4.0
- **Institutions**: CDC Development Solutions

## Installation & Usage

### 1. Requirements
- Python 3.x (for processing data and serving the web app)
- Pandas and Scikit-learn (only needed if you want to re-run the data processing)

### 2. Prepare Data (Optional)
The project comes with pre-computed graph data. To re-process from the raw CSV:
```bash
python3 prepare_data.py
```

### 3. Run the Visualization
Due to browser security (CORS), the project must be served from a local server:
```bash
python3 serve.py
```
This will automatically open the visualization at `http://localhost:8000`.

## License
This visualization tool is provided as-is for educational and research purposes. Please refer to the [Data Source](#data-source) section for dataset licensing details.
