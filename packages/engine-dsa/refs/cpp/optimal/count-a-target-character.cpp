int solve(string& s, string& target) {
    int count = 0;
    for (char ch : s) if (string(1, ch) == target) count++;
    return count;
}
