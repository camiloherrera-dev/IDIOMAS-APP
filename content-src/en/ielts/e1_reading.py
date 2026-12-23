# -*- coding: utf-8 -*-
"""Examen 1 · Academic Reading. Textos y datos ORIGINALES e inventados (personas, instituciones y cifras ficticias)."""

# ---------------------------------------------------------------- Texto 1
R1_TITLE = "The case for the shorter working week"
R1 = [
 "For most of the twentieth century, the length of the working week was one of the most contested questions in industrial economies. The forty-hour week, now taken for granted in many countries, was introduced only after decades of campaigning, and many employers at the time predicted that it would ruin their businesses. Today a new version of the same argument is under way, this time about whether the five-day week itself has outlived its usefulness.",
 "The most widely discussed experiment was organised by the Almeida Institute, an independent research body. In 2022 it persuaded sixty-one companies in the country of Norland to move to a four-day week without any reduction in pay. The firms, which ranged from a software developer to a chain of bakeries, employed about 2,900 people between them. Taking part was voluntary, and the companies were free to decide how to arrange the extra day off. Most chose to close on Fridays, but a minority gave staff a rota of different days so that customers could always be served.",
 "The results were collected over twelve months. Researchers judged productivity not by the hours people spent at work but by revenue per employee, and compared it with the figures for the previous year. In forty-four of the companies, revenue per employee rose; in nine it stayed about the same, and in eight it fell. Absence through illness dropped by roughly a quarter. Staff turnover, which had been a serious problem for the software firms in particular, fell by almost a third. Employees reported lower levels of stress and said they were more likely to stay with their employer, although several also said that the four days had become more intense than the five had been.",
 "The most successful firms did more than rearrange the calendar. Several introduced 'focus hours', a period each morning when staff neither answered messages nor attended meetings, and one bakery chain moved its bulk baking to the start of the week so that two shifts, rather than three, covered the busiest days. A few managers admitted that their first weeks were chaotic and that they needed several months to find a routine that worked. Others reported that fewer decisions were left to the last minute, because deadlines now had to be planned further ahead.",
 "Economists have offered several explanations. One is that people work with greater concentration when they know that their time is limited: meetings become shorter and fewer emails are sent. A second is that a long working week brings diminishing returns. After about six hours of concentrated work, most people's output falls sharply, so the final hours of a nine-hour day add very little. A third is that rested employees make fewer mistakes, and mistakes are expensive to put right. Dr Ines Valcourt, who led the analysis, cautions, however, that none of these effects is automatic. 'Companies that simply removed a day without changing how people worked saw no benefit,' she says.",
 "Critics raise three objections. First, the firms chose themselves. Employers willing to volunteer for such a trial were probably well managed already, and may have been more open to change than a typical company. Second, the experiment covered only offices, small shops and workshops. In hospitals, schools and factories, output depends directly on how many hours staff are present, and the problems would be very different. Norland's health ministry has said that it has no plans to try the arrangement in hospitals. Third, a small number of workers reported that they had worked extra hours at home to meet their targets, which would defeat the purpose of the scheme.",
 "The trial also left some questions unanswered. Because it lasted only a year, nobody can say whether the gains would continue once the novelty wore off. Many of the companies were small, and it is not clear how the arrangement would work for a firm with thousands of staff and several layers of management. There is, too, a question of fairness. Employees in jobs that cannot be compressed, such as those who care for patients, may reasonably ask why their colleagues in offices should enjoy more free time than they do.",
 "Nevertheless, the findings have had an influence. By the end of the trial, fifty-six of the sixty-one firms had decided to continue with the four-day week, and a further group of companies had applied to join a second trial. The government of Norland has not changed the law, but it has set up a working group to examine whether tax incentives could encourage employers to try shorter weeks. Valcourt herself believes that the future is likely to be gradual. 'We shouldn't imagine that every employer will switch overnight,' she says. 'More likely, some sectors will move first and others will follow if the evidence continues to hold.'",
]
R1_TFNG = [  # n, statement, T/F/N, evidence
 (1, "The forty-hour week was introduced soon after the first campaigns for it began.", 'F', "introduced only after decades of campaigning"),
 (2, "Some of the companies arranged for their staff to take different days off.", 'T', "a minority gave staff a rota of different days"),
 (3, "The Almeida Institute paid the companies for taking part in the trial.", 'N', "The text says taking part was voluntary but never says whether the companies were paid."),
 (4, "Revenue per employee increased in most of the companies that took part.", 'T', "In forty-four of the companies, revenue per employee rose"),
 (5, "Staff turnover fell more among software employees than among employees of other firms.", 'N', "The text says turnover had been a problem for the software firms, but gives no comparison of how much it fell in each type of firm."),
 (6, "None of the employees said that the work had become more intense.", 'F', "several also said that the four days had become more intense"),
 (7, "The government of Norland has changed the law to encourage shorter working weeks.", 'F', "The government of Norland has not changed the law"),
]
R1_BODY = """# Complete the sentences below.
Researchers judged productivity by {8} per employee, not by hours.
After about six hours of {9} work, people's output falls sharply.
Critics suggest the volunteer firms were more {10} to change than most.
In hospitals, schools and factories, output depends on how many {11} staff are present.
A few workers did extra work {12} so as to reach their targets.
Valcourt expects the move to shorter weeks to be {13}."""
R1_FILL = [
 (8, ['revenue'], 1, "revenue per employee"),
 (9, ['concentrated'], 1, "After about six hours of concentrated work"),
 (10, ['open'], 1, "may have been more open to change than a typical company"),
 (11, ['hours'], 1, "output depends directly on how many hours staff are present"),
 (12, ['at home'], 2, "worked extra hours at home to meet their targets"),
 (13, ['gradual'], 1, "the future is likely to be gradual"),
]

