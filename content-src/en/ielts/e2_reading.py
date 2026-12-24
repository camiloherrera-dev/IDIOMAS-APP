# -*- coding: utf-8 -*-
"""Examen 2 · Academic Reading. Textos y datos ORIGINALES e inventados (lugares, personas y cifras ficticios)."""

# ---------------------------------------------------------------- Texto 1 (párrafos A-F)
R1_TITLE = "Rebuilding a river: the beavers of Eskmoor"
R1 = [
 ("A", "Four hundred years ago the beaver disappeared from the rivers of this country. It was hunted for its dense fur, and for an oily substance from its body that was used in medicines and perfume, until the last animals were killed in the sixteenth century. The rivers, however, changed with it. Without beavers to build dams, the streams of the uplands ran faster and straighter, and the wet woodland that once lined them was cleared for grazing. In recent years, a number of ecologists have argued that bringing the animal back could repair some of that damage. The idea has aroused strong feelings on both sides. The question is more than a matter of sentiment. Wetlands of the kind that beavers create store carbon, filter pollution and support a wide range of species, and much of the country's wet woodland has gone. Those who favour reintroduction see the beaver as a cheap and tireless engineer, working without wages in places where people cannot easily work. Those who oppose it see an animal that will behave in ways that no one can fully control."),
 ("B", "The most closely studied attempt is in the valley of Eskmoor. In 2016 the Eskmoor Rivers Trust released two beaver families into a fenced area of twelve hectares of wooded valley. The Trust chose an enclosed site deliberately. A fence meant that the animals could be watched throughout, and that no neighbouring land would be affected while the effects were still unknown. The beavers set to work at once. By the end of the first year they had built four dams, and four years later there were twenty-one, forming a chain of ponds along the stream. Before the release, the Trust held more than thirty public meetings and consulted every landowner within ten kilometres of the valley, a step that its director later described as the most important part of the whole project."),
 ("C", "The most striking results concern water. Dams hold back water when it rains and release it slowly, and the Trust's instruments showed that during storms the peak flow of water leaving the site was thirty-four per cent lower than it had been before the beavers arrived. The effect was just as clear in dry weather. In the summer of 2022, when two nearby streams without beavers stopped flowing altogether, the Eskmoor stream continued to run, fed by water stored in the ponds. The ponds also trapped silt, which meant that the water leaving the site was visibly cleaner than the water entering it."),
 ("D", "Wildlife responded quickly. The ponds provided breeding places for frogs, and counts of frogspawn rose to three times their earlier level within three years. Dragonflies and damselflies benefited too: the number of species recorded on the site rose from nine to twenty-three. The change that worried some observers was the effect on fish, since a dam could in theory prevent trout from travelling upstream to spawn. In practice, surveys found that during periods of high water the fish were able to pass over or around the dams, and young trout were found in the ponds in larger numbers than in the unmodified stretches of the stream. Birds followed. Within five years the site had been visited by species of duck that had not been seen in the valley for decades, and a pair of otters began to use the ponds. Researchers caution that these are early results from a single small site, and that wildlife populations rise and fall for many reasons. Nevertheless, the trend has been consistent from one year to the next."),
 ("E", "Not everyone is persuaded. Farmers in other parts of the country have pointed out that a beaver pond can flood fields that are higher up the valley, and that beavers bring down trees, including ones that landowners value. They can also dig into riverbanks and weaken them. The Trust has tried to answer these worries in practical ways. Pipes fitted through some dams keep water levels below a set height, and individual trees that are worth protecting are wrapped in wire mesh, which beavers cannot chew through. Where a farmer's land is flooded by the animals, a compensation fund pays for the lost crop."),
 ("F", "The government is now considering whether to allow beavers to be released into the wild. Any licence is likely to depend on the consent of the landowners involved, and the process is expected to take at least ten years. Supporters stress that the approach is not expensive. Monitoring the Eskmoor site costs about £60,000 a year, which, according to one estimate, is a small fraction of the cost of building the flood barriers that would be needed to achieve the same reduction in peak flow downstream. Critics reply that the comparison ignores the cost of compensation, which will rise as the number of beavers grows."),
]
R1_INFO = [  # n, item, letter, evidence (Questions 1-5, paragraphs A-F, letters may repeat)
 (1, "a reason why the animals originally disappeared", 'A', "It was hunted for its dense fur, and for an oily substance from its body"),
 (2, "the number of dams that had been built after four years", 'B', "four years later there were twenty-one"),
 (3, "a comparison between streams with beavers and streams without them in a dry period", 'C', "two nearby streams without beavers stopped flowing altogether, the Eskmoor stream continued to run"),
 (4, "a description of a way of protecting valuable trees", 'E', "individual trees that are worth protecting are wrapped in wire mesh"),
 (5, "a comparison between the cost of the scheme and the cost of an alternative", 'F', "a small fraction of the cost of building the flood barriers"),
]
R1_POOL_PARA = [(c, f"Paragraph {c}") for c in 'ABCDEF']
R1_POOL_END = [
 ('A', "they hold back water during storms and release it slowly."),
 ('B', "it allowed the animals to be watched without affecting neighbouring land."),
 ('C', "during periods of high water they can pass over or around them."),
 ('D', "their land is flooded by beaver ponds."),
 ('E', "pipes have been fitted through some of the dams."),
 ('F', "the animals have damaged valuable trees."),
 ('G', "the ponds trap silt and clean the water."),
 ('H', "it stopped the animals from escaping onto farmland."),
]
R1_END = [  # n, stem, letter, evidence
 (6, "The Trust released the beavers into a fenced area because", 'B', "A fence meant that the animals could be watched throughout, and that no neighbouring land would be affected"),
 (7, "Dams reduce the risk of flooding downstream because", 'A', "Dams hold back water when it rains and release it slowly"),
 (8, "Trout are able to travel upstream because", 'C', "during periods of high water the fish were able to pass over or around the dams"),
 (9, "Farmers receive money from the Trust when", 'D', "Where a farmer's land is flooded by the animals, a compensation fund pays for the lost crop"),
]
R1_BODY = """# Complete the notes below.
Number of dams after four years: {10}
Reduction in peak flow during storms: {11} per cent
Fish found in larger numbers in the ponds: young {12}
Cost of monitoring the site each year: £{13}"""
R1_FILL = [
 (10, ['21', 'twenty-one', 'twenty one'], 1, "four years later there were twenty-one"),
 (11, ['34', 'thirty-four', 'thirty four'], 1, "thirty-four per cent lower"),
 (12, ['trout'], 1, "young trout were found in the ponds in larger numbers"),
 (13, ['60,000', '60000', 'sixty thousand'], 1, "costs about £60,000 a year"),
]

