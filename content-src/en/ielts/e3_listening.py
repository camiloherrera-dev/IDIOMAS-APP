# -*- coding: utf-8 -*-
"""Examen 3 · Listening. Guiones y preguntas ORIGINALES (personas, lugares y datos inventados).
Acentos: P1 británico, P2 EEUU (plano), P3 mixto, P4 británico."""
from e1_listening import VOICES

NAMES = {'bf_emma': 'Receptionist', 'bm_george': 'Visitor Services', 'am_michael': 'Guide', 'bf_isabella': 'Priya', 'am_adam': 'Dr Mensah', 'bm_lewis': 'Lecturer', 'af_nicole': 'Caller', 'bm_daniel': 'Lecturer'}

# ---------------------------------------------------------------- Parte 1 (británico): visita de grupo a un castillo
P1_TURNS = [
 ('bm_george', "Hartwell Castle, visitor services. How can I help you?"),
 ('bf_emma', "Good morning. I'm hoping to arrange a group visit for our gardening society. We're thinking of coming in September."),
 ('bm_george', "Of course. We do a lot of group visits at that time of year, because the gardens are at their best. Can I start with your name?"),
 ('bf_emma', "Yes, it's Joanna Whitcombe."),
 ('bm_george', "Could you spell your surname for me, please?"),
 ('bf_emma', "W, H, I, T, C, O, M, B, E."),
 ('bm_george', "Thank you, Mrs Whitcombe. And roughly how many people are in the group?"),
 ('bf_emma', "There are twenty-five of us at the moment, but three more people have said they'd like to come, so I'd better say twenty-eight. I'll confirm the final number nearer the time."),
 ('bm_george', "That's fine. Twenty-eight. Do you have a date in mind?"),
 ('bf_emma', "We were hoping for Thursday the twelfth of September."),
 ('bm_george', "Let me look at the calendar. I'm afraid the twelfth is fully booked, because a wedding party has taken the whole of the east lawn. What about the following Thursday, the nineteenth?"),
 ('bf_emma', "The nineteenth would suit us very well. I'll have to check with the committee, but I'm sure it will be fine."),
 ('bm_george', "Good. Now, there are three kinds of visit. We can offer a tour of the castle itself, a tour of the gardens, or a combined ticket. I'd guess a gardening society would want the gardens."),
 ('bf_emma', "Quite right, although a couple of people are keen on the history, so I did wonder about the combined ticket."),
 ('bm_george', "The combined tour takes nearly four hours, and I'm told that older visitors find that tiring. Most groups choose just the gardens, and then they're free to look at the castle on their own afterwards."),
 ('bf_emma', "Then we'll take the gardens tour, and anyone who wishes can look round the castle later."),
 ('bm_george', "Excellent. The tours start on the half hour, and the first one is at half past ten, but that one is already full on the nineteenth. The next one starts at a quarter to eleven, and that would give you plenty of time before lunch."),
 ('bf_emma', "A quarter to eleven is perfect."),
 ('bm_george', "Now, the price. The normal price is twelve pounds per person, but there is a reduction for groups of more than twenty, so you would pay nine pounds fifty per person. A guide is included in that."),
 ('bf_emma', "That's cheaper than I expected. Is there anywhere for us to eat?"),
 ('bm_george', "The café is in the main courtyard, but it's being refurbished this autumn and it will be closed. For groups we're using the orangery instead. It's a lovely glass building at the end of the rose garden, and you can order a light lunch there. We need to know what people want a week in advance."),
 ('bf_emma', "I'll send you the choices as soon as I have them. We have two vegetarians, I think, and one person who can't eat gluten."),
 ('bm_george', "No problem at all. Next, how will you be travelling?"),
 ('bf_emma', "By coach. It holds about fifty, so we'll have plenty of space."),
 ('bm_george', "Coaches can't use the main car park, because the entrance there is too low. You'll need the north car park, which is a short walk from the garden gate. The driver will be given a pass, and the parking is free."),
 ('bf_emma', "Thank you. One more thing. One of our members uses a wheelchair. Will she be able to get round the gardens?"),
 ('bm_george', "Most of the paths are gravel, but there's a smooth route around the main borders, and we can lend you a wheelchair if she needs one. I'll tell the guide in advance, and I'll make a note on the booking."),
 ('bf_emma', "That's very kind. What happens next?"),
 ('bm_george', "I'll send you a confirmation by post, so could I take your address? It's the postcode I need, really. The street I can find from that."),
 ('bf_emma', "Of course. It's H, X, four, seven, P, D."),
 ('bm_george', "H, X, four, seven, P, D. Lovely. And once you have everything agreed, you can pay by card over the phone, or by cheque. I'll put the confirmation in the post today."),
 ('bf_emma', "Thank you very much. You've been extremely helpful."),
 ('bm_george', "Not at all. We look forward to seeing you on the nineteenth."),
]
P1_BODY = """# Hartwell Castle: group booking
Name: Mrs Joanna {1}
Number in group: {2}
Date of visit: {3} of September
Type of tour: {4}
Start time: {5} am
Price per person: £{6}
Lunch will be served in the {7}
Coaches must use the {8} car park
Needs of one member: a {9}
Postcode: {10}"""
P1_Q = [
 (1, ['Whitcombe'], 1, "W, H, I, T, C, O, M, B, E"),
 (2, ['28', 'twenty-eight', 'twenty eight'], 1, "I'd better say twenty-eight (twenty-five at the moment)"),
 (3, ['19', '19th', 'nineteenth', 'nineteen'], 1, "the twelfth is fully booked ... the nineteenth would suit us very well"),
 (4, ['gardens', 'garden', 'gardens tour', 'garden tour'], 2, "Then we'll take the gardens tour (not the castle or the combined ticket)"),
 (5, ['10.45', '10:45', 'ten forty-five', 'quarter to eleven'], 2, "The next one starts at a quarter to eleven (the half past ten tour is full)"),
 (6, ['9.50', '9.5', '9:50', 'nine fifty', 'nine pounds fifty'], 1, "you would pay nine pounds fifty per person (the normal price is twelve pounds)"),
 (7, ['orangery'], 1, "For groups we're using the orangery instead (the café is closed)"),
 (8, ['north'], 1, "You'll need the north car park (the main one's entrance is too low)"),
 (9, ['wheelchair'], 1, "One of our members uses a wheelchair"),
 (10, ['HX4 7PD', 'HX47PD', 'hx4 7pd'], 2, "H, X, four, seven, P, D"),
]