# ---------------------------------------------------------------- Texto 2
R2_TITLE = "The lens that changed the coast"
R2 = [
 ("A", "For as long as ships have sailed close to land, coasts have needed warning lights. By the early nineteenth century, the maritime state of Valmora depended on its northern shipping lanes, yet its coastline was among the most dangerous in the region. In 1820 the Admiralty recorded 312 wrecks along the northern coast, and a large proportion of them had happened at night or in fog, within sight of land that the crews could not see."),
 ("B", "The earliest lights were simple. At the top of a stone tower, a keeper lit a coal fire in an iron basket and fed it through the night. The method was costly and unreliable. A single basket could burn two tonnes of coal between dusk and dawn, which had to be carried up the tower by hand, and in strong winds the flames either died or flared so wildly that the fire became a hazard to the tower itself. Smoke often hid the glow from ships, and the keepers spent more of their time on fuel than on watching the sea. A thick sea mist could hide even a large blaze, and in the worst weather the keepers sometimes rang a bell by hand to warn passing ships."),
 ("C", "A better design arrived with the lamp and the reflector. Oil lamps, which burned steadily and gave off little smoke, were placed in front of polished metal dishes that threw the light out to sea. The improvement was real, but limited. The silver on the reflectors wore away quickly and had to be polished every day, which scratched it further, and each dish sent out only a weak beam. Before the lens, a light of this kind could be seen from about ten kilometres away in clear weather, and far less in rain. Captains complained that they sometimes confused one lighthouse for another."),
 ("D", "The change came in 1823, when an instrument maker named Hugo Delacroix-Hume proposed a completely different arrangement. He had spent six years grinding glass in a workshop above a fishing harbour, and his first model, built from only thirty prisms, had been dismissed by naval engineers as a curiosity. Instead of a mirror, he built a framework of glass prisms set in concentric rings around a single lamp. Each ring bent the light that struck it, so that rays which would have spread in all directions were collected and turned into one powerful horizontal beam. The result was extraordinary. One lamp behind the new lens produced as much useful light as twenty reflectors together, used less oil, and could be seen from forty kilometres away on a clear night."),
 ("E", "Adoption was slow, because the lens was extremely expensive. Each one had to be assembled from hundreds of hand-ground pieces of glass, and a large example cost as much as a new ship. The Admiralty hesitated for four years. The delay had less to do with doubts about the technology than with accounting: some officers argued that the money would be better spent on charts and training, and one official calculated that lenses for the whole coast would cost more than the annual budget of his department. Eventually, in 1827, it agreed to a trial at Cape Harrow, one of the most dangerous points on the coast. During the following three winters, the number of wrecks within thirty kilometres of the cape fell by more than half. That evidence was enough, and over the next two decades lenses were installed along the entire northern coast."),
 ("F", "The new lights also changed the keepers' work. The lens was heavy, and it rotated on a bed of liquid metal, driven by a clockwork mechanism that had to be wound by hand every four hours through the night, using a weight that slowly fell down the centre of the tower. Keepers were now trained craftsmen as well as watchmen. They learned to trim the wicks, to clean the glass without scratching it and to keep detailed logbooks, and the Admiralty issued a manual of more than two hundred pages to explain how."),
 ("G", "The lens remained the heart of the lighthouse for more than a century. In the twentieth century, electric lamps replaced oil, and later automatic systems made it possible to operate a light from a distant control room. Most lighthouses no longer have a resident keeper. Yet many of the original lenses are still working, and others have been preserved in museums, where visitors can see for themselves how a few hundred pieces of glass once did the work of a fire."),
]
R2_POOL_HEAD = [
 ('A', "A change that wasted most of its light"),
 ('B', "The problems of burning coal"),
 ('C', "An improvement that still fell short"),
 ('D', "A new way of directing light"),
 ('E', "Why the new system was finally accepted"),
 ('F', "Training for the people who ran the lights"),
 ('G', "Rivalry between instrument makers"),
 ('H', "The end of the human keeper"),
]
R2_HEAD = [  # n, paragraph, answer letter, evidence
 (14, "Paragraph B", 'B', "A single basket could burn two tonnes of coal between dusk and dawn"),
 (15, "Paragraph C", 'C', "The improvement was real, but limited."),
 (16, "Paragraph D", 'D', "a framework of glass prisms ... turned into one powerful horizontal beam"),
 (17, "Paragraph E", 'E', "During the following three winters, the number of wrecks ... fell by more than half. That evidence was enough"),
 (18, "Paragraph F", 'F', "Keepers were now trained craftsmen ... the Admiralty issued a manual"),
]
R2_POOL_PARA = [(c, f"Paragraph {c}") for c in 'ABCDEFG']
R2_INFO = [
 (19, "a comparison between the cost of a lens and the cost of a vessel", 'E', "a large example cost as much as a new ship"),
 (20, "a reference to how far a light could be seen before lenses were used", 'C', "could be seen from about ten kilometres away in clear weather"),
 (21, "a description of a mechanism that had to be wound regularly", 'F', "wound by hand every four hours through the night"),
 (22, "what happened to most lighthouses in the twentieth century", 'G', "Most lighthouses no longer have a resident keeper"),
]
R2_BODY = """# Complete the summary below.
Delacroix-Hume's lens was built from many glass {23} arranged in rings.
These collected the light from a single {24} and turned it into one horizontal beam that could be seen from {25} kilometres away.
Because lenses were so costly, the Admiralty carried out a trial at {26} before agreeing to buy them."""
R2_FILL = [
 (23, ['prisms'], 1, "a framework of glass prisms set in concentric rings"),
 (24, ['lamp'], 1, "around a single lamp"),
 (25, ['40', 'forty'], 1, "could be seen from forty kilometres away on a clear night"),
 (26, ['Cape Harrow'], 2, "a trial at Cape Harrow"),
]

