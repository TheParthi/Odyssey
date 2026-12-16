string solve(vector<int>& values) {
    int score = 0;
    for (size_t i = 0; i + 1 < values.size(); i += 2) score += values[i] > values[i + 1] ? 1 : -1;
    return score > 0 ? "Even" : score < 0 ? "Odd" : "Tie";
}
