import pandas as pd
import numpy as np
import json
from sklearn.metrics.pairwise import cosine_similarity

def main():
    input_file = 'data/symbipredict_2022.csv'
    print(f"Loading data from {input_file}...")
    df = pd.read_csv(input_file)
    
    # Identify symptom columns and disease (prognosis) column
    symptom_cols = [col for col in df.columns if col != 'prognosis']
    
    # 1. Symptom Correlation Matrix
    print("Calculating Symptom Correlation Matrix...")
    symptom_corr = df[symptom_cols].corr(method='pearson')
    symptom_corr.to_csv('symptom_correlation_matrix.csv')
    
    # 2. Disease Profiles and Cosine Similarity
    print("Calculating Disease Correlation Matrix (Cosine Similarity)...")
    # Group by prognosis to get the mean occurrence of each symptom per disease
    disease_profiles = df.groupby('prognosis')[symptom_cols].mean()
    
    disease_similarity = cosine_similarity(disease_profiles)
    disease_similarity_df = pd.DataFrame(
        disease_similarity, 
        index=disease_profiles.index, 
        columns=disease_profiles.index
    )
    disease_similarity_df.to_csv('disease_correlation_matrix.csv')
    
    # 3. Generating Graph Data for D3.js
    print("Generating Graph Data (Nodes and Links)...")
    nodes = []
    links = []
    
    # Add Disease Nodes
    for disease in disease_profiles.index:
        nodes.append({
            "id": disease,
            "group": "disease",
            "radius": 15
        })
        
    # Add Symptom Nodes
    for symptom in symptom_cols:
        # Calculate prevalence of symptom across all data to size it
        prevalence = df[symptom].mean()
        # Only add symptom if it occurs sometimes
        if prevalence > 0:
            nodes.append({
                "id": symptom,
                "group": "symptom",
                "radius": 5 + prevalence * 10
            })
            
    # Add Links: Disease -> Symptom
    print("Adding Disease-Symptom Links...")
    disease_symptom_threshold = 0.2 # If symptom occurs in >20% of disease cases
    for disease in disease_profiles.index:
        for symptom in symptom_cols:
            prob = disease_profiles.loc[disease, symptom]
            if prob > disease_symptom_threshold:
                links.append({
                    "source": disease,
                    "target": symptom,
                    "value": prob,
                    "type": "disease-symptom"
                })
                
    # Add Links: Symptom -> Symptom
    print("Adding Symptom-Symptom Links...")
    symp_corr_threshold = 0.4 # Pearson > 0.4
    for i in range(len(symptom_cols)):
        for j in range(i + 1, len(symptom_cols)):
            symp1 = symptom_cols[i]
            symp2 = symptom_cols[j]
            corr = float(symptom_corr.loc[symp1, symp2])
            if not np.isnan(corr) and corr > symp_corr_threshold:
                links.append({
                    "source": symp1,
                    "target": symp2,
                    "value": corr,
                    "type": "symptom-symptom"
                })
                
    # Add Links: Disease -> Disease
    print("Adding Disease-Disease Links...")
    dis_sim_threshold = 0.5 # Cosine Similarity > 0.5
    diseases = list(disease_profiles.index)
    for i in range(len(diseases)):
        for j in range(i + 1, len(diseases)):
            dis1 = diseases[i]
            dis2 = diseases[j]
            sim = float(disease_similarity_df.loc[dis1, dis2])
            if sim > dis_sim_threshold:
                links.append({
                    "source": dis1,
                    "target": dis2,
                    "value": sim,
                    "type": "disease-disease"
                })
                
    graph_data = {
        "nodes": nodes,
        "links": links
    }
    
    with open('graph_data.json', 'w') as f:
        json.dump(graph_data, f, indent=4)
        
    print("Successfully completed data preparation in spiderweb/")

if __name__ == "__main__":
    main()
