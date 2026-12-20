"""Read current kit fields; national pages also contain historical kit examples."""
import re

def kit_fields(text, national=False):
    if national:
        text = re.sub(r'<!--.*?-->', '', text, flags=re.S)
        start = re.search(r'{{\s*Infobox\s+national\s+football\s+team\b', text, re.I)
        if not start:
            raise ValueError('National team infobox missing')
        depth, cursor = 0, start.start()
        while cursor < len(text)-1:
            token = text[cursor:cursor+2]
            if token == '{{':
                depth += 1
                cursor += 2
            elif token == '}}':
                depth -= 1
                cursor += 2
                if depth == 0:
                    text = text[start.start():cursor]
                    break
            else:
                cursor += 1
        else:
            raise ValueError('Unclosed national team infobox')
    return dict(re.findall(r'^\|[ \t]*([a-zA-Z_]+[123])[ \t]*=[ \t]*([^\n]*)', text, re.M))
