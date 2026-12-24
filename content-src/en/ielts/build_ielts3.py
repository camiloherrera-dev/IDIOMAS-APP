#!/usr/bin/env python3
"""Genera el examen 2 del simulacro IELTS (JSON del curso y gráfico de Writing). Audio aparte: audio_ielts.py MODELOS --exam e3"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import e3_listening as L, e3_reading as R
from build_ielts import fill, mc, match, tfng, pool, transcript, INSTR_FORM, INSTR_NOTES

ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT_JSON = os.path.join(ROOT, 'src/languages/en/content/ielts/e3.json')
OUT_IMG = os.path.join(ROOT, 'public/ielts/e3')

def table_svg():
    rows = [('Country', '2010', '2020'), ('Norland', '62', '91'), ('Valmora', '48', '84'), ('Estria', '71', '88'), ('Tamarind', '19', '57')]
    s = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 330" role="img" aria-label="Table: percentage of households with internet access in four countries in 2010 and 2020">',
         '<rect width="600" height="330" fill="#fff"/>',
         '<text x="300" y="30" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="bold">Households with internet access (%)</text>']
    for r, row in enumerate(rows):
        y = 52 + r * 52
        s.append(f'<rect x="60" y="{y}" width="480" height="48" fill="{"#e8eef7" if r == 0 else ("#f7f7f7" if r % 2 else "#fff")}" stroke="#ccc"/>')
        for c, v in enumerate(row):
            x = [80, 330, 460][c]
            s.append(f'<text x="{x}" y="{y + 30}" font-family="sans-serif" font-size="16" font-weight="{"bold" if r == 0 else "normal"}">{v}</text>')
    s.append('</svg>')
    return '\n'.join(s)

def plan_svg():
    boxes = {'A': (120, 112, 90, 52), 'B': (170, 336, 100, 50), 'C': (330, 336, 100, 50), 'D': (36, 196, 70, 52),
             'E': (170, 262, 100, 50), 'F': (330, 262, 100, 50), 'G': (484, 196, 70, 52), 'H': (252, 12, 96, 36)}
    s = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 440" role="img" aria-label="Plan of Brookfield University campus">',
         '<rect width="600" height="440" fill="#f4f1e6"/>',
         '<ellipse cx="300" cy="108" rx="70" ry="44" fill="#bcd9ea" stroke="#6ea4c4"/><text x="300" y="113" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#35708f">Lake</text>',
         '<rect x="292" y="152" width="16" height="256" fill="#d9c9a3"/><rect x="60" y="212" width="480" height="16" fill="#d9c9a3"/>',
         '<circle cx="300" cy="220" r="20" fill="#bcd9ea" stroke="#6ea4c4"/><text x="300" y="258" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#35708f">Fountain</text>',
         '<text x="318" y="400" font-family="sans-serif" font-size="12" fill="#6b5a2e">Main avenue</text>',
         '<polygon points="300,434 288,416 312,416" fill="#c0392b"/><text x="324" y="432" font-family="sans-serif" font-size="14" font-weight="bold" fill="#c0392b">MAIN GATE</text>']
    for k, (x, y, w, h) in boxes.items():
        s.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="6" fill="#fff" stroke="#555" stroke-width="2"/>')
        s.append(f'<text x="{x + w / 2}" y="{y + h / 2 + 8}" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="bold" fill="#222">{k}</text>')
    s.append('</svg>')
    return '\n'.join(s)

def build():
    paras = lambda ps: [{'text': t} for t in ps]
    listening = [
     {'part': 1, 'title': 'Booking a group visit', 'audio': 'e3-l1.mp3', 'accents': ['uk'], 'transcript': transcript(L.P1_TURNS, L.NAMES),
      'sets': [{'id': 'l1a', 'title': 'Form completion', 'instructions': INSTR_FORM, 'body': L.P1_BODY, 'questions': [fill(n, a, mw, ev) for n, a, mw, ev in L.P1_Q]}]},
     {'part': 2, 'title': 'A campus tour', 'audio': 'e3-l2.mp3', 'accents': ['us'], 'transcript': transcript(L.P2_TURNS, L.NAMES),
      'sets': [{'id': 'l2a', 'title': 'Plan labelling', 'instructions': "Label the plan below. Write the correct letter, A–H, next to Questions 11–15.", 'image': 'ielts/e3/plan.svg',
                'imageAlt': 'Plan of a university campus: the main gate at the bottom, a main avenue running north to a lake, a square with a fountain halfway along with paths west and east. Eight buildings are marked A to H.',
                'pool': pool(L.P2_POOL), 'poolTitle': 'Buildings', 'questions': [match(n, i, a, e) for n, i, a, e in L.P2_MATCH]},
               {'id': 'l2b', 'title': 'Multiple choice', 'instructions': "Choose the correct letter, A, B or C.", 'questions': [mc(n, st, o, a, e, w) for n, st, o, a, e, w in L.P2_MC]}]},
     {'part': 3, 'title': 'A tutorial about a dissertation', 'audio': 'e3-l3.mp3', 'accents': ['uk', 'us'], 'transcript': transcript(L.P3_TURNS, L.NAMES),
      'sets': [{'id': 'l3a', 'title': 'Multiple choice', 'instructions': "Choose the correct letter, A, B or C.", 'questions': [mc(n, st, o, a, e, w) for n, st, o, a, e, w in L.P3_MC]},
               {'id': 'l3b', 'title': 'Note completion', 'instructions': INSTR_NOTES, 'body': L.P3_BODY, 'questions': [fill(n, a, mw, ev) for n, a, mw, ev in L.P3_Q]}]},
     {'part': 4, 'title': 'A lecture on microplastics', 'audio': 'e3-l4.mp3', 'accents': ['uk'], 'transcript': transcript(L.P4_TURNS, L.NAMES),
      'sets': [{'id': 'l4a', 'title': 'Note completion', 'instructions': INSTR_NOTES, 'body': L.P4_BODY, 'questions': [fill(n, a, mw, ev) for n, a, mw, ev in L.P4_Q]}]},
    ]
    reading = [
     {'part': 1, 'passage': {'title': R.R1_TITLE, 'paragraphs': [{'label': l, 'text': t} for l, t in R.R1]},
      'sets': [{'id': 'r1a', 'title': 'Matching headings', 'instructions': "Reading Passage 1 has six paragraphs, A–F. Choose the correct heading for each paragraph from the list of headings below. Write the correct letter, A–H, next to Questions 1–6.",
                'pool': pool(R.R1_POOL_HEAD), 'poolTitle': 'List of headings', 'questions': [match(n, i, a, e) for n, i, a, e in R.R1_HEAD]},
               {'id': 'r1b', 'title': 'True/False/Not Given', 'instructions': "Do the following statements agree with the information given in Reading Passage 1? Write TRUE if the statement agrees with the information, FALSE if it contradicts the information, or NOT GIVEN if there is no information on this.",
                'questions': [tfng(n, st, a, e, 'tf') for n, st, a, e in R.R1_TFNG]}]},
     {'part': 2, 'passage': {'title': R.R2_TITLE, 'paragraphs': paras(R.R2)},
      'sets': [{'id': 'r2a', 'title': 'Summary with word bank', 'instructions': "Complete each sentence with the correct word from the box. Write the correct letter, A–I, next to Questions 14–19.",
                'pool': pool(R.R2_POOL_WORD), 'poolTitle': 'Words', 'questions': [match(n, i, a, e) for n, i, a, e in R.R2_BANK]},
               {'id': 'r2b', 'title': 'Multiple choice', 'instructions': "Choose the correct letter, A, B or C.", 'questions': [mc(n, st, o, a, e, w) for n, st, o, a, e, w in R.R2_MC]},
               {'id': 'r2c', 'title': 'Short answers', 'instructions': "Answer the questions below. Choose NO MORE THAN TWO WORDS AND/OR A NUMBER from the passage for each answer.", 'body': R.R2_BODY,
                'questions': [fill(n, a, mw, e) for n, a, mw, e in R.R2_FILL]}]},
     {'part': 3, 'passage': {'title': R.R3_TITLE, 'paragraphs': paras(R.R3)},
      'sets': [{'id': 'r3a', 'title': 'Yes/No/Not Given', 'instructions': "Do the following statements agree with the views of the writer in Reading Passage 3? Write YES if the statement agrees with the views of the writer, NO if it contradicts the views of the writer, or NOT GIVEN if it is impossible to say what the writer thinks about this.",
                'questions': [tfng(n, st, a, e, 'yn') for n, st, a, e in R.R3_YN]},
               {'id': 'r3b', 'title': 'Multiple choice', 'instructions': "Choose the correct letter, A, B or C.", 'questions': [mc(n, st, o, a, e, w) for n, st, o, a, e, w in R.R3_MC]},
               {'id': 'r3c', 'title': 'Note completion', 'instructions': "Complete the notes below. Choose NO MORE THAN TWO WORDS AND/OR A NUMBER from the passage for each answer.", 'body': R.R3_BODY,
                'questions': [fill(n, a, mw, e) for n, a, mw, e in R.R3_FILL]}]},
    ]
    exam = {'id': 'e3', 'title': 'Simulacro 3 · Listening y Academic Reading',
            'note': 'Textos, audios y datos inventados para este simulacro: las personas, instituciones y cifras no son reales.',
            'listening': listening, 'reading': reading,
            'writing': {'task1': {'prompt': R.W1, 'image': 'ielts/e3/task1.svg', 'imageAlt': 'Table of the percentage of households with internet access in 2010 and 2020: Norland 62 and 91, Valmora 48 and 84, Estria 71 and 88, Tamarind 19 and 57'},
                        'task2': {'prompt': R.W2}},
            'speaking': {'part1': R.S1, 'part2': {'topic': R.S2[0], 'points': R.S2[1], 'closing': R.S2[2]}, 'part3': R.S3}}
    TARGET = {18: 2, 22: 2, 23: 2, 17: 2, 21: 2, 23.5: 0, 36: 2, 35: 2, 20: 0}
    seen = set()
    for part in exam['listening'] + exam['reading']:
        for st in part['sets']:
            for q in st['questions']:
                key = ('L' if part in exam['listening'] else 'R', q['n'])
                if q['kind'] == 'mc' and key in [('L', 18), ('L', 22), ('L', 23), ('R', 21), ('R', 23), ('R', 36), ('R', 35)]:
                    t = 2; a = q['answer']
                    if a != t:
                        q['options'][a], q['options'][t] = q['options'][t], q['options'][a]; q['answer'] = t
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True); os.makedirs(OUT_IMG, exist_ok=True)
    json.dump(exam, open(OUT_JSON, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    open(os.path.join(OUT_IMG, 'task1.svg'), 'w').write(table_svg()); open(os.path.join(OUT_IMG, 'plan.svg'), 'w').write(plan_svg())
    print('ok', OUT_JSON)

if __name__ == '__main__': build()
