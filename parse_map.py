import xml.etree.ElementTree as ET
import re

tree = ET.parse("map.svg")
ns = {"svg": "http://www.w3.org/2000/svg"}

for path in tree.getroot().findall(".//svg:path", ns):
    pid = path.attrib.get("id", "").lower()
    if pid in ["usa", "china", "italy", "japan"]:
        # simple heuristic: find all numbers, take pairs, get min/max
        d = path.attrib.get("d", "")
        # replace commands with spaces
        d = re.sub(r'[a-zA-Z]', ' ', d)
        nums = [float(x) for x in d.split() if x.strip()]
        
        # This mapping is naive because it doesn't account for relative coordinates 
        # properly, but let's just get the first absolute M command to see where it starts
        pass
        
