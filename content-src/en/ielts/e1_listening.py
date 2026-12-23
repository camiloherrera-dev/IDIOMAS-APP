# -*- coding: utf-8 -*-
"""Examen 1 · Listening. Guiones, formularios y preguntas ORIGINALES (nada copiado de exámenes publicados).
Personas, lugares y datos inventados. Voces: Kokoro (UK: bf_/bm_, US: af_/am_)."""

VOICES = {  # nombre -> id de hablante en kokoro-multi-lang-v1_0
    'bf_emma': 21, 'bf_isabella': 22, 'bm_george': 26, 'bm_daniel': 24, 'bm_lewis': 27,
    'af_heart': 3, 'af_nicole': 6, 'am_michael': 16, 'am_adam': 11,
}

# ---------------------------------------------------------------- Parte 1
P1_TURNS = [
 ('bf_emma', "Good morning, Riverside Arts Centre, Emma speaking."),
 ('bm_george', "Oh, hello. I'm calling about the evening classes in your autumn programme. I'd like to enrol on one, if there are still places."),
 ('bf_emma', "Of course. Which course were you interested in? We still have spaces on a few of them."),
 ('bm_george', "Well, I was looking at the beginners' photography course, but I've just noticed that the pottery course is on the same evening. I've never done either. Which would you say is better for a complete beginner?"),
 ('bf_emma', "Both are popular. Photography is more demanding, because there's homework every week. Pottery is much more relaxed."),
 ('bm_george', "Then it'll have to be pottery. I'd like to relax after work, not do more work."),
 ('bf_emma', "Lovely. It's on Wednesday evenings. No, sorry, I'm looking at last year's timetable. It moved to Thursdays this term, because the school uses the studio on Wednesdays."),
 ('bm_george', "Thursday's fine. What time does it start?"),
 ('bf_emma', "It starts at seven fifteen and finishes at nine thirty, with a break in the middle for tea."),
 ('bm_george', "Perfect."),
 ('bf_emma', "Can I take your name, please?"),
 ('bm_george', "Peter Thackeray."),
 ('bf_emma', "Could you spell the surname for me?"),
 ('bm_george', "Yes. T, H, A, C, K, E, R, A, Y."),
 ('bf_emma', "Thank you. And your address?"),
 ('bm_george', "It's thirty-eight Lime Street, that's L, I, M, E, in the Eastfield area."),
 ('bf_emma', "Got it. And a contact number?"),
 ('bm_george', "My mobile is zero seven nine one one, two nine four, three zero five eight."),
 ('bf_emma', "So that's three zero five eight at the end?"),
 ('bm_george', "No, sorry, the last four digits are three zero eight five."),
 ('bf_emma', "Three zero eight five. Thank you. Now, the fee. The course is two hundred and ten pounds for ten weeks, but there's a discount for members of the centre."),
 ('bm_george', "I joined last year. Am I still a member?"),
 ('bf_emma', "Let me check. Yes, your membership runs until December, so the discount applies. That brings it down to one hundred and eighty-five pounds. There's also a small booking fee of fifteen pounds, but that's only for people who book online, so you won't pay it."),
 ('bm_george', "That's good news. Do I need to buy any materials?"),
 ('bf_emma', "No. The clay, the tools, the glazes and the aprons are all included. The only thing we ask you to bring is a small towel, for your hands."),
 ('bm_george', "I have plenty of those at home. That's no problem."),
 ('bf_emma', "How would you like to pay? We take cheques, or you can pay by bank transfer, which saves us a processing fee."),
 ('bm_george', "I'll do a bank transfer later. Actually, no, I'll forget. Can I pay now over the phone, with my debit card?"),
 ('bf_emma', "Of course. I'll put you through to the card machine in a moment. One last thing. How did you hear about the course?"),
 ('bm_george', "I first saw it on your website, but it was a leaflet at the library that made me pick up the phone."),
 ('bf_emma', "Lovely. We'll email you a confirmation and a receipt. The first class is on the seventh of October. We look forward to seeing you."),
 ('bm_george', "Thank you very much. Goodbye."),
]
P1_BODY = """# Riverside Arts Centre: Evening course enrolment
Course: Beginners' {1}
Day: {2}
Start time: {3} pm
Surname: {4}
Address: {5} Lime Street, Eastfield
Mobile: 07911 294 {6}
Fee for members: £{7}
Students must bring: a {8}
Payment by: {9}
Heard about the course from: a {10} at the library"""
P1_Q = [
 (1, ['pottery'], 2, "the man chooses pottery, not photography"),
 (2, ['Thursday'], 1, "It moved to Thursdays this term"),
 (3, ['7.15', '7:15', '7.15 pm', '7:15 pm', '7.15pm', '7:15pm'], 2, "It starts at seven fifteen"),
 (4, ['Thackeray'], 1, "T, H, A, C, K, E, R, A, Y"),
 (5, ['38'], 1, "thirty-eight Lime Street"),
 (6, ['3085'], 1, "the last four digits are three zero eight five"),
 (7, ['185'], 1, "That brings it down to one hundred and eighty-five pounds (the fifteen-pound booking fee is only for online bookings)"),
 (8, ['towel', 'small towel'], 2, "The only thing we ask you to bring is a small towel (the aprons are included)"),
 (9, ['debit card', 'card'], 2, "Can I pay now over the phone, with my debit card?"),
 (10, ['leaflet'], 1, "it was a leaflet at the library that made me pick up the phone"),
]