# ---------------------------------------------------------------- Parte 2 (EEUU): plano de un campus
P2_TURNS = [('am_michael', t) for t in [
 "Hello, everyone, and welcome to Brookfield University. My name's Jake, and I'm a third-year student here. I'll be showing you round the central part of the campus this morning, and by the end of the tour you should know where everything is. You'll find a plan of the campus in the pack that you were given at registration, so please take it out now.",
 "We are standing at the main gate, at the bottom of the plan. From here, the main avenue runs north, straight through the campus. About halfway along, there's a small square with a fountain, and a path goes off to the west and another to the east. I'm going to take you round in a loop, so try to keep track of where we are.",
 "As we walk in, the first building on the left-hand side of the avenue is the Student Union. That's where you'll find the bank, the shop, and the offices for the clubs and societies, so you'll be coming here a lot in your first week. On the other side of the avenue, directly opposite, is the Health Centre. If you're feeling ill, don't wait. You can walk in without an appointment between nine and eleven every morning.",
 "Now let's go on up the avenue towards the square. The large building on the right, just before the fountain, is the library. It's open twenty-four hours during the exam period, which is the part of the year when you'll be most grateful for it. On the left, again just before the square, is the Language Centre. That's where you'll go if you want to take a course in a foreign language, and it's free for all students.",
 "When you reach the square, you can turn left to go along the west path. At the very end of it, you'll find the Engineering Building. It's easy to recognise because it has a huge glass front, and there's a workshop on the ground floor where students build things. If you take the east path instead, you'll reach the sports hall, at the far end. Next to it is the swimming pool, but I won't point it out on this plan because it's off the edge.",
 "If you continue north from the square, you'll come to the lake. The path goes around it, and the Arts Building is the one on the far side of the lake, at the top of the avenue. It's got a theatre and a gallery, and it's where the music students rehearse, so you might hear some strange noises when you walk past. Between the square and the lake, on the left, you'll see the Science Block. The labs there are open to visitors on the first Saturday of every month.",
]] + [('am_michael', t) for t in [
 "Now a few practical things. The first is about bicycles. Lots of you will want to cycle on campus, and that's fine, but you must register your bike at the Student Union, which takes about five minutes. If you don't, it may be removed by security, and getting it back costs fifteen dollars. You'll also need a good lock, because bikes are stolen every year.",
 "Secondly, food. There are four cafés on campus, but the cheapest is in the Student Union. A hot meal there costs about five dollars, compared with eight or nine in the café in the library. If you're on a budget, I'd suggest you buy a meal card, which gives you ten per cent off and which you can top up online.",
 "Thirdly, the campus shuttle. A free bus runs between the main gate and the railway station every fifteen minutes, from seven in the morning until eleven at night. After that, there's a night service, but you have to book it by phone at least an hour in advance. It's very useful if you've been studying late in the library, since the walk to the station is not well lit.",
 "Fourthly, safety. There are emergency phones all along the avenue, and you can also use the security app, which sends your location to the control room. If you ever feel unsafe, please use it. The security team would much rather answer a call that wasn't necessary than miss one that was.",
 "Finally, the best advice I can give you. In your first month, join something. A club, a team, a society, anything. Most people make their best friends in the first few weeks, and the clubs hold their taster sessions in the second week of term. There are over two hundred of them, including ones you've probably never heard of, like the ice-climbing society. I joined the debating society on my first day, and it changed everything for me. Right, shall we get moving? Follow me, and mind the steps."]]
