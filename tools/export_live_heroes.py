"""Build the homepage portrait catalogue from the existing ladder assets."""

import json
from pathlib import Path
import re
import unicodedata


TOOLS = Path(__file__).resolve().parent
DOCS = TOOLS.parent / 'docs'


def portrait_table(source, name):
    match = re.search(rf'^const {name}=({{.*?^}})\s*;', source, re.MULTILINE | re.DOTALL)
    if not match:
        raise ValueError(f'Could not find {name} in ladder.js')
    mapping = re.sub(r'(?m)^(\s*)(\w+)\s*:', r'\1"\2":', match[1])
    return json.loads(re.sub(r',\s*}', '}', mapping))


def hero_key(name):
    return ' '.join(unicodedata.normalize('NFKC', name).replace('’', "'").lower().split())


def main():
    names = json.loads((TOOLS / 'hero_names.json').read_text(encoding='utf-8-sig'))
    source = (DOCS / 'ladder.js').read_text(encoding='utf-8')
    portraits = portrait_table(source, 'HERO_PORTRAITS')
    lod_portraits = portrait_table(source, 'LOD_HERO_PORTRAITS')
    result = {}
    for profile, heroes in names.items():
        result[profile] = {}
        for code, name in heroes.items():
            path = portraits.get(hero_key(name))
            if profile == 'lod' and code in lod_portraits:
                name, path = lod_portraits[code]
            if path and not (DOCS / path).is_file():
                raise ValueError(f'Missing portrait asset {path}')
            result[profile][code] = [name, path]

    output = DOCS / 'data' / 'live-heroes.json'
    output.write_text(json.dumps(result, ensure_ascii=False, separators=(',', ':'), sort_keys=True) + '\n',
                      encoding='utf-8')


if __name__ == '__main__':
    main()