# ---------------------------------------------------------------- Parte 2 (plano)
P2_TURNS = [('am_michael', t) for t in [
 "Good morning, everyone, and welcome to Marsh Meadow Nature Reserve. My name's Greg, and I'm one of the wardens here. Before you set off, I'd like to help you find your way round using the plan on the back of your leaflet.",
 "We're standing at the entrance, which is at the bottom of the plan. The main path runs straight north through the middle of the reserve, and halfway along it there's a crossroads where a path goes off to the west and another to the east.",
 "Let's start with the buildings near the entrance. The first building on your left, as you walk in, is the first aid post and the staff office. You shouldn't need it, but it's there. Directly opposite it, on the right-hand side of the path, is the gift shop. That's also where you buy tickets for our guided walks, so remember that if you want to join one.",
 "If you keep walking north, the next building on the right is the café, just before you reach the crossroads. It does hot food until three, and there's a children's menu. The tables outside are lovely in summer, but most of the birds will have heard you coming by then.",
 "At the crossroads, turn left, and follow the west path to the very end. The last building you come to is the education centre. School groups meet there, and there's a small exhibition about the history of the marshes, which is free to look round.",
 "Now, if you go back to the crossroads and turn right instead, the east path leads to our picnic lawn. It's at the far end of the path, just below the lake. You're welcome to eat there, but please take your rubbish home with you.",
 "If you go straight on at the crossroads, heading north towards the lake, you'll pass a wildflower garden on your left. Behind the garden, a little further along, is the insect house. It's well worth a look, because we keep hundreds of bees and butterflies in there between May and September.",
 "A bit further on, on the right-hand side of the main path, you'll find the bird hide. It overlooks the lake, and it's where most people spend the longest. At the very top of the main path there's another building, but that's for staff only, so I'd ask you not to go in.",
 "Now, a few practical points. A lot of you have asked about our otters. They're shy animals, and the morning isn't a good time to look for them, because they're usually asleep by then. Your best chance is around sunset, when they come out of their burrows on the lake bank, so if that's what you're hoping for, I'd stay until the evening.",
 "Secondly, dogs. You're welcome to bring a dog, but they must be kept on a lead at all times. Some visitors think that's to protect other walkers, but that isn't the main reason. It's because of the lapwings. They nest on the ground in the meadow, and one dog running free can destroy a nest in seconds.",
 "Thirdly, guided walks. They run at ten and two every day, and there are only fifteen places on each. We don't sell tickets online, because the numbers are so small, so please buy them at the gift shop on the day.",
 "Finally, a word about volunteering. We have plenty of people helping with path repairs, and the education team looks after the school visits. What we really need are people who can help us survey the wildlife, counting butterflies in the summer and wintering ducks on the lake. You don't need any experience, because we provide training. If you're interested, ask at the gift shop for a form. Thank you, and enjoy your visit."]]
P2_POOL = [(c, c) for c in 'ABCDEFGH']
P2_MATCH = [  # n, item, letter, evidence
 (11, "Gift shop", 'B', "Directly opposite it [the first aid post], on the right-hand side of the path, is the gift shop"),
 (12, "Café", 'C', "the next building on the right is the café, just before you reach the crossroads"),
 (13, "Insect house", 'F', "Behind the garden, a little further along, is the insect house"),
 (14, "Education centre", 'D', "follow the west path to the very end. The last building you come to is the education centre"),
 (15, "Bird hide", 'H', "on the right-hand side of the main path, you'll find the bird hide. It overlooks the lake"),
 (16, "Picnic lawn", 'E', "the east path leads to our picnic lawn. It's at the far end of the path, just below the lake"),
]
P2_MC = [
 (17, "Visitors who want to see otters should come", ["in the early morning.", "around sunset.", "in the middle of the day."], 1,
  "Your best chance is around sunset", "The warden says the morning is a bad time because the otters are asleep."),
 (18, "Dogs must be kept on a lead mainly because", ["they could destroy the nests of ground-nesting birds.", "other visitors may be frightened of them.", "they might chase the otters."], 0,
  "It's because of the lapwings. They nest on the ground in the meadow", "He says protecting other walkers is not the main reason."),
 (19, "Tickets for guided walks can be bought", ["online before the visit.", "at the gift shop on the day.", "at the education centre."], 1,
  "We don't sell tickets online ... so please buy them at the gift shop on the day", None),
 (20, "The reserve most needs volunteers to", ["repair the paths.", "look after school groups.", "survey the wildlife."], 2,
  "What we really need are people who can help us survey the wildlife", "Path repairs and school visits are already covered."),
]