# ---------------------------------------------------------------- Texto 2
R2_TITLE = "Time by the railway"
R2 = [
 "In the first half of the nineteenth century, time in the kingdom of Valmora was a local matter. Each town set its clocks by the sun, so that noon came a few minutes earlier in the east of the country than in the west. A town fifty kilometres from its neighbour might be as much as eight minutes ahead of it. Nobody was troubled by this. People rarely travelled far, and the church clock was accepted as the final word on what the time was. A difference of a few minutes between one town and the next was too small to matter.",
 "The railways changed that. The Northern Valmoran Railway opened in 1839, running 140 kilometres between the cities of Carrow and Tennet. Its first timetables gave the departure times from each station in the local time of that station. A passenger who wanted to know when his train would reach Tennet therefore had to do arithmetic, and one who set his watch by the Carrow clock before leaving found on arrival that it was seventeen minutes wrong. Stationmasters kept several clocks on the wall and consulted a printed table of differences. Everyone agreed that this was tiresome, but for a decade nothing was done. The company's directors thought the matter beneath their attention. The timetables were printed in a hurry by a local firm, and the engineers who laid the track had little interest in how passengers would use them.",
 "What forced a change was an accident. In October 1851, two trains collided head-on near the village of Dunmere, on a stretch of single track. Eleven people died. The two stationmasters involved had been working to times that differed by nine minutes, and each had believed that the other train was not yet due. The inquiry blamed the lack of a common standard, and within a month the company had introduced a single 'railway time' for all its stations. A signal was sent each morning by telegraph from the observatory at Port Alder, and the stationmasters set their clocks to it. Within five years, nine out of ten railway companies in the country had followed the example.",
 "The towns were slower to give in. For a generation, many kept to their own time, and the result was a curious double life. In the town of Merrin, the clock on the church tower had two minute hands, one showing the time by the sun and one showing railway time. Shopkeepers advertised that their goods were sold 'by town time' or 'by train time', and a visitor was well advised to ask which was meant. Some people objected on principle, arguing that it was wrong to set the rhythm of daily life by the needs of a company. Others simply disliked change. The newspapers of the period were full of letters on the subject. One correspondent complained that the railway had stolen the morning from the town; another replied that anyone who had ever missed a train by a minute would think differently.",
 "The argument was settled by Parliament. In 1880 it passed the Standard Time Act, which declared the time shown by the railway clocks to be the legal time throughout the kingdom. The Act said nothing about how it would be enforced, and it seems to have been obeyed without much difficulty, because by then most people had already adopted the new time for themselves. The telegraph had made all this possible. Without it, a common time would have been out of the question, because the only way to carry a signal faster than a train was along a wire. Schools, factories and offices fell into line, and the habit of arriving at a fixed minute, rather than at some point in the morning, became part of ordinary life.",
 "Historians disagree about whether this was entirely a good thing. Some stress the practical benefits: travel became safer, trade became easier, and a shared time made it possible to organise things on a national scale. Others have argued that it came at a price. Workers who had once started the day when the light allowed were now fined for arriving a few minutes late, and the time on the factory clock, set by the owner, became a tool of control. Few historians would deny, however, that the habit of watching the clock is one of the most lasting legacies of the railway age.",
]
R2_TFNG = [
 (14, "Before the railways, people in Valmora were generally unconcerned about differences in time between towns.", 'T', "Nobody was troubled by this ... A difference of a few minutes ... was too small to matter."),
 (15, "The first timetables of the Northern Valmoran Railway used a single standard time.", 'F', "Its first timetables gave the departure times from each station in the local time of that station."),
 (16, "The collision at Dunmere was the worst railway accident in the history of Valmora.", 'N', "The text says eleven people died but does not say whether this was the worst accident."),
 (17, "The railway company introduced a single time soon after the Dunmere collision.", 'T', "within a month the company had introduced a single 'railway time'"),
 (18, "The clock in Merrin's church tower showed two different times.", 'T', "the clock on the church tower had two minute hands, one showing the time by the sun and one showing railway time"),
 (19, "A majority of members of Parliament opposed the Standard Time Act.", 'N', "The text says Parliament passed the Act but gives no information about how members voted."),
 (20, "All historians agree that standard time was good for workers.", 'F', "Others have argued that it came at a price. Workers ... were now fined for arriving a few minutes late"),
]
R2_BODY = """# Complete the summary below.
Before the railways, towns set their clocks by the {21}. The railway timetable was confusing because times were given in the local time of each {22}.
After the collision at Dunmere, a signal was sent every morning by {23} from an observatory.
Many towns kept their own time for a generation, but in 1880 {24} made railway time the legal time.
Critics of the change claim that the factory clock became a tool of {25}, while supporters point out that travel became {26}."""
R2_FILL = [
 (21, ['sun'], 1, "Each town set its clocks by the sun"),
 (22, ['station'], 1, "in the local time of that station"),
 (23, ['telegraph'], 1, "A signal was sent each morning by telegraph from the observatory at Port Alder"),
 (24, ['Parliament'], 1, "The argument was settled by Parliament"),
 (25, ['control'], 1, "became a tool of control"),
 (26, ['safer'], 1, "travel became safer"),
]

