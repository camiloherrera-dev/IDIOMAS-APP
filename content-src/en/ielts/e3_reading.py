# -*- coding: utf-8 -*-
"""Examen 3 · Academic Reading. Textos y datos ORIGINALES e inventados (lugares, personas y cifras ficticios)."""

# ---------------------------------------------------------------- Texto 1 (párrafos A-F, titulares)
R1_TITLE = "The disappearing dark"
R1 = [
 ("A", "For almost all of human history, the night sky was the most widely shared spectacle on earth. Travellers navigated by it, farmers planted by it, and every culture built stories around its patterns. Today, a child born in a large city may never see the Milky Way. Astronomers estimate that artificial light at night has grown by about two per cent a year for the past quarter of a century, and that more than four-fifths of the world's population now live under skies that are significantly brighter than natural darkness. The glow is visible from space, and in some regions it has become impossible to find a truly dark place within a day's drive. The loss is cultural as well as scientific. Observatories that were built on remote hills a century ago now find themselves at the edge of expanding suburbs, and several have been forced to move their telescopes to mountain tops in other countries. Amateur astronomers, who once made important discoveries with modest equipment, increasingly have to drive for hours to find skies dark enough to work under."),
 ("B", "Light pollution is more than an inconvenience for stargazers. Many animals depend on darkness to find their way. Migrating birds are drawn towards lit buildings, and thousands collide with glass towers on foggy nights. Baby turtles, which instinctively crawl towards the brightest horizon, head inland towards street lamps instead of the sea. Insects gather around lamps until they are exhausted or eaten, and a study of one lowland valley found that moth populations near bright lights were up to a third smaller than in unlit areas. Since many plants rely on moths to pollinate them at night, the effects may spread well beyond the animals themselves."),
 ("C", "There is growing evidence that people are affected as well. The human body clock is regulated by light, and exposure to bright light late in the evening delays the release of melatonin, the hormone that prepares the body for sleep. In a survey of 2,000 adults in the city of Verran, those living on streets with the brightest lighting reported sleeping on average forty minutes less each night than those in the dimmest streets. Researchers stress that the link is not proof of cause, since people in noisier and busier neighbourhoods may also sleep badly for other reasons. Even so, several studies have found a connection between night-time light and mood disorders."),
 ("D", "Perhaps the most surprising argument concerns waste. A great deal of outdoor lighting shines upwards or sideways, where it serves no purpose. The International Dark-Sky Association has estimated that about a third of all outdoor lighting in the United States is wasted in this way, at a cost of billions of dollars a year and millions of tonnes of carbon dioxide. Unlike most environmental problems, light pollution is one of the easiest to reverse. Turn off a lamp, and the pollution ends at once; fit a shield over it, and the light goes where it is needed. Part of the problem is habit. Lights are often installed to the standard of a generation ago, when it was believed that more light always meant more safety, and nobody thinks to ask whether the same effect could be achieved with less. Car parks, advertising signs and sports grounds are among the worst offenders, since many remain brightly lit long after the last customer or player has gone home."),
 ("E", "Some towns have already tried. In 2014 the town of Alderney Bay, with a population of 11,000, replaced its 800 street lamps with fully shielded lamps that shine only downwards, and reduced their brightness after midnight. Residents were at first uneasy, and some predicted a rise in crime. Police figures from the following three years showed no increase, while the town's electricity bill for street lighting fell by 42 per cent. Local hotels began to advertise 'stargazing breaks', and the number of overnight visitors in the autumn rose by a fifth. The council also ran an education campaign, sending leaflets to every household and asking schools to hold a 'dark sky week', and it is partly because of this that opposition faded so quickly."),
 ("F", "Not all efforts have been so successful. A scheme in the neighbouring district of Penmoor, which switched to cheap white LED lamps without shielding, actually increased the amount of light escaping into the sky, because the new lamps were brighter and bluer than those they replaced. Experts now warn that the colour of light matters as much as its quantity, since blue light scatters further and disrupts sleep more than the warmer amber tones. The lesson, they say, is that a lighting scheme should be designed around the people and wildlife it affects, and not simply around the cheapest lamp."),
]
R1_POOL_HEAD = [
 ('A', "A source of national pride"),
 ('B', "Damage to wildlife"),
 ('C', "A solution that went wrong"),
 ('D', "The loss of a shared experience"),
 ('E', "Possible links with human health"),
 ('F', "Economic and environmental waste"),
 ('G', "A community that changed its lighting"),
 ('H', "Proof that the night is safer without lamps"),
]
R1_HEAD = [  # n, paragraph, heading id, evidence
 (1, "Paragraph A", 'D', "a child born in a large city may never see the Milky Way"),
 (2, "Paragraph B", 'B', "Migrating birds are drawn towards lit buildings ... moth populations"),
 (3, "Paragraph C", 'E', "exposure to bright light late in the evening delays the release of melatonin"),
 (4, "Paragraph D", 'F', "about a third of all outdoor lighting ... is wasted"),
 (5, "Paragraph E", 'G', "replaced its 800 street lamps ..."),
 (6, "Paragraph F", 'C', "switched to cheap white LED lamps ... increased the amount of light escaping into the sky"),
]
R1_TFNG = [
 (7, "The amount of artificial light at night is increasing worldwide.", 'T', "artificial light at night has grown by about two per cent a year"),
 (8, "Migrating birds avoid buildings that are brightly lit.", 'F', "Migrating birds are drawn towards lit buildings"),
 (9, "Moth numbers were lower near bright lights in the valley study.", 'T', "moth populations near bright lights were up to a third smaller"),
 (10, "The Verran survey showed that residents of the brightest streets were also the most worried about crime.", 'N', "The text does not mention what the Verran residents thought about crime."),
 (11, "Crime rose after the new lamps were installed in Alderney Bay.", 'F', "Police figures ... showed no increase"),
 (12, "More people visited Alderney Bay in autumn after the change.", 'T', "the number of overnight visitors in the autumn rose by a fifth"),
 (13, "Amber light is better for sleep than blue light.", 'T', "blue light scatters further and disrupts sleep more than the warmer amber tones"),
]

