string solve(int day) {
    static const string names[] = {"Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"};
    if (day < 1 || day > 7) return "Invalid";
    return names[day - 1];
}
