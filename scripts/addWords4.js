const fs = require('fs');
const path = require('path');

const newWords = {
  mythology: [
    { word: "პანდორა", clue: "პირველი ქალი ბერძნულ მითოლოგიაში" },
    { word: "პრომეთე", clue: "ღმერთებს ცეცხლი მოჰპარა" },
    { word: "ჰერაკლე", clue: "12 გმირობის შემსრულებელი" },
    { word: "აქილევსი", clue: "ტროას ომის უდიდესი გმირი" },
    { word: "ოდისევსი", clue: "ითაკას მეფე, ტროას ცხენის ავტორი" },
    { word: "ჰექტორი", clue: "ტროას პრინცი, აქილევსმა მოკლა" },
    { word: "აგამემნონი", clue: "მიკენის მეფე ტროას ომში" },
    { word: "პარისი", clue: "ელენე მოიტაცა" },
    { word: "სიზიფე", clue: "ქვას მიაგორებდა მთაზე" },
    { word: "ტანტალოსი", clue: "შიმშილით ისჯებოდა წყალში" },
    { word: "იკაროსი", clue: "მზემდე აფრინდა" },
    { word: "დედალოსი", clue: "ლაბირინთის შემქმნელი" },
    { word: "ორფევსი", clue: "მუსიკოსი, რომელიც მიწისქვეშეთში ჩავიდა" },
    { word: "ევრიდიკე", clue: "ორფევსის ცოლი" },
    { word: "ნარცისი", clue: "საკუთარი თავი შეუყვარდა" }
  ],
  culinary: [
    { word: "ხარჩო", clue: "ქართული ძროხის ხორცის წვნიანი კაკლით" },
    { word: "ჩიხირთმა", clue: "ქართული ქათმის წვნიანი" },
    { word: "მჭადი", clue: "სიმინდის ფქვილის პური" },
    { word: "ღომი", clue: "სიმინდის მარცვლეულის კერძი მეგრულად" },
    { word: "ელარჯი", clue: "ღომი სულგუნით" },
    { word: "გებჟალია", clue: "მეგრული ყველის რულეტი პიტნით" },
    { word: "შქმერული", clue: "ქათამი ნივრიან სოუსში" },
    { word: "ოსტრი", clue: "ცხარე ხორცის კერძი" },
    { word: "ფხლოვანი", clue: "ისპანახის ან სხვა ფხლის ღვეზელი" },
    { word: "ლობიანი", clue: "ლობიოს ღვეზელი" },
    { word: "კუბდარი", clue: "სვანური ხორცის ღვეზელი" },
    { word: "ტარხუნა", clue: "მწვანილი, საიდანაც ცნობილი ლიმონათი მზადდება" },
    { word: "თაფლი", clue: "ფუტკრის მიერ დამზადებული სიტკბო" },
    { word: "მაწონი", clue: "ქართული რძის პროდუქტი" },
    { word: "ნადუღი", clue: "ხაჭოსებრი რძის პროდუქტი" }
  ],
  history: [
    { word: "ნაპოლეონი", clue: "საფრანგეთის იმპერატორი" },
    { word: "ბონაპარტი", clue: "ნაპოლეონის გვარი" },
    { word: "ვატერლოო", clue: "ნაპოლეონის ბოლო ბრძოლა" },
    { word: "ჩერჩილი", clue: "ბრიტანეთის პრემიერ-მინისტრი მეორე მსოფლიო ომში" },
    { word: "რუზველტი", clue: "აშშ-ს პრეზიდენტი მეორე მსოფლიო ომში" },
    { word: "ლინკოლნი", clue: "აშშ-ს პრეზიდენტი სამოქალაქო ომის დროს" },
    { word: "ვაშინგტონი", clue: "აშშ-ს პირველი პრეზიდენტი" },
    { word: "გარიბალდი", clue: "იტალიის გამაერთიანებელი" },
    { word: "ბისმარკი", clue: "გერმანიის 'რკინის კანცლერი'" },
    { word: "ჩინგიზხანი", clue: "მონღოლთა დიდი ლიდერი" }
  ],
  sports: [
    { word: "კარატე", clue: "იაპონური საბრძოლო ხელოვნება" },
    { word: "ძიუდო", clue: "იაპონური ჭიდაობა" },
    { word: "სუმო", clue: "იაპონური მძიმე წონის ჭიდაობა" },
    { word: "კრივი", clue: "რინგზე ხელთათმანებით ბრძოლა" },
    { word: "ჩოგბურთი", clue: "თამაში ჩოგნით და ყვითელი ბურთით" },
    { word: "ბეისბოლი", clue: "ამერიკული თამაში ბიტით" },
    { word: "გოლფი", clue: "პატარა ბურთის ორმოში ჩაგდება ჯოხით" },
    { word: "ჭადრაკი", clue: "გონებრივი სპორტი დაფაზე 64 უჯრით" },
    { word: "შაში", clue: "გონებრივი თამაში დაფაზე" },
    { word: "ალპინიზმი", clue: "მთამსვლელობა" }
  ],
  cinema: [
    { word: "კინოთეატრი", clue: "ადგილი ფილმების სანახავად" },
    { word: "რეჟისორი", clue: "ფილმის დამდგმელი" },
    { word: "მსახიობი", clue: "როლის შემსრულებელი" },
    { word: "პროდიუსერი", clue: "ფილმის ფინანსური მმართველი" },
    { word: "დუბლი", clue: "კადრის გამეორება გადაღებისას" },
    { word: "კასტინგი", clue: "მსახიობების შერჩევა" },
    { word: "პრემიერა", clue: "ფილმის პირველი ჩვენება" },
    { word: "ანიმაცია", clue: "ნახატი ფილმი (მულტფილმი)" },
    { word: "კომედია", clue: "სასაცილო ჟანრი" },
    { word: "დრამა", clue: "სერიოზული ჟანრი" }
  ]
};

const themesPath = path.join(__dirname, '../src/data/themes');

for (const [theme, words] of Object.entries(newWords)) {
  const filePath = path.join(themesPath, `${theme}.ts`);
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // filter out words that already exist
    const filteredWords = words.filter(w => !content.includes(`word: "${w.word}"`));
    
    if (filteredWords.length === 0) continue;
    
    const wordStrings = filteredWords.map(w => `  { word: "${w.word}", clue: "${w.clue}" }`).join(',\n');
    
    // Find the last bracket of the array
    const insertIndex = content.lastIndexOf('];');
    if (insertIndex !== -1) {
      const beforeInsert = content.substring(0, insertIndex).trim();
      const needsComma = !beforeInsert.endsWith(',');
      
      const newContent = content.slice(0, insertIndex) + (needsComma ? ',\n' : '\n') + wordStrings + '\n' + content.slice(insertIndex);
      fs.writeFileSync(filePath, newContent);
      console.log(`Added ${filteredWords.length} words to ${theme}.ts`);
    }
  }
}
