string solve(int marks) {
    vector<tuple<int, int, string>> bands = {{90, 100, "A"}, {75, 89, "B"}, {60, 74, "C"}, {40, 59, "D"}};
    for (auto& [from, to, letter] : bands)
        if (marks >= from && marks <= to) return letter;
    return "F";
}
