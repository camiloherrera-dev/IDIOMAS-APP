# -*- coding: utf-8 -*-
"""Examen 2 · Listening. Guiones y preguntas ORIGINALES (personas, lugares y datos inventados).
Acentos: P1 EEUU, P2 británico, P3 mixto (británico + EEUU), P4 EEUU."""
from e1_listening import VOICES

NAMES = {'am_michael': 'Clerk', 'af_heart': 'Customer', 'bm_daniel': 'Manager', 'bf_isabella': 'Hannah', 'am_adam': 'Ravi', 'bm_george': 'Lecturer'}

# ---------------------------------------------------------------- Parte 1 (EEUU)
P1_TURNS = [
 ('am_michael', "Greenway Cycle Hire, good morning. Daniel speaking."),
 ('af_heart', "Hi there. I'd like to book some bikes for a weekend trip, if you have any available. It would be for the second weekend in June."),
 ('am_michael', "I think we can help with that. Can I take a name first?"),
 ('af_heart', "Yes, it's Linda Okafor."),
 ('am_michael', "Could you spell the surname for me?"),
 ('af_heart', "Sure. O, K, A, F, O, R."),
 ('am_michael', "Thanks, Linda. And a contact number, in case we need to reach you?"),
 ('af_heart', "My mobile is oh seven seven double oh, nine double oh, four two nine."),
 ('am_michael', "Four two nine."),
 ('af_heart', "Oh, sorry, I've got that wrong. It ends in four two seven."),
 ('am_michael', "Four two seven. Got it. Now, how many bikes would you like?"),
 ('af_heart', "Three. There's me, my husband and our daughter. Oh, hold on, my brother has just said he'd like to come too, so make it four, please."),
 ('am_michael', "Four. Is your daughter a young child? We have smaller bikes for children."),
 ('af_heart', "She's eleven, so she'll need a child's bike, yes. But for the three adults I wanted to ask your advice. What types of bike do you have?"),
 ('am_michael', "We've got ordinary hybrid bikes, mountain bikes and electric bikes. It depends on where you're going."),
 ('af_heart', "We were thinking of hybrids, but the route has some long hills, and my husband had an operation on his knee last year. So I suppose electric would be better, even though they cost more."),
 ('am_michael', "If there are hills, I'd definitely go electric. The price is twenty-eight pounds a day in the high season, but the high season doesn't start until the first of July, so for the second weekend in June it's twenty-two pounds a day."),
 ('af_heart', "That's much better than I expected. And the child's bike?"),
 ('am_michael', "That's a plain hybrid, eighteen pounds a day. Now, there's also a deposit. It used to be fifty pounds per bike, but we reduced it this year, so it's forty pounds for each bike. You get it back when you return the bikes undamaged."),
 ('af_heart', "That's fine."),
 ('am_michael', "Where are you planning to go?"),
 ('af_heart', "We want to cycle from here to Millford, stay overnight, and come back on Sunday."),
 ('am_michael', "There are three ways to do it. The road is shortest, but I wouldn't recommend it, because it's very busy at weekends. The canal towpath is pretty, but it's long, and some of the surface is rough. The best option is the old railway path. It's quiet and almost completely flat, apart from a steep stretch just before you reach Millford, where the electric bikes will really help."),
 ('af_heart', "Then the railway path it is. We'd have to be on the road early, I suppose."),
 ('am_michael', "We open at eight, but most people collect their bikes at nine thirty on Saturday morning."),
 ('af_heart', "We're driving over from Kingsford, so nine thirty might be a bit tight. Could we collect them at ten?"),
 ('am_michael', "Ten is fine, though I'd advise you not to leave it any later than that. The path gets busy by the middle of the day."),
 ('af_heart', "Understood. Ten it is."),
 ('am_michael', "Do you need anything for your luggage? We can supply panniers, which are the bags that fit on either side of the back wheel, or you can have a basket for the front."),
 ('af_heart', "We'll be carrying clothes for two nights, so panniers would be best. We have our own helmets, so we won't need those."),
 ('am_michael', "No problem. Last thing: I'll need to see some photo identification when you collect the bikes, either a passport or a driving licence."),
 ('af_heart', "I haven't got my driving licence at the moment, because it's being renewed. So I'll bring my passport."),
 ('am_michael', "Perfect. I'll email you a confirmation this afternoon. Thank you for calling, Linda, and have a good trip."),
 ('af_heart', "Thanks very much. Goodbye."),
]
P1_BODY = """# Greenway Cycle Hire: booking form
Surname: {1}
Mobile: 07700 900 {2}
Number of bikes: {3}
Type of bike for adults: {4}
Price per day (adult bike): £{5}
Deposit per bike: £{6}
Route: along the old {7} path
Collection time on Saturday: {8} am
Also hire: {9}
Photo ID needed: a {10}"""
P1_Q = [
 (1, ['Okafor'], 1, "O, K, A, F, O, R"),
 (2, ['427'], 1, "she corrects herself: It ends in four two seven"),
 (3, ['4', 'four'], 1, "make it four, please (she first said three)"),
 (4, ['electric', 'electric bikes'], 2, "I suppose electric would be better (she first thought of hybrids)"),
 (5, ['22'], 1, "for the second weekend in June it's twenty-two pounds a day (twenty-eight is the high-season price)"),
 (6, ['40'], 1, "it's forty pounds for each bike (it used to be fifty)"),
 (7, ['railway', 'rail'], 1, "The best option is the old railway path; she chooses it"),
 (8, ['10', '10.00', '10:00', '10 am', 'ten'], 2, "Could we collect them at ten? ... Ten it is"),
 (9, ['panniers'], 1, "so panniers would be best"),
 (10, ['passport'], 1, "I'll bring my passport (her driving licence is being renewed)"),
]