# ---------------------------------------------------------------- Texto 3
R3_TITLE = "Spacing out: why cramming fails"
R3 = [
 "Ask students how they prepare for an examination and most will describe the same routine: a long session of reading and re-reading the night before, fuelled by coffee. The method is so common that it has acquired a name, and teachers who disapprove of it rarely stop to ask why it persists. The answer, I suspect, is that cramming works, up to a point. The problem is that the point is a very short distance away, and most students do not realise that they have passed it.",
 "The first systematic study of forgetting was carried out in the 1880s by the German psychologist Hermann Ebbinghaus, who spent months memorising lists of meaningless syllables and testing himself at intervals. He found that forgetting follows a regular pattern. Most of what is learned is lost within the first day or two, after which the loss slows down. More important, he found that every time he reviewed the material, the curve became flatter, so that it took longer to forget it again. Reviewing a little, at the right moments, did more than reviewing a lot all at once. Although his only subject was himself, the pattern has been confirmed many times since, in experiments with thousands of participants and with material ranging from foreign vocabulary to anatomy.",
 "A modern version of the experiment was carried out by Dr Lena Hoffmann at Northvale University. She asked 240 students to learn sixty items of vocabulary in an unfamiliar language. Half of them studied for three hours in a single session. The other half spent the same three hours, but divided it into six half-hour sessions spread over three weeks. When both groups were tested the following day, the result favoured the crammers, who averaged 83 per cent, against 79 per cent for the others. The students had not been told that a second test would take place, so they had no reason to review the words in the intervening weeks. A month later, the picture was reversed. The group who had spaced their study remembered 71 per cent of the words, while the crammers remembered only 38 per cent.",
 "Why does spacing work so well? The usual explanation is that retrieving something from memory is itself a form of learning. When a student reads a page for the third time in an evening, the words are fresh and the effort is small. When the same page is reviewed a week later, the student has to struggle to recall it, and this struggle strengthens the memory. The psychologist Robert Bjork has called such struggles 'desirable difficulties', because they make learning feel harder while making it last longer.",
 "That, I think, is the heart of the problem. Students judge how well they are learning by how easy it feels, and easy study is almost always poor study. In one survey, nearly three-quarters of the students asked said that re-reading was one of their most effective methods, and fewer than one in five used any form of self-testing. It is not stupidity that makes them choose this way. Re-reading creates a pleasant sense of familiarity, and familiarity is easily mistaken for knowledge. Schools, which rarely explain how memory works, do little to correct the mistake. Teachers, for their part, are under pressure to cover the syllabus, and revisiting old topics can feel like a luxury. Yet a syllabus that is covered once and never returned to is, in effect, a syllabus that will be forgotten.",
 "None of this means that spacing is a magic cure. The best gap between sessions depends on how long the student needs to remember the material: to remember something for a week, a gap of a day or two is about right, while a gap of several weeks suits material that must last for a year. Nor will an app solve the problem on its own. Many of the programs now sold to students schedule reviews automatically, but a student who flips through the cards without making an effort to recall the answers has simply found a more elegant way of re-reading. The tool matters less than the habit, and the habit would be easier to form if every school taught it. That would cost very little, and the potential gain is large.",
]
R3_YN = [
 (27, "The writer believes that cramming is of no use at all.", 'F', "cramming works, up to a point"),
 (28, "The writer thinks that teachers should ask more often why students cram.", 'T', "teachers who disapprove of it rarely stop to ask why it persists"),
 (29, "The writer considers Ebbinghaus's experiments to have been poorly designed.", 'N', "The writer describes Ebbinghaus's method and findings but does not evaluate the design."),
 (30, "The writer blames students' lack of intelligence for their poor study habits.", 'F', "It is not stupidity that makes them choose this way."),
 (31, "The writer believes that apps are the best way of helping students to space their study.", 'F', "Nor will an app solve the problem on its own ... The tool matters less than the habit"),
]
R3_MC = [
 (32, "What did Ebbinghaus discover about reviewing material?", ["Reviewing is more useful after the first day than before it.", "Each review makes the memory fade more slowly.", "Reviewing many times in one day gives the best result."], 1,
  "every time he reviewed the material, the curve became flatter, so that it took longer to forget it again", None),
 (33, "What happened in Dr Hoffmann's study when students were tested the day after learning?", ["Those who had crammed scored slightly higher.", "Both groups scored the same.", "Those who had spaced their study scored much higher."], 0,
  "the result favoured the crammers, who averaged 83 per cent, against 79 per cent", None),
 (34, "According to Bjork, 'desirable difficulties' are useful because they", ["make the material seem more interesting.", "help memories to last longer.", "allow students to study for fewer hours."], 1,
  "they make learning feel harder while making it last longer", None),
 (35, "What does the writer say about re-reading?", ["Many students choose it because it makes them feel that they know the material.", "Many students avoid it because it takes too long.", "Teachers encourage it because it is quick to supervise."], 0,
  "Students judge how well they are learning by how easy it feels ... nearly three-quarters ... said that re-reading was one of their most effective methods", "Teachers are not said to recommend it."),
]
R3_BODY = """Feature | Detail
Ebbinghaus's material | Lists of {36} syllables
Students in Hoffmann's study | {37} in total
Length of the spaced study period | {38} weeks
Crammers' recall after a month | {39} per cent
Gap suited to material needed for a year | Several {40}"""
R3_FILL = [
 (36, ['meaningless', 'meaningless syllables'], 1, "lists of meaningless syllables"),
 (37, ['240'], 1, "She asked 240 students"),
 (38, ['three', '3'], 1, "six half-hour sessions spread over three weeks"),
 (39, ['38'], 1, "the crammers remembered only 38 per cent"),
 (40, ['weeks'], 1, "a gap of several weeks suits material that must last for a year"),
]