# ---------------------------------------------------------------- Texto 3
R3_TITLE = "Listening to the city"
R3 = [
 "Urban noise has long been treated as the price of living in a city, and the debate about it has usually been conducted in a single unit: the decibel. Regulators set limits on how loud traffic, building sites and nightclubs may be, and measure compliance with meters. The approach is sensible as far as it goes. Prolonged exposure to very loud sound damages hearing, and nobody doubts that a road drill is louder than a conversation. But a growing body of research suggests that loudness is a surprisingly poor guide to how people actually experience the sounds around them.",
 "The clearest evidence comes from a project led by Dr Tomas Brandt in the city of Haldane. His team asked 1,200 residents to wear small recorders for a week, and to note down their mood every few hours. When the researchers compared the recordings with the diaries, they found that volume predicted annoyance much less well than they had expected. A steady hum of traffic at 65 decibels troubled people less than an intermittent sound at only 55, such as a neighbour's drill, a car alarm or a dog that barked at irregular intervals. The result surprised even the researchers. The team also noticed differences between neighbourhoods. Residents who had lived in an area for more than ten years tended to be less bothered by traffic than newcomers, which suggests that familiarity plays a part, though the researchers admit that people who dislike noise may simply have moved away from the busiest streets.",
 "Brandt's explanation is that the brain adapts to sounds it can predict. A constant noise becomes part of the background within minutes, while a sound that starts and stops without warning keeps pulling attention back, whether the listener wants it to or not. The effect is tiring, and it is the unpredictability, not the volume, that leaves people feeling stressed at the end of the day. A second factor emerged from the diaries. People who felt able to control their surroundings, for instance by closing a window, choosing another room or moving to a quieter street, reported less stress than those who felt that they had no choice, even when the noise levels they faced were the same. Brandt calls this 'perceived control'.",
 "The findings led the city council to try some practical measures. The most successful was a reduction of the speed limit on the main roads from fifty to thirty kilometres an hour. The change lowered the average noise level by only two decibels, which most people would barely notice. But because drivers no longer accelerated hard between junctions, the sudden bursts of engine noise that had irritated residents most became much less frequent. Satisfaction among the people who lived beside those roads rose by eighteen per cent. Hedges and quieter road surfaces were also tried, with more modest effects. The whole programme cost the council less than one kilometre of the noise barrier it had been considering, a fact that the councillors noted with interest, and that has encouraged two neighbouring cities to copy the speed-limit scheme.",
 "Another idea was to add pleasant sounds to the street. The team tested a number of fountains in public squares, and played recorded birdsong in one pedestrian area. The fountains were popular. Their steady splash masked the sound of passing traffic, and visitors who sat nearby reported feeling calmer. The recordings were a different matter. Some people liked them, but others found them irritating, and a few said that they felt deceived when they discovered the birds were not real. It seems that not every sound which people say they enjoy is one that they want to hear on a city street.",
 "What should planners conclude? Decibel limits are not obsolete, and it would be foolish to abandon them. They protect hearing, and they set a minimum standard that is easy to measure and to enforce. But a city that relies on them alone will miss much of what makes its residents unhappy. Planners could learn a great deal from asking people what they find intolerable, which costs far less than building barriers, and then looking for ways to remove the sudden and unpredictable sounds, giving residents a degree of choice where they can. Brandt's own conclusion is modest. A quiet city, he says, is not one in which nothing can be heard, but one in which people feel that they are in control of what they hear.",
]
R3_YN = [
 (27, "The writer believes that decibel limits should be abolished.", 'F', "Decibel limits are not obsolete, and it would be foolish to abandon them."),
 (28, "The writer regards the results of the Haldane study as unexpected.", 'T', "The result surprised even the researchers."),
 (29, "The writer thinks noise harms people's health more than air pollution does.", 'N', "The text never compares noise with air pollution."),
 (30, "The writer thinks that giving residents some control over their surroundings can reduce stress.", 'T', "People who felt able to control their surroundings ... reported less stress"),
 (31, "The writer is convinced that recorded birdsong is a good way of improving city streets.", 'F', "Some people liked them, but others found them irritating"),
]
R3_MC = [
 (32, "What surprised the Haldane researchers?", ["People got used to loud traffic within minutes.", "A quiet but irregular sound could annoy people more than a louder steady one.", "Residents who had lived there longest were the most annoyed."], 1,
  "A steady hum of traffic at 65 decibels troubled people less than an intermittent sound at only 55 ... The result surprised even the researchers", "The text says longer-term residents tended to be less bothered."),
 (33, "Why did the lower speed limit make residents more satisfied?", ["Drivers accelerated less hard between junctions.", "Fewer vehicles used the roads.", "Engines became quieter."], 0,
  "because drivers no longer accelerated hard between junctions, the sudden bursts of engine noise ... became much less frequent", "The average level fell by only two decibels."),
 (34, "What happened when fountains were installed in public squares?", ["They masked the noise of traffic and calmed people.", "Most visitors found their sound irritating.", "They made people feel deceived."], 0,
  "Their steady splash masked the sound of passing traffic", "It was the recorded birdsong, not the fountains, that some people found irritating or deceptive."),
 (35, "What is the writer's main point in the last paragraph?", ["Planners should rely on measurements rather than opinions.", "Residents' views should be part of planning for noise.", "Quiet cities are too expensive for most councils."], 1,
  "Planners could learn a great deal from asking people what they find intolerable", None),
]
R3_BODY = """Feature | Detail
Method | Residents wore {36} for a week and noted their mood
Main finding | Annoyance was greater for {37} sounds than for steady ones
Second factor | A feeling of {38} over one's surroundings reduced stress
Council action | Speed limit on main roads lowered to {39} kilometres an hour
Result | Satisfaction beside those roads rose by {40} per cent"""
R3_FILL = [
 (36, ['recorders', 'small recorders'], 2, "asked 1,200 residents to wear small recorders for a week"),
 (37, ['intermittent'], 1, "an intermittent sound at only 55"),
 (38, ['control', 'perceived control'], 2, "Brandt calls this 'perceived control'"),
 (39, ['30', 'thirty'], 1, "from fifty to thirty kilometres an hour"),
 (40, ['18', 'eighteen'], 1, "rose by eighteen per cent"),
]