# ---------------------------------------------------------------- Parte 2 (británico, monólogo)
P2_TURNS = [('bm_daniel', t) for t in [
 "Good evening, everyone, and welcome to the open evening at Eastgate Leisure Centre. I'm Martin Hale, the centre manager, and I'd like to spend the next few minutes telling you what has changed since we reopened, and what we can offer you.",
 "Most of you will know that we were closed for almost a year. People often assume we were extending the building, and we did add some new changing rooms, but that was a small job. The real reason was the roof over the main pool. Engineers found that the old roof was no longer safe, so it had to be replaced completely, and that couldn't be done while people were swimming underneath it.",
 "Now, membership. There are two kinds. Standard membership is thirty-four pounds a month, and you can use everything at the centre as often as you like. Flexi membership costs eighteen pounds a month, and it includes eight visits. Some people think Flexi is for people who work shifts, but that isn't really what it's designed for. It suits anyone who comes once or twice a week, because you won't be paying for visits you never make. If you expect to come more often than that, Standard is better value.",
 "There's normally a joining fee of twenty-five pounds, but anyone who signs up before the end of this month won't have to pay it. We also offer a free personal session with a trainer, but that's only for people who take out a year's membership in one payment, so it doesn't apply to everyone. And members can bring a guest for free once a month, which is useful, but that's a benefit for people who've already joined.",
 "A word about getting here. We have a car park behind the building. The first two hours are free for everyone, and members can stay for four hours. There's no need to pay by app, as the machine takes coins and cards, so you can't be caught out. We'd still encourage you to cycle or walk if you can, because the car park does fill up on Saturday mornings.",
 "Safety in the pool is taken very seriously. Children under eight must always be accompanied in the water by an adult. They don't have to pass a swimming test, and armbands are allowed but not compulsory. Older children can swim on their own once they've shown a lifeguard that they can swim twenty-five metres.",
 "Now let me run through the classes, because the timetable has changed. Our aqua aerobics class used to be on Mondays, but it has moved to Tuesday evenings, because the new boxing fitness class has taken the Monday slot. Boxing fitness is very popular, so please book early. The beginners' swimming course for adults is on Thursday evenings. If you've always wanted to learn, this is a friendly group, and nobody will be watching you.",
 "On Wednesdays we've started something rather different, which is walking football. It's a slower version of the game, and it's aimed at people over fifty. Some have not played for thirty years, and they're having a great time. Yoga was on the programme on Fridays, but we've had to cancel it for this term because the instructor has left, and we hope to bring it back in January.",
 "Finally, the weekend. On Saturday mornings we run a climbing session for families, on the new wall in the sports hall, with equipment provided. Children from six upwards can join with a parent. Sunday is a quieter day, and we use it for private hire, such as children's parties.",
 "If you'd like to join tonight, my colleagues at the front desk can set you up in a few minutes. Thank you very much for coming, and I hope to see you in the pool."]]
