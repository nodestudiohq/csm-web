export type ArchiveEpisode = {
    title: string;
    description: string[]; // one entry per paragraph
    links?: { label: string; href: string }[];
    embed?: string; // the part of the Anchor URL after /embed/episodes/. Leave out for text-only
};

export type ArchiveShow = {
    key: string;
    name: string;
    blurb: string;
    anchor: string; // the show's name in the Anchor URL
    episodes: ArchiveEpisode[];
};

export const ARCHIVE: ArchiveShow[] = [
    {
        key: 'csm',
        name: 'Cybersecurity Magazine Podcast',
        blurb: 'Interviews and editorial discussions from the editors of Cybersecurity Magazine.',
        anchor: 'cybersecurity-magazine',
        episodes: [
            {
                title: 'Looking Ahead to 2023',
                description: [
                    'In our last podcast of the year, the editors of Cybersecurity Magazine look back at all our activities in 2022 as well as ahead to the top cybersecurity trends of 2023!',
                    'We would like to thank all our readers and listeners, and we wish you a fantastic New Year! We will see you in 2023!',
                ],
                embed: 'CSM-Podcast-Looking-Ahead-to-2023-e1srlpc',
            },
            {
                title: 'Threat Modelling with Adam Shostack',
                description: [
                    'In this Cybersecurity Magazine Podcast, Hans Christian Rudolph talks to leading expert Adam Shostack about threat modelling.',
                    'They discuss the four questions you need to ask when considering threat modelling, the importance of embedding security into every phase, and the traps that people fall into with threat modelling.',
                ],
                embed: 'CSM-Podcast-Threat-Modelling-with-Adam-Shostack-e1rdu0n',
            },
            {
                title: 'The Role of Hardware in the Security of AI with Alec Brusilovsky',
                description: [
                    'This month we have a special episode of our Cybersecurity Magazine podcast.',
                    'Alec Brusilovsky talks to Philippa Jefferies about the ETSI Group Report, ETSI GR SAI 006, on the Role of Hardware in the Security of AI, published in 2022.',
                    'They discuss what the group report covers, what vulnerabilities hardware has with regards to attacks on AI, and the possible use of AI for protection of hardware.',
                ],
                links: [
                    {
                        label: 'ETSI GR SAI 006 (PDF)',
                        href: 'https://www.etsi.org/deliver/etsi_gr/SAI/001_099/006/01.01.01_60/gr_SAI006v010101p.pdf',
                    },
                ],
                embed: 'CSM-Podcast-The-Role-of-Hardware-in-the-Security-of-AI-with-Alec-Brusilovsky-e1mk5au',
            },
            {
                title: 'The Threat of Nation States and the Power of Information with Philip Ingram',
                description: [
                    'In this Cybersecurity Magazine Podcast Philip Ingram MBE talks to Philippa Jefferies about the threat of nation states and cybersecurity, and the power of information.',
                    'They also chat about the upcoming 2022 International Cyber Expo which will be held at Olympia London on the 27th - 28th September 2022. International Cyber Expo is where great cybersecurity minds come together to explore the issues of tomorrow’s interconnected world.',
                ],
                links: [
                    { label: 'Tickets', href: 'https://ice-2022.reg.buzz/mp' },
                    { label: 'International Cyber Expo', href: 'https://www.internationalcyberexpo.com' },
                ],
                embed: 'CSM-Podcast-The-Threat-of-Nation-States-and-The-Power-Of-Information-with-Philip-Ingram-e1lrcco',
            },
            {
                title: 'Big Safety',
                description: [
                    'In this Cybersecurity Magazine podcast, Philippa Jefferies and Hans Christian Rudolph talk to the authors of a forthcoming book on ‘Big Safety’.',
                    'Vyacheslav Kharchenko, National Aerospace University (KhAI), Coen van Gulijk, University of Huddersfield, Mikhail Yastrebenetsky, State Scientific Technical Center on Nuclear and Radiation Safety, Ukraine, and Andrzej Rucinski, University of New Hampshire, discuss what Big Safety is, the challenges, who is responsible for implementing big safety, and the impact of recent events.',
                ],
                embed: 'CSM-Podcast-Big-Safety-e1jckh1',
            },
            {
                title: 'Privacy Enhancing Technologies with Nigel Smart',
                description: [
                    'In this Cybersecurity Magazine Podcast Anand Prasad and Philippa Jefferies talk to Nigel Smart, KU Leuven, about privacy enhancing technologies.',
                    'They discuss what privacy for data really means, various privacy enhancing technologies, and advice for those looking to use some of these technologies.',
                    'They also chat about the upcoming 2022 Privacy-Enhancing Tech Summit which will be held virtually April 5-6, 2022.',
                ],
                links: [
                    {
                        label: 'Privacy-Enhancing Technology Summit Europe',
                        href: 'https://privacy-enhancing-tech-summit-eu.com/events/privacy-enhancing-technology-summit-europe',
                    },
                ],
                embed: 'CSM-Podcast-Privacy-Enhancing-Technologies-with-Nigel-Smart-e1g3d9p',
            },
            {
                title: 'AI Detection of Attacks in Automation Systems with Peter Langendörfer',
                description: [
                    'In the first CSM podcast of 2022, Peter Langendörfer, Leibniz Institute for High Performance Microelectronics (IHP), talks to Hans Christian Rudolph and Philippa Jefferies about his work in AI detection of attacks in automation systems.',
                    'They discuss how AI can be used in the context of cybersecurity, the benefits as well as the limitations, and what kind of attacks AI can help defend against.',
                ],
                embed: 'CSM-Podcast-AI-Detection-of-Attacks-in-Automation-Systems-with-Peter-Langendrfer-e1diu08',
            },
            {
                title: 'ETSI Test Specification for Secure IoT Consumer Devices with James Deacon',
                description: [
                    'In the last Cybersecurity Magazine podcast of the year, James Deacon, DCMS, talks to Hans Christian Rudolph and Philippa Jefferies about the new ETSI test specification for the ETSI EN 303 645, the world leading consumer IoT security standard.',
                    'They discuss what the standard is, who it affects, and the importance of standards for consumer security.',
                ],
                embed: 'CSM-Podcast-ETSI-Test-Specification-for-Secure-IoT-Consumer-Devices-with-James-Deacon-e1c35ul',
            },
            {
                title: 'Blockchain and Security with Ahmed Banafa',
                description: [
                    'Hans Christian Rudolph talks to Ahmed Banafa about Blockchain and its use for cybersecurity.',
                    'They discuss what blockchain is, its many applications, and how it can be used to guarantee greater security.',
                    'Ahmed Banafa is the author of the book ‘Blockchain Technology and Applications’ which explores the fundamentals and applications of Blockchain technology, as well as its relationship with Internet of Things (IoT), Artificial Intelligence (AI), Cybersecurity and Digital Transformation.',
                ],
                embed: 'CSM-Podcast-Blockchain-and-Security-with-Ahmed-Banafa-e1avi2c',
            },
            {
                title: 'Open-Source Software for Cybersecurity with Sandeep Shukla',
                description: [
                    'In the latest Cybersecurity Magazine Podcast, Philippa Jefferies and Hans Christian Rudolph talk to Sandeep Shukla, C3i Center, IIT Kanpur, about open-source software and its use for cybersecurity.',
                    'They discuss the importance of open-source software, its benefits and limitations, as well as the best way to find open-source security tools.',
                ],
                embed: 'CSM-Podcast-Open-Source-Software-for-Cybersecurity-with-Sandeep-Shukla-e199k98',
            },
            {
                title: 'LoRaWAN Security with Alper Yegin',
                description: [
                    'In the latest Cybersecurity Magazine Podcast, Philippa Jefferies and Hans Christian Rudolph talk to Alper Yegin, Actility, LoRa Alliance, about LoRaWAN.',
                    'They discuss what LoRaWAN is, the role it plays in the IoT and various use cases, as well as the security built into the network.',
                ],
                embed: 'CSM-Podcast-LoRaWAN-Security-with-Alper-Yegin-e17uref',
            },
            {
                title: 'Managing IT and OT System Security with Tom Madsen',
                description: [
                    'In the latest Cybersecurity Magazine Podcast, we welcome our new editorial board member Tom Madsen and talk to him about his work in security and how IT and OT systems are “growing together”.',
                    'We discuss the distinction between OT and IT systems, how they are becoming more integrated together, and the security challenges this can bring.',
                ],
                embed: 'CSM-Podcast-Managing-IT-and-OT-System-Security-with-Tom-Madsen-e15hvoi',
            },
            {
                title: 'Smart Grid Security with Rasmus Løvenstein Olsen',
                description: [
                    'In the latest Cybersecurity Magazine Podcast, we talk to Rasmus Løvenstein Olsen, Aalborg University, about his work in security and smart grid.',
                    'His research at Aalborg University, Denmark, lies in communication and ICT in smart grid and smart grid services, with focus on faults and cyber attack, both detection and mitigation techniques on making grid supply more reliable.',
                    'In this podcast we discuss the drivers behind smart grid technology, the security and privacy challenges, and how we can do better.',
                ],
                embed: 'CSM-Podcast-Smart-Grid-Security---Interview-with-Rasmus-Lvenstein-Olsen-evvkt9',
            },
            {
                title: 'Editorial Podcast: Cybersecurity Policy for 5G and Beyond',
                description: [
                    'In the latest editorial podcast from Cybersecurity Magazine, the editors discuss security policy for 5G technologies and beyond.',
                    'We talk about the importance of industry standards, the EU toolbox for 5G security, global discussions for common solutions and global standards, and look to the future of wireless technologies.',
                    'Anand Prasad, Hans Christian Rudolph, Rajeev Prasad, Philippa Jefferies.',
                ],
                links: [
                    {
                        label: 'Drill Down into the EU Toolbox for 5G Security',
                        href: 'https://cybersecurity-magazine.com/drill-down-into-the-eu-toolbox-for-5g-security/',
                    },
                ],
                embed: 'CSM-Editorial-Podcast---Cybersecurity-Policy-for-5G-and-Beyond-e13inn3',
            },
            {
                title: 'Security Awareness with Jonathan Hiroshi Rossi',
                description: [
                    'In the latest editorial podcast from Cybersecurity Magazine, we discuss the importance of security awareness with Jonathan Hiroshi Rossi, Saya University.',
                    'We talk about what security awareness means, variations in its approach for different countries and cultures, and what can be done to help improve it for better overall security.',
                ],
                embed: 'CSM-Podcast-Security-Awareness-with-Jonathan-Hiroshi-Rossi-e16fsg4',
            },
            {
                title: 'Quantum Safe Cryptography with Matt Campagna',
                description: [
                    'In this Cybersecurity Magazine Podcast Matt Campagna, ETSI TC Cyber QSC Chair, Amazon, talks to Philippa Jefferies and Rajeev Prasad about quantum safe cryptography.',
                    'They cover the threats that quantum technologies will pose to security, NIST’s selection of standard post-quantum cryptographic algorithms, and the challenges of widescale adoption.',
                ],
                embed: 'CSM-Podcast-Quantum-Safe-Cryptography-with-Matt-Campagna-e1u6lbl',
            },
            {
                title: 'Quantum Computing and Other Transformative Technologies with Ahmed Banafa',
                description: [
                    'In this podcast episode, Ahmed Banafa talks to Philippa Jefferies and Rajeev Prasad about quantum computing and its potential impact on communications and cybersecurity.',
                    'Ahmed Banafa is the author of the forthcoming book ‘Quantum Computing and Other Transformative Technologies’ which explores quantum computing as a transformative technology and its applications in communications, cryptography, teleportation, IoT, AI, and blockchain, in addition to the revolutionary concept of quantum internet.',
                ],
                links: [
                    { label: 'Book details', href: 'https://www.riverpublishers.com/book_details.php?book_id=973' },
                ],
                embed: 'CSM-Podcast-Quantum-Computing-and-Other-Transformative-Technologies-with-Ahmed-Banafa-e1ojkdj',
            },
            {
                title: 'The Importance of Standards with Alex Leadbeater',
                description: [
                    'In this Cybersecurity Magazine Podcast Alex Leadbeater talks to Philippa Jefferies and Hans Christian Rudolph about the role and importance of standards in cybersecurity.',
                    'They also chat about ETSI’s upcoming flagship Security Conference on the 3rd - 5th October 2022, in ETSI, Sophia Antipolis, France.',
                ],
                // TODO: the old page reused the Supply Chains player for this episode.
                // Add the correct id here (the part after /embed/episodes/ in the Anchor link).
            },
            {
                title: 'Security in Supply Chains with Jonathan Wood',
                description: [
                    'This month, Philippa Jefferies and Hans Christian Rudolph talk to Jonathan Wood about security in supply chains.',
                    'They chat about the security challenges specific to supply chains, how prepared organisations really are, and what can be done to protect your supply chains.',
                ],
                embed: 'CSM-Podcast-Security-in-Supply-Chains-e1kb792',
            },
            {
                title: 'Safety in AI with Roman Yampolskiy',
                description: [
                    'In this Cybersecurity Magazine Podcast, Rajeev Prasad and Philippa Jefferies talk to Roman Yampolskiy about safety and security in AI.',
                    'They discuss what safe AI really means, super intelligence, and the security challenges we face with the increased use of AI.',
                ],
                embed: 'CSM-Podcast-Safety-in-AI-with-Roman-Yampolskiy-e1hr5gs',
            },
            {
                title: 'Security and Production System Engineering with Edgar Weippl',
                description: [
                    'We talk to Edgar Weippl, SBA Research, University of Vienna, about his work in security and production systems.',
                    'We discuss why cyber security is a particular challenge for production system engineering, the impact that increased wireless connectivity in production systems can have, and how the industry can move forward in this area.',
                    'We also chat about the upcoming ARES conference (International Conference on Availability, Reliability and Security) which will be held virtually from August 17-20, 2021.',
                ],
                embed: 'CSM-Podcast-Security-and-Production-System-Engineering-with-Edgar-Weippl-e11aflg',
            },
        ],
    },
    {
        key: 'crucial-tech',
        name: 'Crucial Tech Podcast',
        blurb: 'Episodes from the Crucial Tech podcast.',
        anchor: 'crucialtech',
        episodes: [
            {
                title: 'Stupid Stuff in Tech',
                description: [
                    'Technology has a lot of wondrous things going on but it has its fair share of stupid things as well. We took a moment to look at four of the more stupid things in tech of the past two weeks in the new year.',
                ],
                embed: 'Episode-318---Stupid-stuff-in-tech-ep5b56',
            },
            {
                title: 'Airgap Networks: an absolute defense?',
                description: [
                    'We talk to a lot of companies developing digital security devices and systems. Virus scans catch about 50 percent of the attacks but don’t stop them from happening. Network solutions are too expensive and do little to protect against people doing stupid things behind the firewall. It has really seemed hopeless for a while and very frustrating.',
                    'Then we ran across Airgap.io. It’s affordable, scalable, and it stops ransomware from spreading throughout all connected devices in the network.',
                ],
                embed: 'Ep-3-9--Airgap-io-the-Holy-grail-of-ubiquitous-digital-security-ekf7kp',
            },
            {
                title: 'Phishing threatens US elections',
                description: [
                    'Between January and August 2020, the number of phishing sites detected by Google rose by more than 200,000 to 1,892,980.',
                    '“When you get that all too familiar barrage of spam emails, social engineers are betting that if you’re a MAGA supporter who received spoofed emails pitching progressive candidates or causes, you’ll click unsubscribe,” says Adam Levin, founder of Cyberscout. Levin explained that the emails are rigged to download malware, ransomware, or access your accounts when you click unsubscribe.',
                    'The dramatic increase is giving rise to an entire sub-industry dedicated to zero-trust technologies that are slowly coming to market. Maybe too slowly for the 2020 election cycle. We talked to two of them: Zero Fox and Airgap Networks.',
                ],
                embed: 'Episode-3-6-Phishing-is-on-the-rise-and-it-threatens-the-2020-Election-in-the-US-ej3dns',
            },
            {
                title: 'BlackHat wrap up, Part 1: How hostile states are hacking elections',
                description: [
                    'Our first re-run of the season is going back to our report on election hacking, a two-parter, that doesn’t dwell on the technology of elections as much as how they can be influenced. For several years we have heard about how technologically vulnerable our elections systems are, but it turns out that physically hacking a system is a lot harder and yields insignificant fruit in national elections. It is much easier to sway voters with disinformation.',
                ],
                embed: 'How-hostile-states-are-hacking-elections--Part-1-ei3n0k',
            },
            {
                title: 'Human error can still defeat cybersecurity tech',
                description: [
                    'As soon as the SolarWinds breach hit the news, press releases started pouring out of the cyber security industry with claims that their products or services would have prevented the breach, but talking to people in the trenches, that is a dangerous claim to believe. The truth is, human error and intention can defeat any security protocol or technology. We talked to Matthew Rosenquist and Steve Hanna about the only way to deal with security: vigilance.',
                ],
                embed: 'Episode-316-Human-error-can-still-defeat-any-cyber-security-technology-eoa9g5',
            },
            {
                title: 'Sometimes, a digital breach just isn’t your fault',
                description: [
                    'Even the most security-conscious people and organizations get hacked, so it’s not always something you can stop. We go back to talk with Sectigo’s VP of IoT security, Alan Grau, about how a security training firm got hacked through a common phishing scam, how deep the flaws in our technology are and finally, how Sectigo is helping companies make secure technology.',
                ],
                embed: 'Ep--3-7---Sometimes--a-digital-breach-just-isnt-your-fault-ejmk0c',
            },
            {
                title: 'Quantum computing is a security nightmare, but making it safe is a priority for Sectigo',
                description: [
                    'Some people think quantum computers are mostly hype. They are. We won’t see them come into real use for a decade. In the meantime, people are freaking out over how they can be used to make us all less safe. The good news is some companies, like Sectigo, are working on ways to make sure we are all safe when they actually become a reality. So grab a coffee and listen to our take on quantum computer security.',
                ],
                embed: 'Ep--3-3-Quantum-computing-is-a-security-nightmare--but-making-it-safe-is-a-priority-for-Sectigo-ei9hcb',
            },
            {
                title: 'BlackHat wrap up, Part 2: How foreign elections are being hacked',
                description: [
                    'In our last episode we reported on presentations at BlackHat USA 2020 about election interference. In this second part, we look specifically at the Russian and Chinese approaches to disinformation campaigns and how it is less technology hacking and more about strategic use of social media.',
                ],
                embed: 'Episode-3-2-BlackHat-wrap-up-on-how-foreign-elections-are-being-hacked-Part-2-ei5i0o',
            },
            {
                title: 'The vulnerability of the internet of things',
                description: [
                    'The Internet of Things (IoT) is growing faster than the original internet. Cisco Systems predicts that internet-connected devices will represent 75 percent of all the internet traffic in less than 10 years, and Gartner predicts that there will be five times more IoT devices in use than there are people on the planet. But more than 90 percent of all those devices are easily hackable and will remain so for the foreseeable future. There are some companies working hard to fix the problem but until manufacturers decide to start designing for security, it’s going to be a long road, indeed.',
                ],
                embed: 'Episode-215---The-vulnerability-of-the-internet-of-things-eajgid',
            },
        ],
    },
];
