export type CardRarity = 'common' | 'rare' | 'epic' | 'legendary';
export type CardCategory = 'monuments' | 'culture' | 'nature' | 'heroes';

export interface CollectibleCard {
  id: string;
  title: string;
  category: CardCategory;
  categoryName: string;
  rarity: CardRarity;
  icon: string;
  era: string;
  location: string;
  fact: string;
}

export const RARITY_INFO: Record<CardRarity, { name: string; color: string; bgColor: string; borderColor: string }> = {
  common: { name: 'ჩვეულებრივი', color: '#495057', bgColor: '#F1F3F5', borderColor: '#CED4DA' },
  rare: { name: 'იშვიათი', color: '#1C7ED6', bgColor: '#E7F5FF', borderColor: '#74C0FC' },
  epic: { name: 'ეპიკური', color: '#7048E8', bgColor: '#F3F0FF', borderColor: '#B197FC' },
  legendary: { name: 'ლეგენდარული', color: '#D9480F', bgColor: '#FFF4E6', borderColor: '#FF922B' },
};

export const COLLECTIBLE_CARDS: CollectibleCard[] = [
  // 1. MONUMENTS (ისტორიული ძეგლები)
  {
    id: 'card-vardzia',
    title: 'ვარძია',
    category: 'monuments',
    categoryName: 'ძეგლები',
    rarity: 'legendary',
    icon: '🏰',
    era: 'XII საუკუნე',
    location: 'ასპინძა, სამცხე',
    fact: 'თამარ მეფის ეპოქის კლდეში ნაკვეთი გიგანტური სამონასტრო ქალაქი 13 სართულად, სადაც 600-ზე მეტი სათავსო და საიდუმლო გვირაბია.'
  },
  {
    id: 'card-svetitskhoveli',
    title: 'სვეტიცხოველი',
    category: 'monuments',
    categoryName: 'ძეგლები',
    rarity: 'legendary',
    icon: '⛪',
    era: 'XI საუკუნე',
    location: 'მცხეთა',
    fact: 'საქართველოს მთავარი საპატრიარქო ტაძარი, სადაც გადმოცემით დაკრძალულია უფლის კვართი და წმინდა ელია წინასწარმეტყველის მოსასხამი.'
  },
  {
    id: 'card-gergeti',
    title: 'გერგეტის სამება',
    category: 'monuments',
    categoryName: 'ძეგლები',
    rarity: 'epic',
    icon: '🏔️',
    era: 'XIV საუკუნე',
    location: 'ყაზბეგი, სტეფანწმინდა',
    fact: 'ზღვის დონიდან 2170 მეტრზე, მყინვარწვერის ძირას აღმართული ტაძარი, რომელიც საქართველოს მთიანი სილამაზის მთავარი სიმბოლოა.'
  },
  {
    id: 'card-uplistsikhe',
    title: 'უფლისციხე',
    category: 'monuments',
    categoryName: 'ძეგლები',
    rarity: 'epic',
    icon: '🗿',
    era: 'ძვ.წ. I ათასწლეული',
    location: 'გორი, შიდა ქართლი',
    fact: 'კლდეში გამოკვეთილი ერთ-ერთი უძველესი ურბანული დასახლება კავკასიაში, სადაც ანტიკური თეატრი და წარმართული ტაძრებია შემორჩენილი.'
  },
  {
    id: 'card-gelati',
    title: 'გელათის მონასტერი',
    category: 'monuments',
    categoryName: 'ძეგლები',
    rarity: 'epic',
    icon: '📜',
    era: 'XII საუკუნე (1106 წ.)',
    location: 'ქუთაისი, იმერეთი',
    fact: 'დავით აღმაშენებლის მიერ დაარსებული აკადემია და სამეფო საძვალე, რომელსაც შუა საუკუნეებში „საქართველოს ათენს“ უწოდებდნენ.'
  },
  {
    id: 'card-shatili',
    title: 'შატილის ციხე-სოფელი',
    category: 'monuments',
    categoryName: 'ძეგლები',
    rarity: 'rare',
    icon: '🛡️',
    era: 'შუა საუკუნეები',
    location: 'ხევსურეთი',
    fact: 'კლდეზე შეფენილი 60-ზე მეტი შეკრული კოშკურა სახლი, რომელიც ერთდროულად საცხოვრებელიც იყო და მტრისგან მიუდგომელი ციხესიმაგრეც.'
  },

  // 2. CULTURE & HERITAGE (კულტურა და მემკვიდრეობა)
  {
    id: 'card-qvevri',
    title: 'ქართული ქვევრი',
    category: 'culture',
    categoryName: 'კულტურა',
    rarity: 'legendary',
    icon: '🏺',
    era: '8000 წელი (ძვ.წ. VI ათასწლეული)',
    location: 'საქართველო',
    fact: 'UNESCO-ს არამატერიალური მემკვიდრეობა: მიწაში ჩაფლული თიხის ჭურჭელი ღვინის დასაყენებლად, რითაც საქართველო მსოფლიოში ღვინის აკვნადაა აღიარებული.'
  },
  {
    id: 'card-chakrulo',
    title: 'ჩაკრულო',
    category: 'culture',
    categoryName: 'კულტურა',
    rarity: 'legendary',
    icon: '🎶',
    era: 'უძველესი ხალხური',
    location: 'კახეთი',
    fact: '1977 წელს NASA-ს კოსმოსურმა ზონდმა „Voyager“-მა კაცობრიობის საუკეთესო მუსიკალურ გზავნილებს შორის კოსმოსში ჩაკრულოს ჩანაწერი გაუშვა.'
  },
  {
    id: 'card-asomtavruli',
    title: 'ქართული დამწერლობა',
    category: 'culture',
    categoryName: 'კულტურა',
    rarity: 'epic',
    icon: '🔤',
    era: 'ასომთავრული, ნუსხური, მხედრული',
    location: 'საქართველო',
    fact: 'მსოფლიოს 14 დამოუკიდებელ ანბანურ დამწერლობათა შორის ერთ-ერთი, რომლის სამივე ცოცხალი სისტემა UNESCO-ს ძეგლთა ნუსხაშია.'
  },
  {
    id: 'card-chokha',
    title: 'ეროვნული ჩოხა',
    category: 'culture',
    categoryName: 'კულტურა',
    rarity: 'rare',
    icon: '🥋',
    era: 'IX-XIX საუკუნეები',
    location: 'სრულიად საქართველო',
    fact: 'ქართველი მამაკაცის ტრადიციული სამოსი გულსაკიდი მასრებით, რომელიც რაინდული ღირსების, ვაჟკაცობისა და მოხდენილობის სიმბოლოა.'
  },
  {
    id: 'card-panduri',
    title: 'ქართული ფანდური',
    category: 'culture',
    categoryName: 'კულტურა',
    rarity: 'common',
    icon: '🪕',
    era: 'ხალხური საკრავი',
    location: 'აღმოსავლეთ საქართველო',
    fact: 'სამსიმიანი ტრადიციული ხალხური საკრავი, რომელიც საუკუნეების მანძილზე ლექსისა და მელოდიის განუყოფელი თანამგზავრია.'
  },
  {
    id: 'card-khachapuri',
    title: 'ქართული ხაჭაპური',
    category: 'culture',
    categoryName: 'კულტურა',
    rarity: 'common',
    icon: '🧀',
    era: 'ტრადიციული კულინარია',
    location: 'იმერეთი, აჭარა, მეგრული',
    fact: 'ქართული გასტრონომიის უგემრიელესი შედევრი, რომელიც აღიარებულია საქართველოს არამატერიალურ კულტურულ მემკვიდრეობად.'
  },

  // 3. NATURE & FAUNA (ბუნება და ფაუნა)
  {
    id: 'card-jikhvi',
    title: 'კავკასიური ჯიხვი',
    category: 'nature',
    categoryName: 'ბუნება',
    rarity: 'legendary',
    icon: '🐐',
    era: 'ენდემური სახეობა',
    location: 'კავკასიონის მაღალმთიანეთი',
    fact: 'მხოლოდ კავკასიაში მობინადრე დიდებული გარეული თხა მასიური მოხრილი რქებით, რომელიც ციცაბო კლდეებზე წარმოუდგენელი სიმარდით გადაადგილდება.'
  },
  {
    id: 'card-shkhara',
    title: 'შხარა',
    category: 'nature',
    categoryName: 'ბუნება',
    rarity: 'epic',
    icon: '🏔️',
    era: '5,201 მეტრი',
    location: 'სვანეთი, კავკასიონი',
    fact: 'საქართველოს უმაღლესი მწვერვალი და ბეჟენგის კედლის გვირგვინი, უშგულის სოფლის ზემოთ აღმართული ყინულოვანი გოლიათი.'
  },
  {
    id: 'card-leopard',
    title: 'კავკასიური ჯიქი (ლეოპარდი)',
    category: 'nature',
    categoryName: 'ბუნება',
    rarity: 'legendary',
    icon: '🐆',
    era: 'წითელი ნუსხა',
    location: 'ვაშლოვანი, თუშეთი',
    fact: 'კავკასიის უიშვიათესი და ყველაზე იდუმალი მტაცებელი, რომელსაც რუსთაველი „ვეფხისტყაოსანში“ ახსენებს.'
  },
  {
    id: 'card-ritza',
    title: 'რიწის ტბა',
    category: 'nature',
    categoryName: 'ბუნება',
    rarity: 'rare',
    icon: '🌊',
    era: 'მთის ტბა',
    location: 'აფხაზეთი',
    fact: 'ზღვის დონიდან 950 მეტრზე, ტყით დაბურულ მთებში ჩაკარგული თვალწარმტაცი ტბა, რომლის სიღრმე 130 მეტრს აღწევს.'
  },
  {
    id: 'card-borjomi-spring',
    title: 'ბორჯომის წყალი',
    category: 'nature',
    categoryName: 'ბუნება',
    rarity: 'common',
    icon: '💧',
    era: '1500 წლის ისტორია',
    location: 'ბორჯომის ხეობა',
    fact: 'დედამიწის 8-10 კილომეტრის სიღრმიდან ბუნებრივი წნევით ამოსული ვულკანური მინერალური წყალი, ცნობილი სამკურნალო თვისებებით.'
  },
  {
    id: 'card-kolkheti-boxwood',
    title: 'კოლხური ბზა',
    category: 'nature',
    categoryName: 'ბუნება',
    rarity: 'common',
    icon: '🌿',
    era: 'მესამეული პერიოდის რელიქტი',
    location: 'კოლხეთის ტყეები',
    fact: 'კავკასიის უძველესი მარადმწვანე მცენარე, რომელიც საუკუნეებს უძლებს და მისი მერქანი რკინასავით მძიმე და მკვრივია.'
  },

  // 4. HISTORICAL HEROES (დიდი მოღვაწეები)
  {
    id: 'card-tamar',
    title: 'თამარ მეფე',
    category: 'heroes',
    categoryName: 'მოღვაწეები',
    rarity: 'legendary',
    icon: '👑',
    era: '1184–1213 წწ.',
    location: 'ოქროს ხანა',
    fact: 'საქართველოს პირველი ქალი მონარქი, რომლის ეპოქაშიც ქვეყანამ პოლიტიკური, კულტურული და ეკონომიკური განვითარების უმაღლეს მწვერვალს მიაღწია.'
  },
  {
    id: 'card-david',
    title: 'დავით IV აღმაშენებელი',
    category: 'heroes',
    categoryName: 'მოღვაწეები',
    rarity: 'legendary',
    icon: '⚔️',
    era: '1089–1125 წწ.',
    location: 'დიდგორი, გელათი',
    fact: 'დიდგორის „ძლევაი საკვირველის“ გმირი, რომელმაც გააერთიანა საქართველო, გაათავისუფლა თბილისი და დააარსა გელათის აკადემია.'
  },
  {
    id: 'card-rustaveli',
    title: 'შოთა რუსთაველი',
    category: 'heroes',
    categoryName: 'მოღვაწეები',
    rarity: 'legendary',
    icon: '📖',
    era: 'XII საუკუნე',
    location: 'რუსთავი, იერუსალიმი',
    fact: 'მსოფლიო რენესანსის წინამორბედი გენიოსი, „ვეფხისტყაოსნის“ ავტორი, რომელმაც ადამიანური მეგობრობისა და სიყვარულის უკვდავი ჰიმნი შექმნა.'
  },
  {
    id: 'card-ilia',
    title: 'ილია ჭავჭავაძე',
    category: 'heroes',
    categoryName: 'მოღვაწეები',
    rarity: 'epic',
    icon: '✍️',
    era: '1837–1907 წწ.',
    location: 'ყვარელი, საგურამო',
    fact: '„მამული, ენა, სარწმუნოება“ — ერის სულიერი მამა, მწერალი, პუბლიცისტი და საზოგადო მოღვაწე, ქართველთა შორის წერა-კითხვის გამავრცელებელი.'
  },
  {
    id: 'card-pirosmani',
    title: 'ნიკო ფიროსმანი',
    category: 'heroes',
    categoryName: 'მოღვაწეები',
    rarity: 'epic',
    icon: '🎨',
    era: '1862–1918 წწ.',
    location: 'მირზაანი, თბილისი',
    fact: 'მსოფლიო დონის ქართველი თვითნასწავლი მხატვარი (პრიმიტივისტი), რომლის ნახატებიც პარიზის ლუვრსა და მსოფლიოს უდიდეს მუზეუმებშია გამოფენილი.'
  },
  {
    id: 'card-gorgasali',
    title: 'ვახტანგ I გორგასალი',
    category: 'heroes',
    categoryName: 'მოღვაწეები',
    rarity: 'epic',
    icon: '🐺',
    era: 'V საუკუნე',
    location: 'თბილისი, მცხეთა',
    fact: 'ქართლის ძლევამოსილი მეფე („მგელთავა“), რომელმაც ლეგენდის თანახმად თბილისის თბილ წყლებზე ნადირობისას დააარსა საქართველოს დღევანდელი დედაქალაქი.'
  }
];