# ---------------------------------------------------------------- Writing y Speaking
W1 = ("The chart below shows the average number of hours per week that students in the country of Norland spent on three activities in 2005 and in 2025.\n\n"
      "Summarise the information by selecting and reporting the main features, and make comparisons where relevant.\n\nWrite at least 150 words. (Suggested time: 20 minutes.)")
W2 = ("Some people think that the four-day working week would benefit both employees and employers. Others believe it would cause more problems than it would solve.\n\n"
      "Discuss both views and give your own opinion.\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience.\n\nWrite at least 250 words. (Suggested time: 40 minutes.)")
S1 = ["Let's talk about where you live. What do you like most about your neighbourhood?",
      "Do you prefer to spend your free time indoors or outdoors? Why?",
      "How do you usually get to work or to your place of study?",
      "Tell me about a meal that you enjoy cooking.",
      "Do you often use public libraries? Why or why not?",
      "How much time do you spend using your phone on a typical day?"]
S2 = ("Describe a quiet place where you like to spend time.", ["where it is", "how often you go there", "what you do there"], "and explain why this place is important to you.")
S3 = ["Why do some people find it difficult to work or study in noisy places?",
      "Do you think cities will become quieter or noisier in the future? Why?",
      "How should governments decide how loud public events may be?",
      "Is it better for a city to have many small parks or one large park?"]