P2_MC = [
 (11, "The centre was closed last year because", ["new changing rooms were being built.", "the roof of the main pool had to be replaced.", "the heating system had broken down."], 1,
  "The real reason was the roof over the main pool", "The new changing rooms were only 'a small job'."),
 (12, "According to the manager, Flexi membership is best for people who", ["visit once or twice a week.", "work shifts.", "live outside the town."], 0,
  "It suits anyone who comes once or twice a week", "He says it isn't really designed for shift workers."),
 (13, "People who join before the end of the month will", ["not pay a joining fee.", "receive a free personal session.", "be able to bring a guest."], 0,
  "anyone who signs up before the end of this month won't have to pay it", "The free session is for annual payers; the guest is for existing members."),
 (14, "What does the manager say about the car park?", ["Visitors must pay using an app.", "Members can stay longer without paying.", "It never fills up."], 1,
  "The first two hours are free for everyone, and members can stay for four hours", "Payment is by coins or cards, and it does fill up on Saturday mornings."),
 (15, "Children under eight in the pool must", ["pass a swimming test.", "wear armbands.", "be with an adult in the water."], 2,
  "Children under eight must always be accompanied in the water by an adult", "They don't have to pass a test, and armbands are optional."),
]
P2_POOL = [('A', "Monday"), ('B', "Tuesday"), ('C', "Wednesday"), ('D', "Thursday"), ('E', "Friday"), ('F', "Saturday")]
P2_MATCH = [
 (16, "Aqua aerobics", 'B', "it has moved to Tuesday evenings"),
 (17, "Beginners' swimming for adults", 'D', "The beginners' swimming course for adults is on Thursday evenings"),
 (18, "Boxing fitness", 'A', "the new boxing fitness class has taken the Monday slot"),
 (19, "Walking football", 'C', "On Wednesdays we've started ... walking football"),
 (20, "Family climbing", 'F', "On Saturday mornings we run a climbing session for families"),
]