# ---------------------------------------------------------------- Texto 2
R2_TITLE = "White gold: the salt roads of Tamarind"
R2 = [
 "Few substances have shaped human history as quietly as salt. Today it is among the cheapest things in a kitchen, but for thousands of years it was a precious commodity, valued not only for flavour but for its ability to preserve food. Meat and fish salted in autumn could feed a family through winter, and a community with access to salt was a community that could survive a bad harvest. It is not surprising that, in many languages, words for salary and salt share a common ancestor.",
 "Nowhere was the salt trade more important than in the kingdom of Tamarind, whose heartland lay in a high, dry basin with no sea coast. The kingdom's wealth came from a vast salt lake in the north, where the water evaporates each summer and leaves a crust of salt up to a metre thick. Workers broke the crust with wooden mallets and carried it in baskets to the shore, where it was shaped into rectangular blocks weighing about ten kilograms. These blocks were sufficiently hard to be used as money in some markets.",
 "From the lake, the blocks travelled along a network of tracks known as the salt roads. The main route ran south for 600 kilometres to the coastal city of Port Isla, crossing two mountain ranges and a desert. Caravans of up to two hundred camels left the lake each autumn, when the heat had eased, and a journey took between thirty and forty days. Each animal carried four blocks, and traders paid a toll at fortified stations placed a day's travel apart along the route, which also provided water and shelter. Water was the chief danger. Wells along the route were sometimes a hundred kilometres apart in the desert section, and a caravan that missed one had little chance of reaching the next. The stations kept careful records of the depth of each well, and a messenger was sent ahead with news whenever a well ran low.",
 "The caravans were organised by guilds of merchants who had inherited the knowledge of the roads from their fathers. A guide who could find the next well in a sandstorm was worth more than any cargo, and the secrets of the route were guarded closely. Guilds also settled disputes, kept the roads in repair and, in return for a share of the profits, sent soldiers to protect the caravans from raiders. When a guild failed to keep its part of the bargain, the king could withdraw its licence, and a number of powerful families were ruined in this way.",
 "At Port Isla, the salt was exchanged for goods that Tamarind could not produce: cotton cloth, glass, and spices from distant lands. For several centuries, the king taxed every block that left the lake, and the revenue paid for roads, irrigation canals and a university that attracted scholars from neighbouring kingdoms. The university taught astronomy, medicine and law, and its library was said to hold more manuscripts than any other in the region. Many of these were copied by hand, and the cost of a single volume could equal the price of several blocks of salt. Historians have calculated that at its height the trade supplied about three-quarters of the royal income. This dependence on a single product proved to be dangerous.",
 "The decline came slowly. In the nineteenth century, steamships began to carry cheap sea salt from distant countries to Port Isla at prices that the caravans could not match. Within two generations the trade had shrunk to a tenth of its former size, and the guilds, which had once controlled the economy, were dissolved. The salt roads fell silent, and many of the fortified stations were abandoned. Today, a few of them have been restored as museums, and a handful of enthusiasts follow the old route on foot each autumn. Some historians argue that the kingdom's rulers could have used the profits to build other industries, but that they preferred to spend them on palaces and wars. Whatever the truth, when the income disappeared, the kingdom could not pay its army, and in 1893 it was absorbed by its larger neighbour.",
 "Yet the lake itself has not been forgotten. Small producers still harvest salt there, using the same wooden mallets as their ancestors, and the product is sold in expensive shops as a luxury item. For the local people, however, the lake is more than a business. During a festival held each year at the end of the harvest, the workers offer the first block of the season to the lake, in thanks for what it has given them.",
]
R2_POOL_WORD = [
 ('A', "preserve"), ('B', "tolls"), ('C', "guilds"), ('D', "licence"), ('E', "revenue"),
 ('F', "steamships"), ('G', "festival"), ('H', "camels"), ('I', "mallets"),
]
R2_BANK = [  # n, sentence with ___, letter, evidence
 (14, "Salt was highly valued because it could be used to ___ food through the winter.", 'A', "its ability to preserve food"),
 (15, "Workers on the lake broke up the salt crust using wooden ___.", 'I', "Workers broke the crust with wooden mallets"),
 (16, "Merchants paid ___ at fortified stations along the route.", 'B', "traders paid a toll at fortified stations"),
 (17, "Organisations called ___ ran the caravans and kept the roads in repair.", 'C', "The caravans were organised by guilds of merchants ... kept the roads in repair"),
 (18, "A king could cancel a guild's ___ if it failed to do its duty.", 'D', "the king could withdraw its licence"),
 (19, "The decline of the trade was caused by the arrival of ___ carrying cheap sea salt.", 'F', "steamships began to carry cheap sea salt"),
]
R2_MC = [
 (20, "Why were caravans sent in the autumn?", ["The salt was only available then.", "The weather was cooler.", "The tolls were lower."], 1,
  "Caravans of up to two hundred camels left the lake each autumn, when the heat had eased", None),
 (21, "What does the writer say about guides?", ["They were paid more than merchants.", "Their knowledge of the route was highly valued.", "They were employed by the king."], 1,
  "A guide who could find the next well in a sandstorm was worth more than any cargo", "The text does not compare guides' pay with that of merchants."),
 (22, "What does the writer suggest about the king's income?", ["It depended heavily on one product.", "It came mainly from the university.", "It was spent entirely on roads."], 0,
  "the trade supplied about three-quarters of the royal income. This dependence on a single product proved to be dangerous", "Roads, canals and the university were paid for with the revenue, but were not its source."),
 (23, "What happened to the trade within two generations of the arrival of steamships?", ["It was taken over by the guilds.", "It became a tenth of its previous size.", "It moved to another route."], 1,
  "the trade had shrunk to a tenth of its former size", None),
]
R2_BODY = """# Answer the questions below. Choose NO MORE THAN TWO WORDS AND/OR A NUMBER from the passage for each answer.
How heavy was each block of salt? {24} kilograms
How many days did a caravan journey take at most? {25}
What do some of the old stations now serve as? {26}"""
R2_FILL = [
 (24, ['10', 'ten'], 1, "blocks weighing about ten kilograms"),
 (25, ['40', 'forty'], 1, "a journey took between thirty and forty days"),
 (26, ['museums'], 1, "a few of them have been restored as museums"),
]