# ---------------------------------------------------------------- Parte 3
P3_TURNS = [
 ('bf_isabella', "Hello, Dr Patel. Thanks for seeing us. Tom and I wanted to go through the report on our library project before we hand it in."),
 ('am_adam', "Of course, come in. I've read the draft. Before we start on the details, remind me why you chose the library as your topic. I seem to remember Tom suggested it because he works there at weekends."),
 ('bm_daniel', "That's true, I do, but it wasn't the reason we chose it. Maya found out that nobody at our university had ever studied it, so we knew we'd be doing something new. I know it affects everybody, but that's true of lots of topics."),
 ('bf_isabella', "Yes, and a new topic meant our supervisor couldn't say we were repeating someone else."),
 ('am_adam', "Good. Now, your original question was how satisfied students are with the library. I thought it was a sensible size, but it only measured opinions. I wanted to know what students actually do, so I'm glad you changed it."),
 ('bf_isabella', "Right. We focused only on how students choose between the quiet floors and the group study areas."),
 ('am_adam', "Much better. Tell me about your sample."),
 ('bm_daniel', "We wanted thirty students from each of three faculties, arts, sciences and engineering, so that we weren't just hearing from one type of student."),
 ('am_adam', "And I see you used an online form rather than interviews."),
 ('bf_isabella', "Yes. Interviews would have given us more detail, but people are far more honest when nobody is watching. We thought students might be embarrassed to admit that they avoid the quiet floors. Speed was a bonus, because we only had a week, but it wasn't the reason."),
 ('am_adam', "I noticed you also asked what time of day people usually study. Why was that?"),
 ('bm_daniel', "Because the library is deciding whether to stay open until midnight next term, and we thought our data might help them decide."),
 ('am_adam', "Good thinking. That's the design. Now take me through how each stage went, and tell me what the biggest difficulty was. Start with the sample."),
 ('bm_daniel', "The problem was that we advertised for volunteers and hardly any engineering students replied. We got seven, and we'd hoped for at least thirty."),
 ('am_adam', "That's a common problem. How did you deal with it?"),
 ('bf_isabella', "We went to an engineering lecture and asked people in person. It worked, but it took us an extra week."),
 ('am_adam', "And the questionnaire itself?"),
 ('bf_isabella', "The trouble was designing it. We only had three days before the deadline for submitting the questions to the ethics committee, so we had to rush, and I think it shows in the first version."),
 ('am_adam', "Which is what a pilot is for. What came out of that?"),
 ('bm_daniel', "We tried it on ten friends, and it turned out that several questions were confusing. People didn't know whether 'group area' included the cafe on the ground floor."),
 ('bf_isabella', "So we rewrote those questions and added a map."),
 ('am_adam', "Good. And the analysis?"),
 ('bm_daniel', "That was my job. I'd only ever used spreadsheets, and the department's statistics software was completely new to me. I spent most of a weekend watching tutorials. The results were what we expected, though. People said they preferred the quiet floors, and they did."),
 ('am_adam', "Fine. Now, the report itself. The writing is clear, and the layout is excellent. My main suggestion is that the section on limitations needs more than one paragraph. You only surveyed students who were willing to answer a questionnaire, and that may not be a typical group."),
 ('bf_isabella', "We were worried about the word limit, so we kept it short."),
 ('am_adam', "I'd rather you cut something from the introduction. I know writing it was harder than it should have been, because my comments on your first draft were late. Let's do the final version on Thursday, and I'll reply the same day."),
 ('bf_isabella', "That would be great. Thank you."),
]
P3_MC = [
 (21, "Why did the students choose the library as their topic?", ["It affects all students.", "Tom works there.", "No earlier research had been done at their university."], 2,
  "Maya found out that nobody at our university had ever studied it", "Tom's job and the number of students affected are both mentioned, but neither is the reason."),
 (22, "What was Dr Patel's main criticism of the students' original research question?", ["It was too broad.", "It measured only opinions.", "It repeated a previous study."], 1,
  "I thought it was a sensible size, but it only measured opinions. I wanted to know what students actually do", None),
 (23, "For their sample, the students wanted", ["thirty students from each of three faculties.", "students from all years of study.", "only students who use the library every day."], 0,
  "We wanted thirty students from each of three faculties, arts, sciences and engineering", None),
 (24, "Why did they choose an online questionnaire instead of interviews?", ["It was quicker to carry out.", "It was cheaper.", "People would answer more honestly."], 2,
  "people are far more honest when nobody is watching", "Speed was 'a bonus', but not the reason."),
 (25, "Why did the students ask what time of day people study?", ["They expected group areas to be busier in the afternoon.", "The library might change its opening hours.", "They wanted to compare weekdays with weekends."], 1,
  "the library is deciding whether to stay open until midnight next term", None),
]
P3_POOL = [
 ('A', "The time allowed was too short."),
 ('B', "The software was unfamiliar."),
 ('C', "Some questions were confusing."),
 ('D', "Too few volunteers came forward."),
 ('E', "The results contradicted the hypothesis."),
 ('F', "Feedback arrived late."),
]
P3_MATCH = [
 (26, "Choosing the sample", 'D', "hardly any engineering students replied. We got seven, and we'd hoped for at least thirty"),
 (27, "Designing the questionnaire", 'A', "We only had three days before the deadline ... so we had to rush"),
 (28, "Running the pilot", 'C', "it turned out that several questions were confusing"),
 (29, "Analysing the data", 'B', "the department's statistics software was completely new to me"),
 (30, "Writing the report", 'F', "my comments on your first draft were late"),
]