# ---------------------------------------------------------------- Parte 3 (británico + EEUU)
P3_TURNS = [
 ('bf_isabella', "Hi, Ravi. Have you got a few minutes to plan our presentation on wave energy? We've only got a week."),
 ('am_adam', "Sure. Where should we start? I'm still not completely clear why you suggested wave energy and not solar power."),
 ('bf_isabella', "Everybody does solar. And my uncle was a fisherman, so I've always been curious about the sea. But what really decided it was reading that the technology is about thirty years behind wind power, and I wanted to find out why."),
 ('am_adam', "That's an interesting angle. So the main question for the presentation is why it hasn't taken off."),
 ('bf_isabella', "Exactly. I think the answer has three parts. Cost, reliability and the effect on the environment."),
 ('am_adam', "I'd put reliability first. I found an article about a wave device that was installed off the north coast. It was destroyed by a storm in its first winter. The engineers had tested it in a tank, but they hadn't allowed for waves that big."),
 ('bf_isabella', "That's a good case study. Actually, I'd rather use the one from the south-west, because there's a lot more data on it, and it ran for four years. We could compare the two."),
 ('am_adam', "Okay, but I'd like to keep the north coast one as a short example. It makes the point quickly."),
 ('bf_isabella', "Fine. Now, what do we say about cost?"),
 ('am_adam', "I read that a unit costs roughly three times as much as a wind turbine for the same output. But the price should come down if more are built. Wind power did exactly that."),
 ('bf_isabella', "True, though I'm not sure the comparison is fair. A turbine can be built in a factory and driven to the site. Wave devices have to be anchored in rough water, which is expensive and dangerous."),
 ('am_adam', "Good point. I suppose we can say both things and leave the audience to decide."),
 ('bf_isabella', "Right. And on the environment, I looked at the research on marine life. I thought the main worry would be the noise, because noise harms whales, but the studies say the devices are quiet. The worry is the cables on the seabed, which can tangle with fishing nets."),
 ('am_adam', "That's where your uncle's experience could come in. You could ask him what fishermen think."),
 ('bf_isabella', "I'd thought of that. He's retired, but I'll phone him this weekend."),
 ('am_adam', "Great. Now, the structure. How long have we got?"),
 ('bf_isabella', "Fifteen minutes in total, and then five minutes for questions. Dr Okonjo said she doesn't mind how we divide it, so long as both of us speak for about the same time."),
 ('am_adam', "So I'll do the introduction. I'm good at getting people's attention. I thought I'd start with a short video of a big wave hitting a sea wall."),
 ('bf_isabella', "Yes, that would work. I'm happy to leave that to you. And the explanation of how the devices actually work, I think I should do that, because I had to learn it for my physics module, and I've got a diagram that I drew."),
 ('am_adam', "Perfect. Then the case studies, the north coast and the south-west. I'll take the storm one and you take the south-west one, since you've found the data."),
 ('bf_isabella', "Agreed. The costs section is the hardest, because the figures vary so much between sources. I suggest we do that together, and one of us can talk while the other points to the graph."),
 ('am_adam', "That sounds sensible. And the conclusion?"),
 ('bf_isabella', "I'd say we both do it. I'll summarise the three problems, and you can say what you think the future is. That way it ends on your opinion, which is more interesting than mine."),
 ('am_adam', "Thanks, I think. What about the slides? Who's going to make them?"),
 ('bf_isabella', "I'll set up the template tonight, and we can both add to it. The thing I'm worried about is the practice. Last time we ran out of time at the end."),
 ('am_adam', "That was because I spoke for too long on my part. I'll time myself this time."),
 ('bf_isabella', "Let's do a run-through on Thursday, then, in the library, and ask Dr Okonjo for feedback on Friday."),
 ('am_adam', "Sounds like a plan. I'll send you the video link this evening."),
]
P3_MC = [
 (21, "What finally made Hannah choose wave energy as the topic?", ["Her uncle worked at sea.", "Other students were doing solar power.", "The technology is far less developed than wind power."], 2,
  "what really decided it was reading that the technology is about thirty years behind wind power", "Her uncle and the popularity of solar are background reasons only."),
 (22, "Why did Hannah want to use the south-west project as the main case study?", ["It was in operation for longer.", "It was more successful.", "More information about it was available."], 2,
  "there's a lot more data on it, and it ran for four years", "It did run for four years, but she gives the amount of data as her reason."),
 (23, "What do the students decide about the north coast example?", ["They will leave it out.", "They will include it briefly.", "They will compare it in detail with the south-west one."], 1,
  "I'd like to keep the north coast one as a short example", None),
 (24, "What does Hannah say about comparing the cost of wave and wind power?", ["The figures are the same for both.", "The comparison may not be fair.", "Wave power will soon be cheaper."], 1,
  "I'm not sure the comparison is fair", None),
 (25, "What environmental problem does Hannah say is most serious?", ["Noise harming whales.", "Damage to fishing nets from cables.", "Pollution from the anchors."], 1,
  "The worry is the cables on the seabed, which can tangle with fishing nets", "She expected noise to be the main worry, but the studies say the devices are quiet."),
]
P3_POOL = [('A', "Hannah"), ('B', "Ravi"), ('C', "Both of them")]
P3_MATCH = [
 (26, "Introduction", 'B', "So I'll do the introduction ... I'm happy to leave that to you"),
 (27, "How the devices work", 'A', "the explanation of how the devices actually work, I think I should do that"),
 (28, "Case study of the north coast device", 'B', "I'll take the storm one"),
 (29, "Costs", 'C', "I suggest we do that together"),
 (30, "Conclusion", 'C', "I'd say we both do it"),
]

