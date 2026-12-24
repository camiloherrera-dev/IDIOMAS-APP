#!/usr/bin/env python3
"""Genera el examen 1 del simulacro IELTS: JSON del curso, plano (SVG) y gráfico de Writing.
Uso: python3 content-src/en/ielts/build_ielts.py   (el audio se genera aparte con audio_ielts.py)"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import e1_listening as L, e1_reading as R

ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT_JSON = os.path.join(ROOT, 'src/languages/en/content/ielts/e1.json')
OUT_IMG = os.path.join(ROOT, 'public/ielts/e1')
EXAM = 'e1'
INSTR_FORM = "Complete the form below. Write NO MORE THAN TWO WORDS AND/OR A NUMBER for each answer."
INSTR_NOTES = "Complete the notes below. Write NO MORE THAN TWO WORDS AND/OR A NUMBER for each answer."

def fill(n, answers, mw, ev): return {'n': n, 'kind': 'fill', 'answers': answers, 'maxWords': mw, 'evidence': ev}
def mc(n, stem, opts, ans, ev, why):
    q = {'n': n, 'kind': 'mc', 'stem': stem, 'options': opts, 'answer': ans, 'evidence': ev}
    if why: q['why'] = why
    return q
def match(n, item, ans, ev): return {'n': n, 'kind': 'match', 'item': item, 'answer': ans, 'evidence': ev}
def tfng(n, st, a, ev, v): return {'n': n, 'kind': 'tfng', 'variant': v, 'statement': st, 'answer': a, 'evidence': ev}
def pool(items): return [{'id': i, 'text': t} for i, t in items]
def transcript(turns, names=None):
    names = names or {'bf_emma': 'Receptionist', 'bm_george': 'Caller', 'am_michael': 'Warden', 'bf_isabella': 'Maya', 'bm_daniel': 'Tom', 'am_adam': 'Dr Patel', 'bm_lewis': 'Lecturer'}
    mono = len({t[0] for t in turns}) == 1
    return '\n\n'.join(t[1] if mono else f"{names[t[0]]}: {t[1]}" for t in turns)

def plan_svg():
    boxes = {'A': (150, 322, 100, 52), 'B': (350, 322, 100, 52), 'C': (350, 246, 100, 52), 'D': (36, 196, 70, 52),
             'E': (470, 196, 70, 52), 'F': (160, 92, 100, 52), 'G': (252, 14, 96, 36), 'H': (330, 96, 60, 52)}
    s = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 440" role="img" aria-label="Plan of Marsh Meadow Nature Reserve">',
         '<rect width="600" height="440" fill="#f4f1e6"/>',
         '<rect x="372" y="54" width="190" height="124" rx="46" fill="#bcd9ea" stroke="#6ea4c4"/><text x="467" y="118" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#35708f">Lake</text>',
         '<rect x="124" y="156" width="152" height="30" rx="6" fill="#dcebc4" stroke="#9ab86d"/><text x="200" y="176" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#4c6b27">Wildflower garden</text>',
         '<rect x="292" y="56" width="16" height="352" fill="#d9c9a3"/><rect x="60" y="212" width="480" height="16" fill="#d9c9a3"/>',
         '<text x="318" y="396" font-family="sans-serif" font-size="12" fill="#6b5a2e">Main path</text>',
         '<polygon points="300,432 288,414 312,414" fill="#c0392b"/><text x="324" y="430" font-family="sans-serif" font-size="14" font-weight="bold" fill="#c0392b">ENTRANCE</text>']
    for k, (x, y, w, h) in boxes.items():
        s.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="6" fill="#fff" stroke="#555" stroke-width="2"/>')
        s.append(f'<text x="{x + w / 2}" y="{y + h / 2 + 8}" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="bold" fill="#222">{k}</text>')
    s.append('</svg>')
    return '\n'.join(s)

def chart_svg():
    acts = [('Studying', 21, 19), ('Paid work', 8, 11), ('Social media', 3, 14)]
    s = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 380" role="img" aria-label="Bar chart: hours per week students in Norland spent on three activities in 2005 and 2025">',
         '<rect width="600" height="380" fill="#fff"/>',
         '<text x="300" y="26" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="bold">Average hours per week spent by students in Norland</text>']
    for v in range(0, 26, 5):
        y = 320 - v * 11
        s.append(f'<line x1="60" y1="{y}" x2="570" y2="{y}" stroke="#ddd"/><text x="52" y="{y + 4}" text-anchor="end" font-family="sans-serif" font-size="12">{v}</text>')
    for i, (name, a, b) in enumerate(acts):
        x0 = 100 + i * 165
        for j, (val, col) in enumerate([(a, '#7aa6d6'), (b, '#e0904a')]):
            h = val * 11; x = x0 + j * 56
            s.append(f'<rect x="{x}" y="{320 - h}" width="48" height="{h}" fill="{col}"/><text x="{x + 24}" y="{314 - h}" text-anchor="middle" font-family="sans-serif" font-size="12">{val}</text>')
        s.append(f'<text x="{x0 + 52}" y="342" text-anchor="middle" font-family="sans-serif" font-size="13">{name}</text>')
    s.append('<rect x="440" y="44" width="14" height="14" fill="#7aa6d6"/><text x="460" y="56" font-family="sans-serif" font-size="13">2005</text><rect x="510" y="44" width="14" height="14" fill="#e0904a"/><text x="530" y="56" font-family="sans-serif" font-size="13">2025</text>')
    s.append('</svg>')
    return '\n'.join(s)

def build():
    listening = [
     {'part': 1, 'title': 'Booking a course', 'audio': 'e1-l1.mp3', 'accents': ['uk'], 'transcript': transcript(L.P1_TURNS),
      'sets': [{'id': 'l1a', 'title': 'Form completion', 'instructions': INSTR_FORM, 'body': L.P1_BODY,
                'questions': [fill(n, a, mw, ev) for n, a, mw, ev in L.P1_Q]}]},
     {'part': 2, 'title': 'A visit to a nature reserve', 'audio': 'e1-l2.mp3', 'accents': ['us'], 'transcript': transcript(L.P2_TURNS),
      'sets': [{'id': 'l2a', 'title': 'Plan labelling', 'instructions': "Label the plan below. Write the correct letter, A–H, next to Questions 11–16.", 'image': 'ielts/e1/plan.svg',
                'imageAlt': 'Plan of the reserve: an entrance at the bottom, a main path running north and a crossroads with paths west and east. Eight buildings are marked A to H and a lake lies in the north-east.',
                'pool': pool(L.P2_POOL), 'poolTitle': 'Places', 'questions': [match(n, i, a, e) for n, i, a, e in L.P2_MATCH]},
               {'id': 'l2b', 'title': 'Multiple choice', 'instructions': "Choose the correct letter, A, B or C.", 'questions': [mc(n, st, o, a, e, w) for n, st, o, a, e, w in L.P2_MC]}]},
     {'part': 3, 'title': 'A student research project', 'audio': 'e1-l3.mp3', 'accents': ['uk', 'us'], 'transcript': transcript(L.P3_TURNS),
      'sets': [{'id': 'l3a', 'title': 'Multiple choice', 'instructions': "Choose the correct letter, A, B or C.", 'questions': [mc(n, st, o, a, e, w) for n, st, o, a, e, w in L.P3_MC]},
               {'id': 'l3b', 'title': 'Matching', 'instructions': "What problem did the students have at each stage of the project? Choose FIVE answers from the box and write the correct letter, A–F, next to Questions 26–30.",
                'pool': pool(L.P3_POOL), 'poolTitle': 'Problems', 'questions': [match(n, i, a, e) for n, i, a, e in L.P3_MATCH]}]},
     {'part': 4, 'title': 'A lecture on salt marshes', 'audio': 'e1-l4.mp3', 'accents': ['uk'], 'transcript': transcript(L.P4_TURNS),
      'sets': [{'id': 'l4a', 'title': 'Note completion', 'instructions': INSTR_NOTES, 'body': L.P4_BODY, 'questions': [
        fill(31, ['tide'], 1, "flooded by the tide twice a day"), fill(32, ['60', 'sixty'], 1, "the average wave height had fallen by sixty per cent"),
        fill(33, ['cordgrass'], 1, "The most important plant in that process is cordgrass"), fill(34, ['mud'], 1, "this holds the mud in place"),
        fill(35, ['squeeze'], 1, "one reason is something we call coastal squeeze"), fill(36, ['realignment'], 1, "a method known as managed realignment"),
        fill(37, ['2016', 'autumn 2016', 'autumn of 2016', 'two thousand and sixteen'], 3, "The old wall there was breached in the autumn of two thousand and sixteen"),
        fill(38, ['wading birds', 'wading'], 2, "the biggest increase was among wading birds"), fill(39, ['pasture'], 1, "concerned about the loss of pasture"),
        fill(40, ['4', 'four'], 1, "The scheme cost about four million pounds")]}]},
    ]
    paras = lambda ps: [{'text': t} for t in ps]
    reading = [
     {'part': 1, 'passage': {'title': R.R1_TITLE, 'paragraphs': paras(R.R1)},
      'sets': [{'id': 'r1a', 'title': 'True/False/Not Given', 'instructions': "Do the following statements agree with the information given in Reading Passage 1? Write TRUE if the statement agrees with the information, FALSE if it contradicts the information, or NOT GIVEN if there is no information on this.",
                'questions': [tfng(n, st, a, e, 'tf') for n, st, a, e in R.R1_TFNG]},
               {'id': 'r1b', 'title': 'Sentence completion', 'instructions': "Complete the sentences below. Choose NO MORE THAN TWO WORDS from the passage for each answer.", 'body': R.R1_BODY,
                'questions': [fill(n, a, mw, e) for n, a, mw, e in R.R1_FILL]}]},
     {'part': 2, 'passage': {'title': R.R2_TITLE, 'paragraphs': [{'label': l, 'text': t} for l, t in R.R2]},
      'sets': [{'id': 'r2a', 'title': 'Matching headings', 'instructions': "Reading Passage 2 has seven paragraphs, A–G. Choose the correct heading for paragraphs B–F from the list of headings below. Write the correct letter, A–H, next to Questions 14–18.",
                'pool': pool(R.R2_POOL_HEAD), 'poolTitle': 'List of headings', 'questions': [match(n, i, a, e) for n, i, a, e in R.R2_HEAD]},
               {'id': 'r2b', 'title': 'Matching information', 'instructions': "Which paragraph contains the following information? Write the correct letter, A–G, next to Questions 19–22. You may use any letter more than once.",
                'pool': pool(R.R2_POOL_PARA), 'questions': [match(n, i, a, e) for n, i, a, e in R.R2_INFO]},
               {'id': 'r2c', 'title': 'Summary completion', 'instructions': "Complete the summary below. Choose NO MORE THAN TWO WORDS from the passage for each answer.", 'body': R.R2_BODY,
                'questions': [fill(n, a, mw, e) for n, a, mw, e in R.R2_FILL]}]},
     {'part': 3, 'passage': {'title': R.R3_TITLE, 'paragraphs': paras(R.R3)},
      'sets': [{'id': 'r3a', 'title': 'Yes/No/Not Given', 'instructions': "Do the following statements agree with the views of the writer in Reading Passage 3? Write YES if the statement agrees with the views of the writer, NO if it contradicts the views of the writer, or NOT GIVEN if it is impossible to say what the writer thinks about this.",
                'questions': [tfng(n, st, a, e, 'yn') for n, st, a, e in R.R3_YN]},
               {'id': 'r3b', 'title': 'Multiple choice', 'instructions': "Choose the correct letter, A, B or C.", 'questions': [mc(n, st, o, a, e, w) for n, st, o, a, e, w in R.R3_MC]},
               {'id': 'r3c', 'title': 'Table completion', 'instructions': "Complete the table below. Choose NO MORE THAN TWO WORDS AND/OR A NUMBER from the passage for each answer.", 'body': R.R3_BODY,
                'questions': [fill(n, a, mw, e) for n, a, mw, e in R.R3_FILL]}]},
    ]
    # los textos de R3 usan «T/F/N»: en Yes/No la clave 'T' = Yes, 'F' = No
    exam = {'id': EXAM, 'title': 'Simulacro 1 · Listening y Academic Reading',
            'note': 'Textos, audios y datos inventados para este simulacro: las personas, instituciones y cifras no son reales.',
            'listening': listening, 'reading': reading,
            'writing': {'task1': {'prompt': R.W1, 'image': 'ielts/e1/task1.svg', 'imageAlt': 'Bar chart of weekly hours on studying (21 in 2005, 19 in 2025), paid work (8 and 11) and social media (3 and 14)'},
                        'task2': {'prompt': R.W2}},
            'speaking': {'part1': R.S1, 'part2': {'topic': R.S2[0], 'points': R.S2[1], 'closing': R.S2[2]}, 'part3': R.S3}}
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True); os.makedirs(OUT_IMG, exist_ok=True)
    json.dump(exam, open(OUT_JSON, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    open(os.path.join(OUT_IMG, 'plan.svg'), 'w').write(plan_svg()); open(os.path.join(OUT_IMG, 'task1.svg'), 'w').write(chart_svg())
    print('ok', OUT_JSON)

if __name__ == '__main__': build()