P2_MATCH = [  # n, item, letter, evidence
 (11, "Student Union", 'B', "the first building on the left-hand side of the avenue is the Student Union"),
 (12, "Health Centre", 'C', "On the other side of the avenue, directly opposite, is the Health Centre"),
 (13, "Library", 'F', "The large building on the right, just before the fountain, is the library"),
 (14, "Engineering Building", 'D', "At the very end of [the west path], you'll find the Engineering Building"),
 (15, "Arts Building", 'H', "the Arts Building is the one on the far side of the lake, at the top of the avenue"),
]
P2_MC = [
 (16, "If students do not register their bicycle, it may be", ["stolen.", "removed by security.", "fined by the police."], 1,
  "If you don't, it may be removed by security, and getting it back costs fifteen dollars", "The speaker mentions thefts separately."),
 (17, "What does Jake say about the cafés?", ["The Student Union offers the cheapest hot meals.", "The library café has the best food.", "All the cafés accept meal cards."], 0,
  "the cheapest is in the Student Union", None),
 (18, "The night service of the campus shuttle must be", ["paid for in advance.", "booked at least an hour before.", "requested through the app."], 1,
  "you have to book it by phone at least an hour in advance", None),
 (19, "What does Jake say about the security app?", ["It sends the user's location to the security team.", "It replaces the emergency phones.", "It is only for use at night."], 0,
  "the security app, which sends your location to the control room", "The emergency phones are still available."),
 (20, "Jake advises new students to", ["join a club or society early.", "take a course at the Language Centre.", "register for the debating society."], 0,
  "In your first month, join something. A club, a team, a society, anything.", "The debating society was his own choice, not his advice."),
]
P2_POOL = [(c, c) for c in 'ABCDEFGH']

