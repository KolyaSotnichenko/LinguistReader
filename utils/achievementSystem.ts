
import { Achievement, Book, SavedWord } from "../types";

export const ACHIEVEMENTS_LIST: Achievement[] = [
  {
    id: "first_step",
    title: "Перший крок",
    description: "Збережіть своє перше слово у словник.",
    icon: "🌱",
    condition: (books, words) => words.length >= 1
  },
  {
    id: "scholar_novice",
    title: "Студент",
    description: "Збережіть 10 слів.",
    icon: "🎓",
    condition: (books, words) => words.length >= 10
  },
  {
    id: "vocab_master",
    title: "Володар слів",
    description: "Збережіть 50 слів.",
    icon: "📚",
    condition: (books, words) => words.length >= 50
  },
  {
    id: "bookworm_start",
    title: "Початок пригоди",
    description: "Додайте 3 книги до бібліотеки.",
    icon: "🕯️",
    condition: (books, words) => books.length >= 3
  },
  {
    id: "page_turner",
    title: "Читач",
    description: "Прочитайте принаймні 10 сторінок (80 абзаців) у будь-якій книзі.",
    icon: "📖",
    condition: (books, words) => books.some(b => b.currentParagraphIndex > 80)
  },
  {
    id: "finisher",
    title: "Фінішер",
    description: "Завершіть читання книги (дійдіть до кінця).",
    icon: "🏆",
    condition: (books, words) => books.some(b => b.currentParagraphIndex >= b.content.length - 10) // Near end
  },
  {
    id: "night_owl",
    title: "Нічна сова",
    description: "Читайте книгу пізно ввечері (після 22:00).",
    icon: "🦉",
    condition: (books, words) => {
        const nightRead = books.some(b => {
            const date = new Date(b.lastRead);
            const hour = date.getHours();
            return hour >= 22 || hour < 4;
        });
        return nightRead;
    }
  },
  {
    id: "collector",
    title: "Колекціонер",
    description: "Зберіть бібліотеку з 10 книг.",
    icon: "🏛️",
    condition: (books, words) => books.length >= 10
  }
];

export const checkAchievements = (books: Book[], words: SavedWord[]): string[] => {
    return ACHIEVEMENTS_LIST
        .filter(ach => ach.condition(books, words))
        .map(ach => ach.id);
};