# ---------------------------------------------------------------- Parte 4
P4_TURNS = [('bm_lewis', t) for t in [
 "Good afternoon. In today's lecture I want to look at salt marshes and the part they play in protecting coastlines from flooding. I'll begin with what a salt marsh actually is, then explain how marshes reduce the force of the sea, and finally look at a restoration project that has attracted a lot of attention.",
 "A salt marsh is a low-lying area of land beside the coast or an estuary which is flooded by the tide twice a day. Because the water is salty, only certain plants can grow there, and those plants are the key to everything else. People often describe marshes as natural sea defences, and I'd like to show that this isn't just a slogan.",
 "So how do they work? The first point is the vegetation. When waves move across a marsh, the stems of the plants create friction and the waves lose energy. In one trial at a marsh about two hundred metres wide, researchers measured the waves before and after they crossed it, and found that the average wave height had fallen by sixty per cent. The most important plant in that process is cordgrass, which has stiff stems that stand up to the water instead of lying flat.",
 "The second point is below the surface. The roots of marsh plants form a dense network, and this holds the mud in place, so it isn't washed away during storms. In fact, marshes can build up their height over time as the tide leaves small amounts of sediment behind, which matters a great deal, because sea levels are rising.",
 "Unfortunately, marshes are in trouble. In many countries they have shrunk by a half in the last century, and one reason is something we call coastal squeeze. Where a sea wall has been built behind a marsh, the marsh has nowhere to go as the sea rises. In a natural situation it would move gradually inland, but the wall stops it, so it is squeezed between the water and the wall until it disappears.",
 "This is why a method known as managed realignment has become popular. The idea is simple. Instead of strengthening the old wall, engineers deliberately make a gap in it, or remove it completely, so that the sea can flood the land behind and a new marsh can form.",
 "Let me describe one example, at the Harrow Estuary. I should say first that I'm using figures from the project's own reports. The old wall there was breached in the autumn of two thousand and sixteen. The scheme cost about four million pounds. Within three years, plants had colonised most of the flooded area, and measurements showed that the new marsh was already reducing the height of waves reaching the remaining wall.",
 "The project has also been good for wildlife. Surveys over five years showed that insect numbers rose steadily, and that fish were using the new creeks as nurseries. But the biggest increase was among wading birds, whose numbers more than doubled, faster than any other group.",
 "Now, not everybody welcomed the scheme. The land that was flooded had been used by local farmers, and some of them were concerned about the loss of pasture, which they used for sheep in the summer. The project team responded by offering them alternative fields further from the coast, but I think it's fair to say that some people are still unhappy.",
 "To sum up, then: salt marshes are much cheaper to maintain than a concrete wall, and they have benefits that a wall can't offer. But they need space, and space is exactly what is most contested along our shores. In the next lecture, I'll look at how that conflict is being handled in a number of different countries. Thank you."]]
P4_BODY = """# Salt marshes and flood defence
Salt marshes are low-lying areas flooded by the {31} twice a day
Waves crossing a marsh 200 metres wide lost {32} per cent of their height
The plant with stiff stems that slows the waves: {33}
Roots hold the {34} in place during storms
Marshes shrink because of coastal {35}
Method used to create new marshes: managed {36}
At Harrow Estuary the old wall was breached in {37}
Wildlife: numbers of {38} rose fastest
Some farmers feared losing their {39}
The scheme cost about £{40} million"""
