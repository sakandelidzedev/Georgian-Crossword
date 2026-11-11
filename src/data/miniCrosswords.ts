export interface MiniWord {
  id: string;
  number: number;
  direction: 'across' | 'down';
  row: number;
  col: number;
  word: string;
  clue: string;
}

export interface MiniCrossword {
  id: string;
  name: string;
  rows: number;
  cols: number;
  words: MiniWord[];
}

export const MINI_CROSSWORDS: MiniCrossword[] = [
  {
    "id": "mini-1",
    "name": "დილის ყავა",
    "rows": 5,
    "cols": 5,
    "words": [
      {
        "id": "0-0-down",
        "number": 1,
        "direction": "down",
        "row": 0,
        "col": 0,
        "word": "ღვინო",
        "clue": "ყურძნისგან დამზადებული ალკოჰოლური სასმელი"
      },
      {
        "id": "0-1-down",
        "number": 2,
        "direction": "down",
        "row": 0,
        "col": 1,
        "word": "ძაღლი",
        "clue": "ადამიანის საუკეთესო მეგობარი ცხოველი"
      },
      {
        "id": "0-4-down",
        "number": 3,
        "direction": "down",
        "row": 0,
        "col": 4,
        "word": "წიგნი",
        "clue": "ცოდნის წყარო, ფურცლების კრებული"
      },
      {
        "id": "1-0-across",
        "number": 4,
        "direction": "across",
        "row": 1,
        "col": 0,
        "word": "ვაშლი",
        "clue": "პოპულარული ხილი, წითელი ან მწვანე"
      },
      {
        "id": "1-2-down",
        "number": 5,
        "direction": "down",
        "row": 1,
        "col": 2,
        "word": "შავი",
        "clue": "ყველაზე მუქი ფერი"
      },
      {
        "id": "1-3-down",
        "number": 6,
        "direction": "down",
        "row": 1,
        "col": 3,
        "word": "ლომი",
        "clue": "ცხოველთა მეფე"
      }
    ]
  },
  {
    "id": "mini-2",
    "name": "სწრაფი გონება",
    "rows": 5,
    "cols": 5,
    "words": [
      {
        "id": "0-3-down",
        "number": 1,
        "direction": "down",
        "row": 0,
        "col": 3,
        "word": "თევზი",
        "clue": "წყალში მცხოვრები ცხოველი"
      },
      {
        "id": "1-1-across",
        "number": 2,
        "direction": "across",
        "row": 1,
        "col": 1,
        "word": "მზე",
        "clue": "ჩვენი მზის სისტემის ცენტრი"
      },
      {
        "id": "1-1-down",
        "number": 2,
        "direction": "down",
        "row": 1,
        "col": 1,
        "word": "მეფე",
        "clue": "მონარქი, სახელმწიფოს მეთაური"
      },
      {
        "id": "1-2-down",
        "number": 3,
        "direction": "down",
        "row": 1,
        "col": 2,
        "word": "ზღვა",
        "clue": "მარილიანი წყლის დიდი აუზი"
      },
      {
        "id": "2-0-across",
        "number": 4,
        "direction": "across",
        "row": 2,
        "col": 0,
        "word": "ლეღვი",
        "clue": "ტკბილი, თესლებიანი ხილი"
      }
    ]
  },
  {
    "id": "mini-3",
    "name": "მზის სხივი",
    "rows": 5,
    "cols": 5,
    "words": [
      {
        "id": "0-2-down",
        "number": 1,
        "direction": "down",
        "row": 0,
        "col": 2,
        "word": "ხორცი",
        "clue": "ცხოველური წარმოშობის საკვები"
      },
      {
        "id": "0-4-down",
        "number": 2,
        "direction": "down",
        "row": 0,
        "col": 4,
        "word": "კატა",
        "clue": "პოპულარული შინაური ცხოველი"
      },
      {
        "id": "1-0-across",
        "number": 3,
        "direction": "across",
        "row": 1,
        "col": 0,
        "word": "სკოლა",
        "clue": "საგანმანათლებლო დაწესებულება"
      },
      {
        "id": "1-0-down",
        "number": 3,
        "direction": "down",
        "row": 1,
        "col": 0,
        "word": "სიძე",
        "clue": "შვილის ქმარი"
      },
      {
        "id": "1-1-down",
        "number": 4,
        "direction": "down",
        "row": 1,
        "col": 1,
        "word": "კატა",
        "clue": "პოპულარული შინაური ცხოველი"
      },
      {
        "id": "1-3-down",
        "number": 5,
        "direction": "down",
        "row": 1,
        "col": 3,
        "word": "ლუდი",
        "clue": "ალკოჰოლური სასმელი ქერისგან"
      }
    ]
  },
  {
    "id": "mini-4",
    "name": "თბილისური დილა",
    "rows": 5,
    "cols": 5,
    "words": [
      {
        "id": "0-3-down",
        "number": 1,
        "direction": "down",
        "row": 0,
        "col": 3,
        "word": "სახლი",
        "clue": "ადამიანის საცხოვრებელი"
      },
      {
        "id": "1-1-across",
        "number": 2,
        "direction": "across",
        "row": 1,
        "col": 1,
        "word": "მთა",
        "clue": "დედამიწის ზედაპირის მაღალი ფორმა"
      },
      {
        "id": "1-1-down",
        "number": 2,
        "direction": "down",
        "row": 1,
        "col": 1,
        "word": "მიწა",
        "clue": "დედამიწის მყარი ზედაპირი"
      },
      {
        "id": "1-2-down",
        "number": 3,
        "direction": "down",
        "row": 1,
        "col": 2,
        "word": "თავი",
        "clue": "სხეულის ზედა ნაწილი"
      },
      {
        "id": "4-0-across",
        "number": 4,
        "direction": "across",
        "row": 4,
        "col": 0,
        "word": "ჩაი",
        "clue": "ცხელი სასმელი ფოთლებისგან"
      }
    ]
  },
  {
    "id": "mini-5",
    "name": "ლურჯი ცა",
    "rows": 5,
    "cols": 5,
    "words": [
      {
        "id": "0-0-across",
        "number": 1,
        "direction": "across",
        "row": 0,
        "col": 0,
        "word": "პარკი",
        "clue": "დასასვენებელი მწვანე ზონა ქალაქში"
      },
      {
        "id": "0-1-down",
        "number": 2,
        "direction": "down",
        "row": 0,
        "col": 1,
        "word": "ატამი",
        "clue": "ბუსუსიანი ტკბილი ხილი"
      },
      {
        "id": "0-3-down",
        "number": 3,
        "direction": "down",
        "row": 0,
        "col": 3,
        "word": "კარი",
        "clue": "შენობაში შესასვლელი"
      },
      {
        "id": "1-1-across",
        "number": 4,
        "direction": "across",
        "row": 1,
        "col": 1,
        "word": "ტბა",
        "clue": "ხმელეთით შემოსაზღვრული წყალი"
      },
      {
        "id": "1-2-down",
        "number": 5,
        "direction": "down",
        "row": 1,
        "col": 2,
        "word": "ბაღი",
        "clue": "ხეხილით ან ყვავილებით გაშენებული ადგილი"
      }
    ]
  },
  {
    "id": "mini-6",
    "name": "მთის ნიავი",
    "rows": 5,
    "cols": 5,
    "words": [
      {
        "id": "0-2-down",
        "number": 1,
        "direction": "down",
        "row": 0,
        "col": 2,
        "word": "წყალი",
        "clue": "სიცოცხლისთვის აუცილებელი სითხე"
      },
      {
        "id": "0-3-down",
        "number": 2,
        "direction": "down",
        "row": 0,
        "col": 3,
        "word": "დედა",
        "clue": "ქალი მშობელი"
      },
      {
        "id": "1-1-across",
        "number": 3,
        "direction": "across",
        "row": 1,
        "col": 1,
        "word": "ტყე",
        "clue": "ხეებით დაფარული დიდი ტერიტორია"
      },
      {
        "id": "1-1-down",
        "number": 3,
        "direction": "down",
        "row": 1,
        "col": 1,
        "word": "ტაფა",
        "clue": "საჭმლის შესაწვავი ჭურჭელი"
      },
      {
        "id": "4-0-across",
        "number": 4,
        "direction": "across",
        "row": 4,
        "col": 0,
        "word": "ტაიგა",
        "clue": "რუსული ტყე"
      }
    ]
  },
  {
    "id": "mini-7",
    "name": "მწვანე ბაღი",
    "rows": 5,
    "cols": 5,
    "words": [
      {
        "id": "0-1-down",
        "number": 1,
        "direction": "down",
        "row": 0,
        "col": 1,
        "word": "ხიდი",
        "clue": "ნაგებობა მდინარეზე გადასასვლელად"
      },
      {
        "id": "0-3-down",
        "number": 2,
        "direction": "down",
        "row": 0,
        "col": 3,
        "word": "ხიდი",
        "clue": "ნაგებობა მდინარეზე გადასასვლელად"
      },
      {
        "id": "1-0-across",
        "number": 3,
        "direction": "across",
        "row": 1,
        "col": 0,
        "word": "ჩიტი",
        "clue": "მფრინავი ცხოველი"
      },
      {
        "id": "1-0-down",
        "number": 3,
        "direction": "down",
        "row": 1,
        "col": 0,
        "word": "ჩელო",
        "clue": "დიდი ვიოლინო"
      },
      {
        "id": "1-2-down",
        "number": 4,
        "direction": "down",
        "row": 1,
        "col": 2,
        "word": "ტიტა",
        "clue": "გაზაფხულის ლამაზი ყვავილი"
      },
      {
        "id": "2-1-across",
        "number": 5,
        "direction": "across",
        "row": 2,
        "col": 1,
        "word": "დიდი",
        "clue": "ზომით მოზრდილი"
      },
      {
        "id": "4-0-across",
        "number": 6,
        "direction": "across",
        "row": 4,
        "col": 0,
        "word": "ოჯახი",
        "clue": "ერთად მცხოვრები ნათესავების ჯგუფი"
      }
    ]
  },
  {
    "id": "mini-8",
    "name": "ოქროს შემოდგომა",
    "rows": 5,
    "cols": 5,
    "words": [
      {
        "id": "0-1-down",
        "number": 1,
        "direction": "down",
        "row": 0,
        "col": 1,
        "word": "ჯარი",
        "clue": "ქვეყნის შეიარაღებული ძალები"
      },
      {
        "id": "0-2-down",
        "number": 2,
        "direction": "down",
        "row": 0,
        "col": 2,
        "word": "ჯარი",
        "clue": "ქვეყნის შეიარაღებული ძალები"
      },
      {
        "id": "0-3-down",
        "number": 3,
        "direction": "down",
        "row": 0,
        "col": 3,
        "word": "ოთახი",
        "clue": "შენობის შიდა ნაწილი"
      },
      {
        "id": "0-4-down",
        "number": 4,
        "direction": "down",
        "row": 0,
        "col": 4,
        "word": "კინო",
        "clue": "ფილმების საჩვენებელი ადგილი"
      },
      {
        "id": "1-0-across",
        "number": 5,
        "direction": "across",
        "row": 1,
        "col": 0,
        "word": "საათი",
        "clue": "დროის საზომი ხელსაწყო"
      },
      {
        "id": "1-0-down",
        "number": 5,
        "direction": "down",
        "row": 1,
        "col": 0,
        "word": "სუმო",
        "clue": "დიდი ადამიანების ჭიდაობა"
      }
    ]
  },
  {
    "id": "mini-9",
    "name": "ზღაპრული სამყარო",
    "rows": 5,
    "cols": 5,
    "words": [
      {
        "id": "0-2-down",
        "number": 1,
        "direction": "down",
        "row": 0,
        "col": 2,
        "word": "ქარი",
        "clue": "ჰაერის მოძრაობა"
      },
      {
        "id": "0-4-down",
        "number": 2,
        "direction": "down",
        "row": 0,
        "col": 4,
        "word": "ციხე",
        "clue": "გამაგრებული ნაგებობა ან საპატიმრო"
      },
      {
        "id": "1-0-across",
        "number": 3,
        "direction": "across",
        "row": 1,
        "col": 0,
        "word": "სკამი",
        "clue": "დასაჯდომი ავეჯი"
      },
      {
        "id": "1-0-down",
        "number": 3,
        "direction": "down",
        "row": 1,
        "col": 0,
        "word": "საჭე",
        "clue": "მანქანის სამართავი"
      },
      {
        "id": "1-1-down",
        "number": 4,
        "direction": "down",
        "row": 1,
        "col": 1,
        "word": "კაცი",
        "clue": "ზრდასრული მამრობითი სქესის ადამიანი"
      },
      {
        "id": "1-3-down",
        "number": 5,
        "direction": "down",
        "row": 1,
        "col": 3,
        "word": "მამა",
        "clue": "მამაკაცი მშობელი"
      }
    ]
  },
  {
    "id": "mini-10",
    "name": "ცისარტყელა",
    "rows": 5,
    "cols": 5,
    "words": [
      {
        "id": "0-1-down",
        "number": 1,
        "direction": "down",
        "row": 0,
        "col": 1,
        "word": "ქუჩა",
        "clue": "გზა დასახლებულ პუნქტში"
      },
      {
        "id": "0-2-down",
        "number": 2,
        "direction": "down",
        "row": 0,
        "col": 2,
        "word": "ძროხა",
        "clue": "შინაური ცხოველი, გვაძლევს რძეს"
      },
      {
        "id": "0-3-down",
        "number": 3,
        "direction": "down",
        "row": 0,
        "col": 3,
        "word": "პირი",
        "clue": "საკვების მისაღები ორგანო"
      },
      {
        "id": "1-0-across",
        "number": 4,
        "direction": "across",
        "row": 1,
        "col": 0,
        "word": "პური",
        "clue": "ცომისგან გამომცხვარი საკვები"
      },
      {
        "id": "1-0-down",
        "number": 4,
        "direction": "down",
        "row": 1,
        "col": 0,
        "word": "პირი",
        "clue": "საკვების მისაღები ორგანო"
      },
      {
        "id": "4-0-across",
        "number": 5,
        "direction": "across",
        "row": 4,
        "col": 0,
        "word": "იგავი",
        "clue": "დამრიგებლური ამბავი ცხოველებზე"
      }
    ]
  },
  {
    "id": "mini-11",
    "name": "იმერული ეზო",
    "rows": 5,
    "cols": 5,
    "words": [
      {
        "id": "0-1-down",
        "number": 1,
        "direction": "down",
        "row": 0,
        "col": 1,
        "word": "ჯვარი",
        "clue": "ქრისტიანობის სიმბოლო"
      },
      {
        "id": "0-2-down",
        "number": 2,
        "direction": "down",
        "row": 0,
        "col": 2,
        "word": "ბებია",
        "clue": "მშობლის დედა"
      },
      {
        "id": "0-3-down",
        "number": 3,
        "direction": "down",
        "row": 0,
        "col": 3,
        "word": "კლდე",
        "clue": "დიდი ქვის მთა"
      },
      {
        "id": "0-4-down",
        "number": 4,
        "direction": "down",
        "row": 0,
        "col": 4,
        "word": "წინდა",
        "clue": "ფეხზე ჩასაცმელი თხელი ქსოვილი"
      },
      {
        "id": "1-0-across",
        "number": 5,
        "direction": "across",
        "row": 1,
        "col": 0,
        "word": "ყველი",
        "clue": "რძისგან დამზადებული პროდუქტი"
      },
      {
        "id": "1-0-down",
        "number": 5,
        "direction": "down",
        "row": 1,
        "col": 0,
        "word": "ყური",
        "clue": "სმენის ორგანო"
      }
    ]
  },
  {
    "id": "mini-12",
    "name": "კავკასიონი",
    "rows": 5,
    "cols": 5,
    "words": [
      {
        "id": "0-0-across",
        "number": 1,
        "direction": "across",
        "row": 0,
        "col": 0,
        "word": "ხოჭო",
        "clue": "მყარფრთიანი მწერი"
      },
      {
        "id": "0-0-down",
        "number": 1,
        "direction": "down",
        "row": 0,
        "col": 0,
        "word": "ხელი",
        "clue": "სხეულის ზედა კიდური"
      },
      {
        "id": "0-1-down",
        "number": 2,
        "direction": "down",
        "row": 0,
        "col": 1,
        "word": "ოქრო",
        "clue": "ძვირფასი ყვითელი ლითონი"
      },
      {
        "id": "1-0-across",
        "number": 3,
        "direction": "across",
        "row": 1,
        "col": 0,
        "word": "ექიმი",
        "clue": "პროფესია, რომელიც კურნავს ადამიანებს"
      },
      {
        "id": "1-2-down",
        "number": 4,
        "direction": "down",
        "row": 1,
        "col": 2,
        "word": "იხვი",
        "clue": "წყალში მოცურავე ფრინველი"
      },
      {
        "id": "1-3-down",
        "number": 5,
        "direction": "down",
        "row": 1,
        "col": 3,
        "word": "მელა",
        "clue": "ეშმაკი მტაცებელი ცხოველი"
      },
      {
        "id": "1-4-down",
        "number": 6,
        "direction": "down",
        "row": 1,
        "col": 4,
        "word": "იხვი",
        "clue": "წყალში მოცურავე ფრინველი"
      }
    ]
  },
  {
    "id": "mini-13",
    "name": "ზღვის ტალღა",
    "rows": 5,
    "cols": 5,
    "words": [
      {
        "id": "0-1-down",
        "number": 1,
        "direction": "down",
        "row": 0,
        "col": 1,
        "word": "ძველი",
        "clue": "დიდი ხნის წინანდელი"
      },
      {
        "id": "0-2-down",
        "number": 2,
        "direction": "down",
        "row": 0,
        "col": 2,
        "word": "კიტრი",
        "clue": "მწვანე ბოსტნეული, წყლით სავსე"
      },
      {
        "id": "0-4-down",
        "number": 3,
        "direction": "down",
        "row": 0,
        "col": 4,
        "word": "ბანკი",
        "clue": "საფინანსო დაწესებულება"
      },
      {
        "id": "1-0-across",
        "number": 4,
        "direction": "across",
        "row": 1,
        "col": 0,
        "word": "წვიმა",
        "clue": "ატმოსფერული ნალექი წყლის წვეთების სახით"
      },
      {
        "id": "1-0-down",
        "number": 4,
        "direction": "down",
        "row": 1,
        "col": 0,
        "word": "წუთი",
        "clue": "დროის საზომი, 60 წამი"
      },
      {
        "id": "1-3-down",
        "number": 5,
        "direction": "down",
        "row": 1,
        "col": 3,
        "word": "მუხა",
        "clue": "დიდი, მაგარი მერქნის მქონე ხე"
      }
    ]
  },
  {
    "id": "mini-14",
    "name": "კოსმოსური მოგზაურობა",
    "rows": 5,
    "cols": 5,
    "words": [
      {
        "id": "0-1-down",
        "number": 1,
        "direction": "down",
        "row": 0,
        "col": 1,
        "word": "ღორი",
        "clue": "შინაური ცხოველი ვარდისფერი კანით"
      },
      {
        "id": "0-2-down",
        "number": 2,
        "direction": "down",
        "row": 0,
        "col": 2,
        "word": "თვალი",
        "clue": "მხედველობის ორგანო"
      },
      {
        "id": "0-3-down",
        "number": 3,
        "direction": "down",
        "row": 0,
        "col": 3,
        "word": "ელვა",
        "clue": "ცა და მიწას შორის განმუხტვა შტორმის დროს"
      },
      {
        "id": "0-4-down",
        "number": 4,
        "direction": "down",
        "row": 0,
        "col": 4,
        "word": "ნიორი",
        "clue": "მძაფრი სუნის მქონე ბოსტნეული"
      },
      {
        "id": "1-0-across",
        "number": 5,
        "direction": "across",
        "row": 1,
        "col": 0,
        "word": "თოვლი",
        "clue": "გაყინული ნალექი ფიფქების სახით"
      },
      {
        "id": "1-0-down",
        "number": 5,
        "direction": "down",
        "row": 1,
        "col": 0,
        "word": "თოხი",
        "clue": "მიწის დასამუშავებელი ინსტრუმენტი"
      },
      {
        "id": "4-1-across",
        "number": 6,
        "direction": "across",
        "row": 4,
        "col": 1,
        "word": "შიში",
        "clue": "საფრთხის მოლოდინით გამოწვეული გრძნობა"
      }
    ]
  },
  {
    "id": "mini-15",
    "name": "ფინალური გამოწვევა",
    "rows": 5,
    "cols": 5,
    "words": [
      {
        "id": "0-1-down",
        "number": 1,
        "direction": "down",
        "row": 0,
        "col": 1,
        "word": "ცუდი",
        "clue": "უარყოფითი თვისებების მქონე"
      },
      {
        "id": "0-2-down",
        "number": 2,
        "direction": "down",
        "row": 0,
        "col": 2,
        "word": "ელჩი",
        "clue": "ქვეყნის წარმომადგენელი უცხოეთში"
      },
      {
        "id": "0-3-down",
        "number": 3,
        "direction": "down",
        "row": 0,
        "col": 3,
        "word": "ჭიქა",
        "clue": "სასმელის დასალევი ჭურჭელი"
      },
      {
        "id": "1-0-across",
        "number": 4,
        "direction": "across",
        "row": 1,
        "col": 0,
        "word": "ფული",
        "clue": "გაცვლის უნივერსალური საშუალება"
      },
      {
        "id": "1-0-down",
        "number": 4,
        "direction": "down",
        "row": 1,
        "col": 0,
        "word": "ფასი",
        "clue": "ნივთის ღირებულება"
      }
    ]
  }
];
