string solve(string& s, int k) {
    vector<string> words;
    string cur;
    for (char c : s) {
        if (c == ' ') { words.push_back(cur); cur.clear(); }
        else cur += c;
    }
    words.push_back(cur);
    long long rest = k;
    for (size_t w = 0; w < words.size(); w++) {
        long long len = words[w].size();
        long long size = len * (len + 1) / 2;
        if (rest < size) {
            long long j = 0;
            while ((j + 1) * (j + 2) / 2 <= rest) j++;
            return string(1, words[w][j]);
        }
        rest -= size;
        if (rest == 0) return " ";
        rest--;
    }
    return "";
}
