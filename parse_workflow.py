import json
import sys

def parse_workflow(file_path):
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
            
        nodes = data.get('nodes', [])
        connections = data.get('connections', {})
        
        print(f"Total Nodes: {len(nodes)}")
        print("-" * 50)
        
        print("Node List:")
        for node in nodes:
            print(f"- {node.get('name')} ({node.get('type')})")
            
        print("-" * 50)
        print("Connections:")
        for source_node, outgoing in connections.items():
            for connection_type, targets in outgoing.items():
                for target_list in targets:
                    for target in target_list:
                        print(f"[{source_node}] ---> [{target.get('node')}]")
                        
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    parse_workflow(r"e:\B.tech\8th Sem\Aitravelo\V10.json")