# ---------------------------------------------------------------- Writing y Speaking
W1 = ("The graph below shows the number of visitors to three museums in the city of Marlow between 2000 and 2020.\n\n"
      "Summarise the information by selecting and reporting the main features, and make comparisons where relevant.\n\nWrite at least 150 words. (Suggested time: 20 minutes.)")
W2 = ("Some people believe that museums and art galleries should be free for everyone. Others think that visitors should pay an entrance fee.\n\n"
      "Discuss both views and give your own opinion.\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience.\n\nWrite at least 250 words. (Suggested time: 40 minutes.)")
S1 = ["Let's talk about your home town. What is it best known for?",
      "Do you enjoy cooking? Why or why not?",
      "How do you usually keep in touch with your friends?",
      "Tell me about a time of day when you feel most productive.",
      "Do you prefer to travel alone or with other people? Why?",
      "How important is it for you to keep fit?"]
S2 = ("Describe a skill that you learned as an adult.", ["what the skill is", "how you learned it", "how long it took you"], "and explain how useful this skill has been for you.")
S3 = ["Why do some people find it easier to learn new skills than others?",
      "Do you think that schools should spend more time teaching practical skills?",
      "How has technology changed the way adults learn?",
      "Is it better to be good at one thing or to know a little about many things?"]
