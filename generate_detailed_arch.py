import json
import sys
import os

def generate_markdown(file_path, output_path):
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
            
        nodes = data.get('nodes', [])
        connections = data.get('connections', {})
        
        md = []
        md.append("# OrchTravelAI V10 Detailed Architecture\n")
        md.append("This document provides an exhaustive technical specification of the `V10.json` workflow, including all nodes, their configurations, parameters, and precise connection mappings.\n")
        
        # 1. Connections Matrix
        md.append("## 1. Connection Mappings\n")
        md.append("The workflow relies on specific port mappings between nodes. Below is the comprehensive connection matrix:\n")
        
        md.append("| Source Node | Output Type/Index | Target Node | Input Type/Index |")
        md.append("|---|---|---|---|")
        
        for source_node, outgoing in connections.items():
            for connection_type, targets in outgoing.items():
                for output_index, target_list in enumerate(targets):
                    if not target_list:
                        continue
                    for target in target_list:
                        target_name = target.get('node')
                        target_type = target.get('type')
                        target_index = target.get('index')
                        md.append(f"| **{source_node}** | {connection_type} [{output_index}] | **{target_name}** | {target_type} [{target_index}] |")
                        
        md.append("\n")
        
        # 2. Node Details
        md.append("## 2. Node Specifications\n")
        
        for node in nodes:
            name = node.get('name', 'Unknown')
            type_name = node.get('type', 'Unknown')
            version = node.get('typeVersion', 1)
            uid = node.get('id', '')
            disabled = node.get('disabled', False)
            notes = node.get('notes', '')
            
            md.append(f"### {name}")
            md.append(f"- **Type:** `{type_name}` (v{version})")
            md.append(f"- **ID:** `{uid}`")
            if disabled:
                md.append("- **Status:** `Disabled`")
            if notes:
                md.append(f"- **Notes:** {notes}")
                
            parameters = node.get('parameters', {})
            if parameters:
                md.append("\n**Key Parameters:**")
                for k, v in parameters.items():
                    # Format value safely
                    if isinstance(v, dict) or isinstance(v, list):
                        v_str = json.dumps(v, separators=(',', ':'))
                        if len(v_str) > 200:
                            v_str = v_str[:197] + "..."
                        md.append(f"- **{k}**: `{v_str}`")
                    else:
                        v_str = str(v).replace('\n', ' ')
                        if len(v_str) > 200:
                            v_str = v_str[:197] + "..."
                        md.append(f"- **{k}**: `{v_str}`")
            
            credentials = node.get('credentials', {})
            if credentials:
                md.append("\n**Credentials:**")
                for k, v in credentials.items():
                    md.append(f"- **{k}**: `{v.get('id', v)}`")
                    
            webhook_id = node.get('webhookId')
            if webhook_id:
                md.append(f"\n**Webhook ID:** `{webhook_id}`")
                
            md.append("\n---\n")

        with open(output_path, 'w', encoding='utf-8') as f:
            f.write("\n".join(md))
            
        print(f"Successfully wrote detailed architecture to {output_path}")
        
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    input_file = r"e:\B.tech\8th Sem\Aitravelo\V10.json"
    output_file = r"e:\B.tech\8th Sem\Aitravelo\architectureV10.md"
    generate_markdown(input_file, output_file)
