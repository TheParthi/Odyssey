int solve(vector<string>& words) {
    unordered_map<string, int> seen;
    int count = 0;
    for (const string& w : words) {
        int d = w[0] - 'a';
        string key;
        for (char c : w) key += (char)((c - 'a' - d + 26) % 26 + 'a');
        int before = seen[key];
        count += before;
        seen[key] = before + 1;
    }
    return count;
}
