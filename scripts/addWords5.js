const fs = require('fs');
const path = require('path');

const newWords = {
  sports: [
    { word: "კალათბურთი", clue: "თამაში ნარინჯისფერი ბურთით" },
    { word: "ფეხბურთი", clue: "მსოფლიოს ყველაზე პოპულარული სპორტი" },
    { word: "მძლეოსნობა", clue: "სპორტის დედოფალი" },
    { word: "ცურვა", clue: "წყლის სპორტი" },
    { word: "რაგბი", clue: "ოვალური ბურთით თამაში" },
    { word: "ჩოგბურთი", clue: "რეკეტით თამაში" },
    { word: "ფიგურული", clue: "სრიალი ყინულზე (სპორტი)" },
    { word: "ტანვარჯიში", clue: "მოქნილობის სპორტი" },
    { word: "ბილიარდი", clue: "მაგიდის თამაში ბურთებით და ჯოხით" },
    { word: "სნუკერი", clue: "ბილიარდის სახეობა" },
    { word: "პოკერი", clue: "ბანქოს თამაში" },
    { word: "ჰოკეი", clue: "გუნდური თამაში ყინულზე" },
    { word: "კერლინგი", clue: "ყინულის ჭადრაკი" },
    { word: "ბოულინგი", clue: "კეგლების წაქცევა ბურთით" },
    { word: "დარტსი", clue: "ისრების სროლა სამიზნეში" }
  ],
  mythology: [
    { word: "აქილევსი", clue: "ტროას ომის გმირი" },
    { word: "ჰერკულესი", clue: "რომაული სახელი ჰერაკლესი" },
    { word: "მედუზა", clue: "გველთმიანი გორგონა" },
    { word: "პეგასოსი", clue: "ფრთოსანი ცხენი" },
    { word: "კენტავრი", clue: "ნახევრად ცხენი, ნახევრად ადამიანი" },
    { word: "მინოტავრი", clue: "ხარისთავიანი ურჩხული" },
    { word: "ქიმერა", clue: "ცეცხლის მფრქვეველი ურჩხული" },
    { word: "ჰიდრა", clue: "მრავალთავიანი გველი" },
    { word: "ცერბერი", clue: "სამთავიანი ძაღლი, ჰადესის მცველი" },
    { word: "კიკლოპი", clue: "ცალთვალა ბუმბერაზი" },
    { word: "პოსეიდონი", clue: "ზღვის ღმერთი" },
    { word: "ჰადესი", clue: "მიწისქვეშეთის ღმერთი" },
    { word: "ზევსი", clue: "უზენაესი ღმერთი" },
    { word: "აპოლონი", clue: "მზის ღმერთი" },
    { word: "დიონისე", clue: "ღვინის ღმერთი" }
  ],
  culinary: [
    { word: "მაწონი", clue: "რძის ნაწარმი" },
    { word: "ნადუღი", clue: "რძის ნაწარმი პიტნით" },
    { word: "ხაჭაპური", clue: "ყველიანი ცომეული" },
    { word: "ლობიანი", clue: "ლობიოს ღვეზელი" },
    { word: "ფხლოვანი", clue: "მწვანილის ღვეზელი" },
    { word: "კუბდარი", clue: "სვანური ხორცის ღვეზელი" },
    { word: "ხინკალი", clue: "ცომში გახვეული ხორცი" },
    { word: "შქმერული", clue: "ქათამი ნივრით" },
    { word: "საცივი", clue: "ქათამი ნიგვზით" },
    { word: "ბაჟე", clue: "ნიგვზის საწებელი" },
    { word: "ტყემალი", clue: "მჟავე საწებელი" },
    { word: "აჯიკა", clue: "ცხარე სანელებელი" },
    { word: "ჩურჩხელა", clue: "ტკბილეული ნიგვზით" },
    { word: "გოზინაყი", clue: "საახალწლო ტკბილეული" },
    { word: "ფელამუში", clue: "ტკბილი სქელი ფაფა" }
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