# ---------------------------------------------------------------- Texto 3
R3_TITLE = "In praise of boredom"
R3 = [
 "There was a time, not so long ago, when the average person spent a good part of the day with nothing to do. They waited for buses, stood in queues, sat in waiting rooms, and stared out of windows. Today, these gaps have all but disappeared. A glance at any railway platform will show that almost everyone is looking at a screen. This is generally regarded as progress, since we are using our time more efficiently. I want to suggest that it may be a mistake, and that we have lost something valuable with the disappearance of boredom.",
 "The argument begins with an observation about the mind. When we are not concentrating on a task, the brain does not simply switch off. Instead, a network of regions becomes more active, and it is during these periods that we tend to think about the past, imagine the future and make connections between unrelated ideas. Neuroscientists call this the 'default mode'. It has been associated with creativity, and some researchers go so far as to say that it is the brain's way of organising what it has learned, in the way that a library is tidied after the readers have gone home. The idea is not new. Writers and artists have long said that their best ideas arrive in the bath, on a walk or in the moment before sleep, rather than at the desk.",
 "The evidence for the benefits of boredom is suggestive rather than conclusive. In one well-known experiment, a team of psychologists in the city of Lanford asked 80 volunteers to copy numbers from a telephone directory for fifteen minutes, a task so dull that several of them asked to stop. Afterwards, they were asked to think of as many uses as possible for a pair of plastic cups. The volunteers who had been bored produced more ideas, and more unusual ones, than a control group who had gone straight to the second task. The researchers concluded that boredom may encourage the mind to wander in search of something more interesting.",
 "It would be unwise, however, to claim too much for a single study. The volunteers were all students, the task was short, and no one has yet shown that the effect lasts. Critics also point out that there is more than one kind of boredom. The restless, miserable kind that comes from being trapped in a situation with no escape is not likely to produce much creativity, and for people who are already unhappy it may make things worse. What matters is not boredom itself but the unstructured time that it makes possible, and the chance it gives the mind to wander freely. A further difficulty is that it is hard to measure boredom. People who say they are bored may be tired, anxious or simply dissatisfied, and the experiments rely on volunteers describing their own feelings.",
 "If that is right, the implications are more practical than they may seem. Parents, for example, are often tempted to fill their children's days with activities, and to hand them a device whenever they complain of having nothing to do. A child who is left to cope with an empty afternoon may be learning a skill, namely how to entertain oneself, which will be useful for the rest of life. Employers might also reflect on the fact that the hours spent staring at a computer screen are not necessarily the most productive, and that a walk, or a pause at a window, may do more for the quality of the work. Teachers report that children who are used to constant stimulation find it hard to sit through a lesson that moves at a slower pace, and some schools have begun to set aside quiet periods in the day for this reason.",
 "I am not suggesting that we should abandon our phones, or that we should seek out tedium for its own sake. That would be absurd. But it seems to me that we have given up a valuable resource without ever having discussed it, and that we might all benefit from rediscovering the occasional empty hour. The next time you are waiting for a train, try leaving the phone in your pocket. You may find that what looks like wasted time turns out to be anything but.",
]
R3_YN = [
 (27, "The writer believes that filling every spare moment with screen use has a cost.", 'T', "we have lost something valuable with the disappearance of boredom"),
 (28, "The writer thinks that writers and artists are right about where their best ideas come from.", 'N', "The writer only reports what they have said; she does not say whether they are correct."),
 (29, "The writer thinks the Lanford volunteers were typical of the population as a whole.", 'F', "The volunteers were all students ... that may not be a typical group"),
 (30, "The writer accepts that some bored people may end up feeling worse.", 'T', "for people who are already unhappy it may make things worse"),
 (31, "The writer thinks that parents who give their children devices are being irresponsible.", 'N', "The writer says parents are 'tempted' to do so but does not criticise them."),
 (32, "The writer believes that people should sometimes put their phones away.", 'T', "try leaving the phone in your pocket"),
]
R3_MC = [
 (33, "According to the second paragraph, when we are not concentrating on a task, the brain", ["becomes active in certain regions.", "switches off completely.", "only thinks about the past."], 0,
  "When we are not concentrating on a task ... a network of regions becomes more active", None),
 (34, "What happened to the volunteers in the Lanford experiment who copied numbers?", ["They stopped the task early.", "They thought of more uses for the cups.", "They performed worse on the second task."], 1,
  "The volunteers who had been bored produced more ideas, and more unusual ones", "Only 'several' asked to stop; this is not the result."),
 (35, "What criticism of the Lanford experiment does the writer mention?", ["The task was too difficult.", "The effect may not last.", "The control group was too small."], 1,
  "no one has yet shown that the effect lasts", "The size of the control group is not mentioned."),
 (36, "What is the writer's main purpose in the last paragraph?", ["To criticise people who use phones.", "To encourage readers to try doing nothing occasionally.", "To argue that employers should abolish screens."], 1,
  "we might all benefit from rediscovering the occasional empty hour", None),
]
R3_BODY = """# Complete the notes. Choose NO MORE THAN TWO WORDS AND/OR A NUMBER from the passage for each answer.
The brain's activity when not concentrating is called the {37} mode
The Lanford volunteers copied numbers from a {38}
Number of volunteers in the experiment: {39}
Children who are left alone may learn how to {40}"""
R3_FILL = [
 (37, ['default'], 1, "Neuroscientists call this the 'default mode'"),
 (38, ['telephone directory', 'directory'], 2, "copy numbers from a telephone directory"),
 (39, ['80', 'eighty'], 1, "asked 80 volunteers"),
 (40, ['entertain oneself', 'entertain themselves', 'entertain yourself'], 3, "a skill, namely how to entertain oneself"),
]

# ---------------------------------------------------------------- Writing y Speaking
W1 = ("The table below shows the percentage of households with internet access in four countries in 2010 and in 2020.\n\n"
      "Summarise the information by selecting and reporting the main features, and make comparisons where relevant.\n\nWrite at least 150 words. (Suggested time: 20 minutes.)")
W2 = ("Some people think that children should begin learning a foreign language at primary school. Others believe it is better to start at secondary school.\n\n"
      "Discuss both views and give your own opinion.\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience.\n\nWrite at least 250 words. (Suggested time: 40 minutes.)")
S1 = ["Let's talk about your studies or your work. What do you enjoy most about it?",
      "How do you usually spend your weekends?",
      "Do you prefer reading books or watching films? Why?",
      "Tell me about the weather in your country.",
      "How often do you use public transport?",
      "Is there a place near your home where you like to relax?"]
S2 = ("Describe a time when you had to wait for something important.", ["what you were waiting for", "how long you waited", "what you did while you waited"], "and explain how you felt about waiting.")
S3 = ["Why do some people find it hard to wait?",
      "Do you think technology has made people less patient?",
      "How important is it for children to learn to be patient?",
      "Should companies pay customers if they have to wait a long time for service?"]
