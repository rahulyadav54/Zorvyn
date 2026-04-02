import { db } from "@workspace/db";
import { transactionsTable } from "@workspace/db";

const categories = {
  expense: ["Food & Dining", "Shopping", "Transportation", "Utilities", "Entertainment", "Health", "Travel", "Education"],
  income: ["Salary", "Freelance", "Investment", "Bonus", "Other Income"],
};

const descriptions = {
  "Food & Dining": ["Grocery store", "Restaurant lunch", "Coffee shop", "Pizza delivery", "Farmers market", "Takeout dinner"],
  Shopping: ["Online shopping", "Clothing store", "Electronics", "Home goods", "Department store"],
  Transportation: ["Gas station", "Monthly transit pass", "Uber ride", "Car maintenance", "Parking"],
  Utilities: ["Electricity bill", "Internet bill", "Water bill", "Phone bill", "Streaming subscription"],
  Entertainment: ["Movie tickets", "Concert tickets", "Spotify premium", "Netflix subscription", "Books"],
  Health: ["Gym membership", "Pharmacy", "Doctor visit", "Dental checkup", "Vitamins"],
  Travel: ["Flight booking", "Hotel stay", "Airbnb", "Train ticket", "Travel insurance"],
  Education: ["Online course", "Books & supplies", "Workshop fee", "Certification exam"],
  Salary: ["Monthly salary", "Payroll deposit"],
  Freelance: ["Freelance project", "Consulting fee", "Design work", "Writing contract"],
  Investment: ["Dividend payment", "Stock sale", "Interest income"],
  Bonus: ["Performance bonus", "Year-end bonus", "Referral bonus"],
  "Other Income": ["Tax refund", "Cash gift", "Side hustle income"],
};

function randomBetween(min: number, max: number) {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100;
}

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function dateStr(year: number, month: number, day: number) {
  const d = Math.floor(day);
  return `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

async function seed() {
  const existing = await db.select().from(transactionsTable);
  if (existing.length > 0) {
    console.log(`Database already has ${existing.length} transactions. Skipping seed.`);
    return;
  }

  const now = new Date();
  const rows: { date: string; description: string; amount: string; category: string; type: "income" | "expense" }[] = [];

  for (let monthOffset = 5; monthOffset >= 0; monthOffset--) {
    const year = now.getMonth() - monthOffset < 0 ? now.getFullYear() - 1 : now.getFullYear();
    const month = ((now.getMonth() - monthOffset + 12) % 12) + 1;
    const daysInMonth = new Date(year, month, 0).getDate();

    // Monthly salary
    rows.push({
      date: dateStr(year, month, 1),
      description: "Monthly salary",
      amount: randomBetween(4500, 5500).toFixed(2),
      category: "Salary",
      type: "income",
    });

    // Occasional extra income
    if (Math.random() > 0.5) {
      const cat = randomItem(["Freelance", "Investment", "Bonus", "Other Income"]);
      const desc = randomItem(descriptions[cat] as string[]);
      rows.push({
        date: dateStr(year, month, randomBetween(5, 25)),
        description: desc,
        amount: randomBetween(150, 1200).toFixed(2),
        category: cat,
        type: "income",
      });
    }

    // Expenses: 10-15 per month
    const numExpenses = Math.floor(randomBetween(10, 15));
    for (let i = 0; i < numExpenses; i++) {
      const cat = randomItem(categories.expense);
      const desc = randomItem(descriptions[cat] as string[]);
      let amount: number;
      switch (cat) {
        case "Salary": case "Freelance": amount = randomBetween(200, 1000); break;
        case "Travel": amount = randomBetween(100, 600); break;
        case "Shopping": amount = randomBetween(20, 300); break;
        case "Utilities": amount = randomBetween(40, 180); break;
        case "Food & Dining": amount = randomBetween(8, 120); break;
        case "Transportation": amount = randomBetween(10, 150); break;
        case "Entertainment": amount = randomBetween(10, 80); break;
        case "Health": amount = randomBetween(15, 200); break;
        case "Education": amount = randomBetween(30, 400); break;
        default: amount = randomBetween(10, 100);
      }
      const day = Math.max(1, Math.min(daysInMonth, Math.floor(randomBetween(1, daysInMonth))));
      rows.push({
        date: dateStr(year, month, day),
        description: desc,
        amount: amount.toFixed(2),
        category: cat,
        type: "expense",
      });
    }
  }

  await db.insert(transactionsTable).values(rows);
  console.log(`Seeded ${rows.length} transactions`);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
