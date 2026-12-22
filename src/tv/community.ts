import type { TvSeason, TvSeries } from './types';

/** Optional bundled file: `[path inside public/, size in bytes]`. */
type EpisodeVideo = readonly [file: string, bytes: number];
type EpisodeSeed = readonly [title: string, description: string, video?: EpisodeVideo];

/**
 * Builds one season in broadcast order. Episode ids are derived from the season
 * and the position in the list (`s1e1`, `s1e2`, …), so the catalogue can never
 * disagree with itself about an episode number.
 */
function season(number: number, seeds: readonly EpisodeSeed[]): TvSeason {
  return {
    number,
    episodes: seeds.map(([title, description, video], index) => ({
      id: `s${number}e${index + 1}`,
      season: number,
      episode: index + 1,
      title,
      description,
      // Running times and artwork were not verified against an official source,
      // so they stay null. The UI says "not verified" instead of inventing them.
      durationMs: null,
      thumbnail: null,
      ...(video ? { videoFile: video[0], videoBytes: video[1] } : {}),
    })),
  };
}

/**
 * Community (2009–2015) — 6 seasons, 110 episodes in broadcast order.
 *
 * Season 1, Episodes 1–4 ship as MP4 files in `public/videos/` and play
 * right away. Every other episode plays only from a local MP4 the viewer
 * imports; nothing is streamed from another service.
 */