# ---------------------------------------------------------------- Parte 4 (EEUU)
P4_TURNS = [('am_michael', t) for t in [
 "Good morning. Today's lecture is about green roofs, which are roofs covered with soil and plants, and the part they can play in keeping our cities cooler. I'll start with the problem they are meant to solve, then describe how a green roof is built, and finally look at what a recent study found.",
 "The problem is known as the urban heat island effect. On a summer night, the centre of a large city can be several degrees warmer than the countryside around it. There are two main causes. The first is the materials that cities are built from. Dark surfaces such as asphalt and roof tiles absorb heat from the sun all day and release it slowly during the night. The second is the lack of plants. A tree or a lawn cools the air by releasing water vapour, and a large tree can release as much as four hundred litres a day. A city with few of them loses that effect.",
 "The consequences are not just a matter of comfort. In a heatwave, hot nights are especially dangerous for elderly people, because their bodies don't get the chance to recover. In last summer's heatwave, electricity demand in the city rose by twelve per cent, since more people switched on air conditioning, and that in turn adds to the problem, because air conditioners push hot air out into the street.",
 "So what is a green roof? In its simplest form, it has four layers. At the bottom is a waterproof membrane, to protect the building. Above that is a layer which drains away extra water, then a layer of soil, which engineers call the growing medium, and finally the plants. For a light roof, it's usually a mixture of low plants such as sedum, a type of succulent, which needs very little water. This kind of roof is thin, and only about ten centimetres deep. A deeper roof, with up to a metre of soil, can support shrubs, and even small trees, but it's much heavier, and the building must be strengthened to carry it.",
 "How do green roofs cool a city? In three ways. Firstly, plants shade the roof, so the surface doesn't heat up as much. Secondly, as I said before, they release water vapour, which cools the air. And thirdly, the soil acts as insulation, so that less heat passes through the roof into the rooms below. The same insulation works in winter too, keeping heat inside, so there are savings on heating as well, about eight per cent in the Marlow buildings.",
 "Let me describe a study from the city of Marlow, which has been fitting green roofs since two thousand and twelve. Researchers placed temperature sensors on twelve buildings, six with green roofs and six with conventional ones. On the hottest day of the summer, the surface of a conventional roof reached sixty-eight degrees Celsius. The surface of a green roof only reached thirty-one. Inside, the top floor of a building with a green roof was on average three degrees cooler.",
 "The effect on the air was smaller, but still measurable. When a single building has a green roof, the change in the street below is almost nothing. But the researchers calculated that if forty per cent of the roofs in a district were green, the air temperature at street level would fall by about one degree. That doesn't sound like much, but it's enough to reduce the number of very hot nights.",
 "The researchers also looked at rainwater. A conventional roof sends water straight into the drains, and in a storm this can overload the sewers. A green roof holds the rain, and the plants use some of it. They found that green roofs kept about half of the rain that fell on them, and released the rest slowly.",
 "However, green roofs have disadvantages. The first is cost. Installing one costs roughly twice as much as a normal roof, though it lasts longer, because the plants protect the membrane from sunlight. The second is maintenance. Even sedum roofs need weeding and checking twice a year, and in a dry summer they may need watering. Finally, not every building can carry the weight.",
 "For that reason, many cities now offer grants to building owners. In Marlow, the council pays a third of the cost, and the number of green roofs has doubled in five years. Next week, I'll look at a different approach to the same problem: planting street trees. Thank you."]]
P4_BODY = """# Green roofs and the urban heat island
Dark surfaces such as {31} store heat and release it at night
A large tree can release up to {32} litres of water a day
Electricity demand rose by {33} per cent in last summer's heatwave
A thin green roof is mostly planted with {34}, and is about ten centimetres deep
Winter heating savings in the Marlow buildings: about {35} per cent
Marlow study: surface temperature of a green roof on the hottest day reached {36} degrees
If {37} per cent of roofs in a district were green, street temperature would fall by about one degree
Green roofs kept about half of the {38} that fell on them
Even sedum roofs need weeding {39} a year
Marlow council pays a {40} of the cost of installing a green roof"""
P4_Q = [
 (31, ['asphalt', 'roof tiles', 'tiles'], 2, "Dark surfaces such as asphalt and roof tiles absorb heat from the sun all day and release it slowly during the night"),
 (32, ['400', 'four hundred'], 1, "a large tree can release as much as four hundred litres a day"),
 (33, ['12', 'twelve'], 1, "electricity demand in the city rose by twelve per cent"),
 (34, ['sedum'], 1, "low plants such as sedum"),
 (35, ['8', 'eight'], 1, "savings on heating as well, about eight per cent"),
 (36, ['31', 'thirty-one', 'thirty one'], 1, "The surface of a green roof only reached thirty-one (a conventional roof reached sixty-eight)"),
 (37, ['40', 'forty'], 1, "if forty per cent of the roofs in a district were green, the air temperature at street level would fall by about one degree"),
 (38, ['rain', 'rainwater', 'rain water'], 1, "green roofs kept about half of the rain that fell on them"),
 (39, ['twice', '2 times', 'two times', 'twice a year'], 1, "Even sedum roofs need weeding and checking twice a year"),
 (40, ['third', 'a third', '1/3', 'one third'], 1, "the council pays a third of the cost"),
]
