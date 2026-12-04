// users.js — mock "users" table.
// Class-diagram shape: a User record with a role, extended by Student
// (creditLimit, programHours) and Administrator.

export const users = [
  {
    id: "u-admin",
    role: "admin",
    name: "Dr. Dina Rashad",
    email: "admin@scrs.edu",
    password: "admin123",
  },
  {
    id: "u-100",
    role: "student",
    name: "Mohamed Ibrahim",
    email: "mohamed@scrs.edu",
    password: "pass123",
    creditLimit: 18,
    programHours: 132,
  },
  {
    id: "u-101",
    role: "student",
    name: "Shrouk Ezzat",
    email: "shrouk@scrs.edu",
    password: "pass123",
    creditLimit: 18,
    programHours: 132,
  },
  {
    id: "u-102",
    role: "student",
    name: "Ahmed Samy",
    email: "ahmed@scrs.edu",
    password: "pass123",
    creditLimit: 18,
    programHours: 132,
  },
  {
    id: "u-103",
    role: "student",
    name: "Karim Adel",
    email: "karim@scrs.edu",
    password: "pass123",
    creditLimit: 18,
    programHours: 132,
  },
  {
    id: "u-104",
    role: "student",
    name: "Nour Hassan",
    email: "nour@scrs.edu",
    password: "pass123",
    creditLimit: 18,
    programHours: 132,
  },
];

// Filler students so the full-section scenario has a realistic roster.
const fillerNames = [
  "Omar Khaled", "Mariam Said", "Youssef Tarek", "Salma Ashraf",
  "Mostafa Gamal", "Farida Hany", "Kareem Magdy", "Habiba Sherif",
  "Ziad Wael", "Laila Emad", "Ali Mahmoud", "Jana Hosam",
  "Seif Amr", "Menna Fady", "Adham Nader", "Malak Bassem",
  "Tamer Fouad", "Rana Hisham", "Eyad Sameh", "Nada Lotfy",
  "Fares Hatem", "Sara Ayman", "Hamza Reda", "Dina Wagih",
  "Yassin Shawky", "Lina Medhat", "Omar Essam", "Aya Kamal",
  "Zeyad Samir", "Nourhan Atef",
];

let seq = 200;
for (const name of fillerNames) {
  users.push({
    id: "u-" + seq++,
    role: "student",
    name,
    email: name.toLowerCase().replace(/[^a-z]+/g, ".") + "@scrs.edu",
    password: "pass123",
    creditLimit: 18,
    programHours: 132,
  });
}