export const COMMUNITY: TvSeries = {
  id: 'community',
  title: 'Community',
  years: '2009–2015',
  tagline: 'Six seasons and a movie.',
  description:
    'A suspended lawyer forms a Spanish study group at Greendale Community College, and a mismatched bunch of students becomes an unlikely found family.',
  seasons: [
    season(1, [
      [
        'Pilot',
        'Jeff Winger, a suspended lawyer, forms a Spanish study group at Greendale Community College to win over a classmate.',
        ['videos/community-s01e01.mp4', 246_883_249],
      ],
      [
        'Spanish 101',
        'A Spanish assignment forces Jeff and Pierce to give a class presentation together.',
        ['videos/community-s01e02.mp4', 253_354_379],
      ],
      [
        'Introduction to Film',
        'Abed helps Jeff pass a film class, while Britta clashes with her new classmates.',
        ['videos/community-s01e03.mp4', 282_550_321],
      ],
      [
        'Social Psychology',
        'A psychology experiment about lying gives the group a new way to argue with each other.',
        ['videos/community-s01e04.mp4', 307_775_730],
      ],
      ['Advanced Criminal Law', 'Jeff defends Britta after she cheats on a Spanish test, and Pierce records a school song.'],
      ['Football, Feminism and You', 'Jeff tries to recruit Troy for the football team, while Annie and Britta argue over who should mentor the group.'],
      ['Introduction to Statistics', 'Jeff throws a Day of the Dead party to impress a teacher, and Pierce gets dating advice from Troy and Abed.'],
      ['Home Economics', 'Jeff struggles to live without his old apartment, and Abed helps the group talk about friendship.'],
      ['Debate 109', 'Annie and Jeff face each other in a debate competition, and the group tries to help Abed with his film project.'],
      ['Environmental Science', 'Chang pushes the group hard in environmental science as Jeff tries to end a classmate\'s relationship for him.'],
      ['The Politics of Human Sexuality', 'Annie organises a sexual-health fair on campus, while Jeff and Britta compete to prove they are the most mature.'],
      ['Comparative Religion', 'Shirley plans a Christmas party, the group debates faith, and Jeff prepares to fight a bully.'],
      ['Investigative Journalism', 'A student reporter shadows the study group for an article, and Chang tries to join the group.'],
      ['Interpretive Dance', 'Britta and Troy explore a dance class in secret, and Jeff hides a relationship from his friends.'],
      ['Romantic Expressionism', 'Annie and Britta argue over movie night and Vaughn\'s music, while Pierce meddles in everyone\'s plans.'],
      ['Communication Studies', 'Jeff and Britta escalate a prank war, and Annie\'s communication studies project goes off the rails.'],
      ['Physical Education', 'Jeff lies about his billiards skill to impress a classmate in P.E., and Abed tries to connect with a girl.'],
      ['Basic Genealogy', 'Family Day at Greendale brings relatives, rivalry and an unexpected visit from Pierce\'s ex-wife.'],
      ['Beginner Pottery', 'Jeff takes an easy pottery class and meets Rich, a student who seems perfect at everything.'],
      ['The Science of Illusion', 'The group marks April Fool\'s Day with pranks, and Britta and Annie\'s joke goes too far.'],
      ['Contemporary American Poultry', 'Jeff and the group start a chicken finger black market in the cafeteria.'],
      ['The Art of Discourse', 'The group tries to get three obnoxious high schoolers kicked out of a campus event.'],
      ['Modern Warfare', 'A campus paintball game turns into an all-out battle for a huge prize.'],
      ['English as a Second Language', 'The group prepares for the Spanish final, and a new teacher takes over Chang\'s class.'],
      ['Pascal\'s Triangle Revisited', 'The school year ends with a transfer dance and a big decision for Jeff.'],
    ]),
    season(2, [
      ['Anthropology 101', 'A new anthropology teacher puts the group on the spot as the school year begins.'],
      ['Accounting for Lawyers', 'Jeff spends time with old friends from his law firm, and the group tries to pull him back.'],
      ['The Psychology of Letting Go', 'Pierce faces a personal loss, and Britta and Annie argue over a charity drive.'],
      ['Basic Rocket Science', 'The group competes in a space simulator contest with a mock ship that is barely holding together.'],
      ['Messianic Myths and Ancient Peoples', 'Shirley asks Abed to make a religious film, and Pierce looks for younger friends.'],
      ['Epidemiology', 'A Halloween party turns dangerous when the punch has a strange effect on the guests.'],
      ['Aerodynamics of Gender', 'Troy discovers a talent for dodgeball, and Abed and Jeff spy on another study group.'],
      ['Cooperative Calligraphy', 'A lost pen turns the study group against each other in a tense investigation.'],
      ['Conspiracy Theories and Interior Design', 'Jeff invents a course to fool a dean, and Abed and Troy build an elaborate blanket fort.'],
      ['Mixology Certification', 'The group goes out for Troy\'s 21st birthday, and each of them reflects on growing up.'],
      ['Abed\'s Uncontrollable Christmas', 'Abed wakes up in a stop-motion winter wonderland, and the group tries to help him find the meaning of Christmas.'],
      ['Asian Population Studies', 'The group debates adding a new member, and Jeff meets someone new.'],
      ['Celebrity Pharmacology', 'Annie involves the group in an anti-drug play for kids, and Pierce bribes her for a bigger role.'],
      ['Advanced Dungeons & Dragons', 'Abed leads a game of Dungeons & Dragons to help a sad classmate, and the group gets lost in the adventure.'],
      ['Early 21st Century Romanticism', 'The group celebrates Valentine\'s Day while Britta sorts out her feelings and Troy and Abed compete for the librarian.'],
      ['Intermediate Documentary Filmmaking', 'Pierce pretends to be dying and asks the group to make documentaries about their feelings.'],
      ['Intro to Political Science', 'The group stages a student government forum, and Abed predicts the candidates\' every move.'],
      ['Custody Law and Eastern European Diplomacy', 'Shirley\'s baby shower brings out strong feelings, and Chang tries to make himself part of the group\'s lives.'],
      ['Critical Film Studies', 'Jeff plans a fancy dinner for Abed\'s birthday, but Abed has a very different evening in mind.'],
      ['Competitive Wine Tasting', 'Jeff takes a wine-tasting class to impress a teacher, while Shirley plays matchmaker for Abed.'],
      ['Paradigms of Human Memory', 'The group looks back on the year through a clip show of memories.'],
      ['Applied Anthropology and Culinary Arts', 'Shirley goes into labour at school, and Troy and Abed deal with a crisis during the anthropology final.'],
      ['A Fistful of Paintballs', 'The school\'s second paintball battle begins, with the group fighting for a $100,000 prize.'],
      ['For a Few Paintballs More', 'The paintball battle reaches its conclusion as the group faces a new enemy.'],
    ]),
    season(3, [
      ['Biology 101', 'The study group starts its third year at Greendale, and Chang lands a new job at the school.'],
      ['Geography of Global Conflict', 'Annie competes in Model UN against a rival who seems unbeatable.'],
      ['Remedial Chaos Theory', 'A housewarming party splits into six timelines, each showing how the night changes depending on who gets the pizza.'],
      ['Competitive Ecology', 'The group competes in a biology project, and Todd is drawn into their rivalry.'],
      ['Horror Fiction in Seven Spooky Steps', 'Britta\'s scary story is tested on the group, and each member imagines the tale in their own way.'],
      ['Advanced Gay', 'Pierce confronts his father\'s legacy while trying to win over a new fan base.'],
      ['Studies in Modern Movement', 'The group helps Annie move in with Troy and Abed, and Jeff finds excuses to leave.'],
      ['Documentary Filmmaking: Redux', 'Dean Pelton makes a recruitment commercial with the study group, and his vision grows out of control.'],
      ['Foosball and Nocturnal Vigilantism', 'Jeff and Shirley bond over foosball, and Annie accidentally breaks Abed\'s Batman DVD.'],
      ['Regional Holiday Music', 'A glee club teacher recruits the group for a holiday show, and each member is drawn into singing.'],
      ['Contemporary Impressionists', 'The group works for a celebrity impression agency, and Jeff\'s spending gets out of hand.'],
      ['Urban Matrimony and the Sandwich Arts', 'Shirley and Andre plan a wedding, and Britta and Annie help with a new business idea.'],
      ['Digital Exploration of Interior Design', 'Greendale gets a new sandwich shop, and old rivalries start to form around campus.'],
      ['Pillows and Blankets', 'Troy and Abed\'s pillow fort and blanket fort escalate into an all-out campus war.'],
      ['Origins of Vampire Mythology', 'Britta reconnects with an old flame, and the group tries to protect her from him.'],
      ['Virtual Systems Analysis', 'Abed retreats into a virtual simulation, and Annie tries to help him make sense of his friendships.'],
      ['Basic Laparoscopic Surgery', 'A hands-on medical class puts the group\'s teamwork to the test.'],
      ['Course Listing Unavailable', 'Greendale faces trouble as the group\'s actions catch up with them, and Chang tightens his grip on campus.'],
      ['Curriculum Unavailable', 'The group is forced into therapy, where each member remembers Greendale in a different way.'],
      ['Digital Estate Planning', 'The group enters a video game to win Pierce\'s inheritance.'],
      ['The First Chang Dynasty', 'The group plans a heist to take back Greendale from Chang.'],
      ['Introduction to Finality', 'The study group\'s third year at Greendale comes to a close, with big changes for the group.'],
    ]),
    season(4, [
      ['History 101', 'The group starts its fourth year and competes for a place in a sought-after history class.'],
      ['Paranormal Parentage', 'The group celebrates Halloween at Pierce\'s mansion, where a mystery awaits.'],
      ['Conventions of Space and Time', 'The group attends an Inspector Spacetime convention, and each of them gets lost in their own adventure.'],
      ['Alternative History of the German Invasion', 'A group of German exchange students takes over the study room.'],
      ['Cooperative Escapism in Familial Relations', 'Jeff visits his father, and the group attends Shirley\'s Thanksgiving dinner.'],
      ['Advanced Documentary Filmmaking', 'Abed makes a documentary about Chang\'s memory loss, and the group searches for answers.'],
      ['Economics of Marine Biology', 'The group tries to recruit a star student for Greendale, and Pierce starts a new venture.'],
      ['Herstory of Dance', 'Britta plans a campus dance and tries to prove she can make it a success.'],
      ['Intro to Felt Surrogacy', 'The group uses puppets to work through a difficult memory.'],
      ['Intro to Knots', 'Jeff hosts a Christmas gathering that turns into a tense negotiation with a visiting teacher.'],
      ['Basic Human Anatomy', 'Troy and Abed decide to swap identities for a day.'],
      ['Heroic Origins', 'The group tries to prove they were destined to meet, tracing their histories back to high school.'],
      ['Advanced Introduction to Finality', 'Jeff faces graduation and a visit from the darkest timeline.'],
    ]),
    season(5, [
      ['Repilot', 'Jeff returns to Greendale as a teacher and brings the study group back together.'],
      ['Introduction to Teaching', 'Jeff starts teaching at Greendale and struggles with his first class.'],
      ['Basic Intergluteal Numismatics', 'The campus is terrorised by the return of the Ass Crack Bandit, and Annie and Jeff investigate.'],
      ['Cooperative Polygraphy', 'Pierce\'s will forces the group to take a lie detector test on camera.'],
      ['Geothermal Escapism', 'The group turns a campus goodbye into a school-wide game of lava.'],
      ['Analysis of Cork-Based Networking', 'Annie and Abed chase a campus conspiracy, and Britta finds her voice as an activist.'],
      ['Bondage and Beta Male Sexuality', 'Jeff helps a rival teacher win over Britta, and Abed is haunted by a guilty conscience.'],
      ['App Development and Condiments', 'A new campus app rates students from one to five, and Greendale splits into social classes.'],
      ['VCR Maintenance and Educational Publishing', 'Abed and Annie look for a new roommate, while Jeff, Shirley and Britta discover a hidden stash of textbooks.'],
      ['Advanced Advanced Dungeons & Dragons', 'The group plays Dungeons & Dragons again to help Hickey connect with his son.'],
      ['G.I. Jeff', 'Jeff retreats into an animated 1980s cartoon world.'],
      ['Basic Story', 'Greendale is sold to a new owner, and the group fights to save the school.'],
      ['Basic Sandwich', 'The group searches for hidden treasure beneath Greendale to save the school.'],
    ]),
    season(6, [
      ['Ladders', 'The Save Greendale committee meets a new administrator, and a simple repair turns into a bigger problem.'],
      ['Lawnmower Maintenance and Postnatal Care', 'The group meets Elroy, and Britta discovers her parents have been secretly supporting her.'],
      ['Basic Crisis Room Decorum', 'The group tries to stop a rival school from humiliating Greendale with a fake ad.'],
      ['Queer Studies and Advanced Waxing', 'Annie gets involved in school politics, and Chang lands a role in a school play.'],
      ['Laws of Robotics and Party Rights', 'A student attends Jeff\'s class through a telepresence robot, and Britta\'s party plans go too far.'],
      ['Basic Email Security', 'A hacker leaks the group\'s emails, and everyone\'s secrets come out.'],
      ['Advanced Safety Features', 'Britta\'s new boyfriend sells cars, and the group gets involved in a guerrilla ad campaign.'],
      ['Intro to Recycled Cinema', 'Abed re-edits old footage into a new film for a commercial.'],
      ['Grifting 101', 'A new professor teaches the group the art of the con, and Jeff tries to outsmart him.'],
      ['Basic RV Repair and Palmistry', 'The group buys an old RV for a quick profit, and the trip goes wrong.'],
      ['Modern Espionage', 'Frankie bans paintball, but a secret paintball game still breaks out on campus.'],
      ['Wedding Videography', 'Garrett\'s wedding at Greendale brings the group together, and Abed documents the big day.'],
      ['Emotional Consequences of Broadcast Television', 'The group pitches ideas for a seventh season and faces the end of an era at Greendale.'],
    ]),
  ],
};
