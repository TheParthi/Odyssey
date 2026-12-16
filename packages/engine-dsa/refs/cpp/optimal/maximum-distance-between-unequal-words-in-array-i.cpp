int solve(vector<string>& words) {
    int n = words.size(), fromLeft = 0, fromRight = 0;
    for (int j = n - 1; j > 0; j--) if (words[j] != words[0]) { fromLeft = j + 1; break; }
    for (int i = 0; i < n - 1; i++) if (words[i] != words[n - 1]) { fromRight = n - i; break; }
    return max(fromLeft, fromRight);
}