# ---------------------------------------------------------------- Parte 3 (británico + EEUU): tutoría de tesis
P3_TURNS = [
 ('bf_isabella', "Hello, Dr Mensah. Thank you for finding the time. I wanted to talk through my dissertation before I start collecting my data."),
 ('am_adam', "Of course, Priya. Come in and sit down. Remind me of the topic. I know it concerned shopping, but we spoke about it so long ago."),
 ('bf_isabella', "Yes. I want to find out whether background music affects how much shoppers spend in supermarkets. There's quite a lot of research on restaurants and bars, but much less on ordinary food shops."),
 ('am_adam', "That's a fair gap in the literature. Now, you proposed three kinds of music in your plan. Is that still your intention?"),
 ('bf_isabella', "Not exactly. The three were slow, fast and no music, but I realised that with only one store I would need three separate weeks, and conditions might change in between. So I've decided to use two stores instead, and compare slow music with no music."),
 ('am_adam', "Two conditions are easier to analyse, certainly. Which stores?"),
 ('bf_isabella', "The two branches of the same chain, one in Eastfield and one in Hallam. They're about the same size and are in similar neighbourhoods, and the manager has agreed that I can change the music in one of them."),
 ('am_adam', "The manager agreed? That's an achievement. Many students are refused. How did you persuade them?"),
 ('bf_isabella', "I said that I'd give them a copy of the results. I think they're hoping the music will increase sales."),
 ('am_adam', "Which is a reason to be careful about bias. You must make sure you don't tell the shoppers which music they're supposed to be affected by. Now, what will you measure?"),
 ('bf_isabella', "My first idea was the amount spent, but the store won't give me the till figures for individual customers, because of data protection. So instead I'm going to count the number of items in each shopper's basket as they leave. I'll stand near the exit with a clicker."),
 ('am_adam', "That sounds practical, though I'd think about whether items is the best measure. A customer buying twenty packets of cheap pasta isn't the same as one buying a single expensive cheese."),
 ('bf_isabella', "That's true. I could also record whether each person had a basket or a trolley, because a trolley suggests a bigger shop."),
 ('am_adam', "Good. Now, timing. When will you observe?"),
 ('bf_isabella', "On weekday afternoons, between two and five, for four weeks. Weekends are much busier, and the customers are different, so I'm leaving those out."),
 ('am_adam', "Fine, but do mention that limitation in your report. Now the ethics form. Have you submitted it?"),
 ('bf_isabella', "Not yet. I was going to send it today, but I wasn't sure whether I need consent from every shopper, as I won't be recording any personal details."),
 ('am_adam', "If you're only counting, and no one is identifiable, then you don't need individual consent, but the committee will want a notice at the entrance. Put that in the form. And I'd like you to run a short pilot first."),
 ('bf_isabella', "A pilot? I'm worried that I'll run out of time."),
 ('am_adam', "A single afternoon would be enough. It will tell you whether the counting method works, and whether you can do it by yourself, which I doubt. You may need a second person."),
 ('bf_isabella', "My flatmate has offered to help, in return for a coffee."),
 ('am_adam', "That's an excellent price. Once you have the data, the analysis will be simple. A comparison of averages between the two stores. But you must adjust for the difference in size of the two stores, and for the day of the week."),
 ('bf_isabella', "I'll do that in the statistics software. Is there anything else?"),
 ('am_adam', "Just the schedule. Start the pilot next Tuesday, send me the ethics form today, and let's meet again in a fortnight, once you've had a look at the pilot figures. If everything goes to plan, you can begin the main study in the first week of November."),
 ('bf_isabella', "That sounds good. Thank you, Dr Mensah. I feel much clearer about it now."),
]
P3_MC = [
 (21, "Why does Priya's research focus on supermarkets?", ["Supermarkets are easier to study than restaurants.", "Little research has been done on them.", "Her own shopping experience interested her."], 1,
  "There's quite a lot of research on restaurants and bars, but much less on ordinary food shops", None),
 (22, "Why did Priya decide to use two stores instead of one?", ["The manager would only allow two conditions.", "Conditions might change between weeks in one store.", "Three kinds of music were too expensive."], 1,
  "with only one store I would need three separate weeks, and conditions might change in between", "The manager agreed to change the music in one store; the number of conditions was Priya's decision."),
 (23, "Why will Priya count the items in baskets rather than record the amount spent?", ["It will give more accurate information.", "The store will not release customers' till figures.", "Customers refuse to say how much they spent."], 1,
  "the store won't give me the till figures for individual customers, because of data protection", None),
 (24, "What does Dr Mensah suggest about the pilot study?", ["She may need help with the counting.", "She should do it at the weekend.", "She should use a different store."], 0,
  "whether you can do it by yourself, which I doubt. You may need a second person", None),
]
P3_BODY = """# Dissertation plan
Two supermarket branches, in Eastfield and in {25}
Conditions compared: slow music and {26}
Measure: number of {27} in each shopper's basket
Observation period: weekday {28}, for four weeks
The ethics committee will want a {29} at the entrance
Main study to begin in the first week of {30}"""
P3_Q = [
 (25, ['Hallam'], 1, "the two branches of the same chain, one in Eastfield and one in Hallam"),
 (26, ['no music'], 2, "compare slow music with no music"),
 (27, ['items'], 1, "count the number of items in each shopper's basket"),
 (28, ['afternoons', 'weekday afternoons'], 1, "On weekday afternoons, between two and five"),
 (29, ['notice'], 1, "the committee will want a notice at the entrance"),
 (30, ['November'], 1, "begin the main study in the first week of November"),
]

