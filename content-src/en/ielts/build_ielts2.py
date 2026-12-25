#!/usr/bin/env python3
"""Genera el examen 2 del simulacro IELTS (JSON del curso y gráfico de Writing). Audio aparte: audio_ielts.py MODELOS --exam e2"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import e2_listening as L, e2_reading as R
from build_ielts import fill, mc, match, tfng, pool, transcript, INSTR_FORM, INSTR_NOTES

ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT_JSON = os.path.join(ROOT, 'src/languages/en/content/ielts/e2.json')
OUT_IMG = os.path.join(ROOT, 'public/ielts/e2')

def graph_svg():
    years = [2000, 2005, 2010, 2015, 2020]
    data = {'City Museum': ('#3b6ea8', [310, 340, 380, 360, 220]), 'Science Centre': ('#d9822b', [120, 210, 330, 420, 390]), 'Art Gallery': ('#5a9a5a', [260, 250, 240, 230, 235])}
    X0, X1, Y0, Y1, top = 70, 560, 320, 60, 450
    sx = lambda i: X0 + i * (X1 - X0) / 4
    sy = lambda v: Y0 - v * (Y0 - Y1) / top
    s = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 400" role="img" aria-label="Line graph: thousands of visitors to three museums in Marlow, 2000 to 2020">',
         '<rect width="620" height="400" fill="#fff"/>',
         '<text x="310" y="26" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="bold">Visitors to three museums in Marlow (thousands)</text>']
    for v in range(0, 451, 150):
        y = sy(v)
        s.append(f'<line x1="{X0}" y1="{y}" x2="{X1}" y2="{y}" stroke="#ddd"/><text x="{X0 - 8}" y="{y + 4}" text-anchor="end" font-family="sans-serif" font-size="12">{v}</text>')
    for i, yr in enumerate(years):
        s.append(f'<text x="{sx(i)}" y="342" text-anchor="middle" font-family="sans-serif" font-size="13">{yr}</text>')
    for k, (name, (col, vals)) in enumerate(data.items()):
        pts = ' '.join(f'{sx(i)},{sy(v)}' for i, v in enumerate(vals))
        s.append(f'<polyline points="{pts}" fill="none" stroke="{col}" stroke-width="3"/>')
        for i, v in enumerate(vals): s.append(f'<circle cx="{sx(i)}" cy="{sy(v)}" r="4" fill="{col}"/>')
        s.append(f'<rect x="{90 + k * 160}" y="364" width="14" height="14" fill="{col}"/><text x="{110 + k * 160}" y="376" font-family="sans-serif" font-size="13">{name}</text>')
    s.append('</svg>')
    return '\n'.join(s)

def build():
    paras = lambda ps: [{'text': t} for t in ps]
    listening = [
     {'part': 1, 'title': 'Hiring bicycles', 'audio': 'e2-l1.mp3', 'accents': ['us'], 'transcript': transcript(L.P1_TURNS, L.NAMES),
      'sets': [{'id': 'l1a', 'title': 'Form completion', 'instructions': INSTR_FORM, 'body': L.P1_BODY, 'questions': [fill(n, a, mw, ev) for n, a, mw, ev in L.P1_Q]}]},
     {'part': 2, 'title': 'A talk at a leisure centre', 'audio': 'e2-l2.mp3', 'accents': ['uk'], 'transcript': transcript(L.P2_TURNS, L.NAMES),
      'sets': [{'id': 'l2a', 'title': 'Multiple choice', 'instructions': "Choose the correct letter, A, B or C.", 'questions': [mc(n, st, o, a, e, w) for n, st, o, a, e, w in L.P2_MC]},
               {'id': 'l2b', 'title': 'Matching', 'instructions': "On which day is each class held? Choose FIVE answers from the box and write the correct letter, A–F, next to Questions 16–20.",
                'pool': pool(L.P2_POOL), 'poolTitle': 'Days', 'questions': [match(n, i, a, e) for n, i, a, e in L.P2_MATCH]}]},
     {'part': 3, 'title': 'Planning a presentation', 'audio': 'e2-l3.mp3', 'accents': ['uk', 'us'], 'transcript': transcript(L.P3_TURNS, L.NAMES),
      'sets': [{'id': 'l3a', 'title': 'Multiple choice', 'instructions': "Choose the correct letter, A, B or C.", 'questions': [mc(n, st, o, a, e, w) for n, st, o, a, e, w in L.P3_MC]},
               {'id': 'l3b', 'title': 'Matching', 'instructions': "Who will present each part of the talk? Choose the correct letter, A, B or C, next to Questions 26–30. You may use any letter more than once.",
                'pool': pool(L.P3_POOL), 'poolTitle': 'Speakers', 'questions': [match(n, i, a, e) for n, i, a, e in L.P3_MATCH]}]},
     {'part': 4, 'title': 'A lecture on green roofs', 'audio': 'e2-l4.mp3', 'accents': ['us'], 'transcript': transcript(L.P4_TURNS, L.NAMES),
      'sets': [{'id': 'l4a', 'title': 'Note completion', 'instructions': INSTR_NOTES.replace('TWO WORDS AND/OR A NUMBER', 'TWO WORDS AND/OR A NUMBER'), 'body': L.P4_BODY, 'questions': [fill(n, a, mw, ev) for n, a, mw, ev in L.P4_Q]}]},
    ]
    reading = [
     {'part': 1, 'passage': {'title': R.R1_TITLE, 'paragraphs': [{'label': l, 'text': t} for l, t in R.R1]},
      'sets': [{'id': 'r1a', 'title': 'Matching information', 'instructions': "Reading Passage 1 has six paragraphs, A–F. Which paragraph contains the following information? Write the correct letter, A–F, next to Questions 1–5. You may use any letter more than once.",
                'pool': pool(R.R1_POOL_PARA), 'questions': [match(n, i, a, e) for n, i, a, e in R.R1_INFO]},
               {'id': 'r1b', 'title': 'Sentence endings', 'instructions': "Complete each sentence with the correct ending, A–H, from the box below. Write the correct letter next to Questions 6–9.",
                'pool': pool(R.R1_POOL_END), 'poolTitle': 'Endings', 'questions': [match(n, i, a, e) for n, i, a, e in R.R1_END]},
               {'id': 'r1c', 'title': 'Note completion', 'instructions': "Complete the notes below. Choose NO MORE THAN TWO WORDS AND/OR A NUMBER from the passage for each answer.", 'body': R.R1_BODY,
                'questions': [fill(n, a, mw, e) for n, a, mw, e in R.R1_FILL]}]},
     {'part': 2, 'passage': {'title': R.R2_TITLE, 'paragraphs': paras(R.R2)},
      'sets': [{'id': 'r2a', 'title': 'True/False/Not Given', 'instructions': "Do the following statements agree with the information given in Reading Passage 2? Write TRUE if the statement agrees with the information, FALSE if it contradicts the information, or NOT GIVEN if there is no information on this.",
                'questions': [tfng(n, st, a, e, 'tf') for n, st, a, e in R.R2_TFNG]},
               {'id': 'r2b', 'title': 'Summary completion', 'instructions': "Complete the summary below. Choose ONE WORD ONLY from the passage for each answer.", 'body': R.R2_BODY,
                'questions': [fill(n, a, mw, e) for n, a, mw, e in R.R2_FILL]}]},
     {'part': 3, 'passage': {'title': R.R3_TITLE, 'paragraphs': paras(R.R3)},
      'sets': [{'id': 'r3a', 'title': 'Yes/No/Not Given', 'instructions': "Do the following statements agree with the views of the writer in Reading Passage 3? Write YES if the statement agrees with the views of the writer, NO if it contradicts the views of the writer, or NOT GIVEN if it is impossible to say what the writer thinks about this.",
                'questions': [tfng(n, st, a, e, 'yn') for n, st, a, e in R.R3_YN]},
               {'id': 'r3b', 'title': 'Multiple choice', 'instructions': "Choose the correct letter, A, B or C.", 'questions': [mc(n, st, o, a, e, w) for n, st, o, a, e, w in R.R3_MC]},
               {'id': 'r3c', 'title': 'Table completion', 'instructions': "Complete the table below. Choose NO MORE THAN TWO WORDS AND/OR A NUMBER from the passage for each answer.", 'body': R.R3_BODY,
                'questions': [fill(n, a, mw, e) for n, a, mw, e in R.R3_FILL]}]},
    ]
    exam = {'id': 'e2', 'title': 'Simulacro 2 · Listening y Academic Reading',
            'note': 'Textos, audios y datos inventados para este simulacro: las personas, instituciones y cifras no son reales.',
            'listening': listening, 'reading': reading,
            'writing': {'task1': {'prompt': R.W1, 'image': 'ielts/e2/task1.svg', 'imageAlt': 'Line graph of visitors in thousands to three museums in Marlow, 2000 to 2020: City Museum 310, 340, 380, 360, 220; Science Centre 120, 210, 330, 420, 390; Art Gallery 260, 250, 240, 230, 235'},
                        'task2': {'prompt': R.W2}},
            'speaking': {'part1': R.S1, 'part2': {'topic': R.S2[0], 'points': R.S2[1], 'closing': R.S2[2]}, 'part3': R.S3}}
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True); os.makedirs(OUT_IMG, exist_ok=True)
    json.dump(exam, open(OUT_JSON, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    open(os.path.join(OUT_IMG, 'task1.svg'), 'w').write(graph_svg())
    print('ok', OUT_JSON)

if __name__ == '__main__': build()
