// Everything the student reads is written here, in advance. Nothing in this app grades reasoning.
const QUOTE="Half the men would go back tomorrow if the company offered a nine-hour day.";
const CLAIM="Many of the strikers would have accepted a nine-hour day.";
const WRITERS={super:"a mill superintendent",comm:"a strike committee member",none:"not decided yet"};
const SHORT={super:"the superintendent",comm:"the committee member"};
const CARDS={
 who:{q:"Who had the writer talked to?",
  a:"That week, 12 strikers, one at a time, all from the same department. About 300 men are on strike. We don’t know what the 12 said.",
  help:{super:"The writer spoke with some strikers directly. If they said they would take nine, that supports the claim.",comm:"The writer spoke with some strikers directly. If they spoke openly, the writer may have learned what they really wanted.",none:"Whoever wrote it had some direct contact with strikers."},
  hurt:{super:"Twelve of 300, all from one department, may not speak for the rest. Some might be careful about what they tell a boss.",comm:"Twelve of 300, all from one department, may not speak for the rest. Some might hide doubts from a committee member.",none:"Twelve of 300, all from one department, may not speak for the rest. We don’t know what they said, or how freely."}},
 before:{q:"What had the writer said before?",
  a:"A month earlier, the writer told the same brother that the men would refuse any working day longer than eight hours.",
  help:"If the writer learned something new in between, the change could make this letter more useful.",
  hurt:"If nothing new happened, one of the two judgments may be weak. The letters don’t say why the view changed."},
 next:{q:"What did the strikers do next?",
  a:"Three days after the letter, they voted by show of hands to keep demanding eight hours. The company had not offered nine.",
  help:"There was no offer of nine to vote on, and some men may have kept doubts to themselves in a public vote.",
  hurt:"The strikers chose to keep demanding eight. That is a reason to doubt that many were ready to settle."},
 reply:{q:"What did the brother think?",
  a:"He wrote back that he agreed. He had never visited the town. We don’t know what else he had read or heard.",
  help:"If he had news of his own, such as newspapers or other letters, his agreement could add support.",
  hurt:"If all he knew came from the writer, this is the same source twice, not a second one."}
};
const RENT="…and our rents had not fallen.", WAGE="George M. Pullman, you know, has cut our wages from 30 to 70 percent.";
const PICKS={rent:"I would rely more on the line about rents.",wage:"I would rely more on the line about wages.",none:"I can’t rank these two lines yet."};
const HANOVER="https://history.hanover.edu/courses/excerpts/336pullman.html", REPORT="https://archive.org/stream/reportonchicagos00unit/reportonchicagos00unit_djvu.txt";
