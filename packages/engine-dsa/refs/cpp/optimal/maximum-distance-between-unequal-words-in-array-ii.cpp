int solve(vector<string>& words) {
    int n = words.size(), best = 0;
    for (int j = n - 1; j > 0; j--) {
        if (words[j] != words[0]) {
            best = j + 1;
            break;
        }
    }
    for (int i = 0; i < n - 1; i++) {
        if (words[i] != words[n - 1]) {
            best = max(best, n - i);
            break;
        }
    }
    return best;
}