# ---------------------------------------------------------------- Parte 4 (británico): conferencia
P4_TURNS = [('bm_lewis', t) for t in [
 "Good morning, everyone. This week's lecture is about microplastics in rivers. By that I mean fragments of plastic smaller than five millimetres, which are now found in almost every freshwater system that has been studied. I'll begin by explaining where they come from, then describe how scientists measure them, and finally talk about a study carried out on the river Ashby.",
 "There are two kinds of microplastic. Primary microplastics are made small on purpose, for example the tiny beads that were once added to cosmetics and toothpaste, or the pellets that factories use as raw material for making plastic goods. Secondary microplastics are produced when larger objects such as bottles and bags break down. Sunlight makes plastic brittle, and then the action of water and wind breaks it into pieces. Most of what is found in rivers is secondary.",
 "A third source, which surprised many scientists, is clothing. When synthetic fabrics such as polyester are washed, they release tiny fibres, and a single load of washing can release hundreds of thousands of them. Most treatment plants catch a large share of these, but the remainder passes through into rivers. Tyres are another important source, because the rubber wears away as vehicles drive along roads, and the dust is washed into the drains whenever it rains.",
 "How do we measure microplastics? The usual method is to pull a fine net through the water for a fixed time. The net has a mesh of about three hundred micrometres, so it catches particles above that size, but it will miss the smallest ones, and that is a serious limitation because the smallest pieces are the most numerous. After the sample is collected, it is treated with chemicals to dissolve the organic matter, such as leaves, and what remains is examined under a microscope. Each particle is then classified according to its shape, whether it is a fibre, a fragment or a bead, and its colour.",
 "Now, the study. A team from the University of Ashby took samples at twelve points along the river, from the source in the hills to the estuary, a distance of ninety kilometres. They expected the concentration of plastic to rise steadily as the river moved downstream. In fact, it did not. The highest concentration was found at a point only twenty kilometres from the source, just below a small town, and it was more than three times higher than at the estuary.",
 "The researchers had an explanation. The town's sewage works released treated water into the river at that point, and the water contained fibres from washing. Further downstream, the concentration fell because the river is wider and slower, so the particles sink and settle in the mud. In other words, the sediment on the riverbed is acting as a store, and when floods come, it can release a great deal of that plastic at once. After a flood in the spring, the team found that the concentration at the estuary had doubled.",
 "As for the types of plastic, fibres made up about sixty per cent of everything collected, and fragments about thirty per cent. Beads were rare, only a few per cent. That fits with what I said earlier about washing and the breakdown of larger items, and it suggests that the ban on microbeads in cosmetics, though welcome, will do little to solve the problem. The most common colour was blue, which probably reflects the colour of the clothes that people buy, although nobody has proved this.",
 "What are the effects? That is still being debated. Small animals such as water fleas and mayfly larvae eat the particles, and in the laboratory this reduces their growth. Whether the same thing happens in the wild is much less certain, because the concentrations are so much lower. There is also concern about chemicals that stick to the surface of the plastic, and that may enter the food chain, but so far this is a hypothesis rather than a proven fact.",
 "What can be done? The researchers made three recommendations. First, that treatment plants should install finer filters, which would cost money but would catch most of the fibres. Second, that clothes manufacturers should be encouraged to use fabrics that shed less. And third, that cities should do more to capture the dust from tyres before it enters the drains. Next week, we'll turn from rivers to the sea, and look at what happens to this plastic when it reaches the ocean. Thank you."]]
P4_BODY = """# Microplastics in rivers
Microplastics are pieces of plastic smaller than {31} millimetres
Secondary microplastics are made when large objects such as {32} break down
Washing synthetic clothes releases tiny {33}
Nets used to sample have a mesh of about {34} micrometres
The Ashby study covered a river {35} kilometres long
The highest concentration was found just below a {36}
The sediment on the riverbed acts as a {37}
After a spring flood, the concentration at the {38} had doubled
Blue was the commonest {39}
Recommendation: finer {40} at treatment plants"""
P4_Q = [
 (31, ['5', 'five'], 1, "fragments of plastic smaller than five millimetres"),
 (32, ['bottles', 'bags', 'bottles and bags'], 2, "larger objects such as bottles and bags break down"),
 (33, ['fibres', 'fibers'], 1, "they release tiny fibres"),
 (34, ['300', 'three hundred'], 1, "a mesh of about three hundred micrometres"),
 (35, ['90', 'ninety'], 1, "a distance of ninety kilometres"),
 (36, ['town', 'small town'], 2, "just below a small town"),
 (37, ['store'], 1, "the sediment on the riverbed is acting as a store"),
 (38, ['estuary'], 1, "the concentration at the estuary had doubled"),
 (39, ['colour', 'color'], 1, "The most common colour was blue"),
 (40, ['filters'], 1, "treatment plants should install finer filters"),
]
